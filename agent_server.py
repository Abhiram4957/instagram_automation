from __future__ import annotations

import os
import re
import sys
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

# Add root to sys.path to ensure instagram_automation is found
sys.path.insert(0, os.getcwd())

try:
    from fastapi import FastAPI, HTTPException
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel

    from instagram_automation.config import Settings
    from instagram_automation.content_agent import ContentAgent
    from instagram_automation.logging_utils import setup_logging
except Exception as e:
    import traceback

    print(f"DEBUG CRASH: Import failed: {e}")
    traceback.print_exc()
    sys.exit(1)

app = FastAPI(title="InstaFlow AI Agent Bridge")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

try:
    settings = Settings.from_env()
    logger = setup_logging(settings.logs_dir, settings.log_level)
    agent = ContentAgent(settings, logger)
except Exception as e:
    import traceback

    print(f"DEBUG CRASH: Initialization failed: {e}")
    traceback.print_exc()
    sys.exit(1)


class ActionRequest(BaseModel):
    prompt: str | None = None
    projectId: str | None = None
    contentId: str | None = None
    mediaUrl: str | None = None
    project: dict[str, Any] | None = None
    contentItem: dict[str, Any] | None = None
    payload: dict[str, Any] | None = None


TIME_PATTERN = re.compile(r"(?P<hour>\d{1,2})(?::(?P<minute>\d{2}))?\s*(?P<period>AM|PM)", re.IGNORECASE)


def _project_field(request: ActionRequest, field: str, default: str = "") -> str:
    project = request.project if isinstance(request.project, dict) else {}
    value = project.get(field, default)
    return str(value).strip() if value is not None else default


def _project_setting(request: ActionRequest, field: str, default: str = "") -> str:
    project = request.project if isinstance(request.project, dict) else {}
    settings_payload = project.get("settings", {}) if isinstance(project.get("settings"), dict) else {}
    value = settings_payload.get(field, default)
    return str(value).strip() if value is not None else default


def _content_script(request: ActionRequest) -> dict[str, Any]:
    content_item = request.contentItem if isinstance(request.contentItem, dict) else {}
    script_json = content_item.get("scriptJson", {})
    return script_json if isinstance(script_json, dict) else {}


def _instagram_url_from_handle(handle: str) -> str:
    cleaned = str(handle or "").strip()
    if not cleaned:
        return ""
    if cleaned.startswith(("http://", "https://")):
        return cleaned.rstrip("/") + "/"
    return f"https://www.instagram.com/{cleaned.lstrip('@').strip('/')}/"


def _resolve_creator_url(request: ActionRequest) -> str:
    explicit_url = (
        _project_field(request, "creatorProfileUrl")
        or _project_field(request, "creator_profile_url")
        or _project_setting(request, "creatorProfileUrl")
        or _project_setting(request, "creator_profile_url")
    )
    if explicit_url:
        return _instagram_url_from_handle(explicit_url)

    instagram_handle = _project_field(request, "instagramHandle")
    if instagram_handle:
        return _instagram_url_from_handle(instagram_handle)

    return settings.creator_profile_url


def _build_generation_notes(request: ActionRequest) -> str:
    notes: list[str] = []
    prompt = (request.prompt or "").strip()
    if prompt:
        notes.append(f"User brief: {prompt}")

    project_name = _project_field(request, "name")
    if project_name:
        notes.append(f"Project name: {project_name}")

    description = _project_field(request, "description")
    if description:
        notes.append(f"Project description: {description}")

    instagram_handle = _project_field(request, "instagramHandle")
    if instagram_handle:
        notes.append(f"Instagram handle: @{instagram_handle.lstrip('@')}")

    content_pillar = _project_setting(request, "contentPillar")
    if content_pillar:
        notes.append(f"Primary content pillar: {content_pillar}")

    brand_voice = _project_setting(request, "brandVoice")
    if brand_voice:
        notes.append(f"Brand voice: {brand_voice}")

    return "\n".join(notes).strip()


def _format_schedule_label(local_dt: datetime, timezone_name: str) -> str:
    return f"{local_dt.strftime('%A %I:%M %p').replace(' 0', ' ')} {timezone_name}"


def _build_schedule_recommendation(request: ActionRequest) -> dict[str, str]:
    timezone_name = _project_field(request, "timezone", settings.timezone_name) or settings.timezone_name
    local_now = datetime.now(ZoneInfo(timezone_name))
    recommended_local = (local_now + timedelta(days=1)).replace(hour=19, minute=30, second=0, microsecond=0)

    script_json = _content_script(request)
    best_post_time = str(script_json.get("post_optimization", {}).get("best_post_time", "")).strip()
    matched_time = TIME_PATTERN.search(best_post_time)
    if matched_time:
        hour = int(matched_time.group("hour"))
        minute = int(matched_time.group("minute") or "0")
        period = matched_time.group("period").upper()
        if period == "PM" and hour != 12:
            hour += 12
        if period == "AM" and hour == 12:
            hour = 0
        recommended_local = recommended_local.replace(hour=hour, minute=minute)

    reasoning = (
        "Aligned to the draft's recommended posting window."
        if best_post_time
        else "Scheduled for tomorrow evening, which is a strong default window for Instagram engagement."
    )

    return {
        "recommendedAt": recommended_local.astimezone(ZoneInfo("UTC")).isoformat(),
        "recommendedLabel": best_post_time or _format_schedule_label(recommended_local, timezone_name),
        "reasoning": reasoning,
    }


def _build_improvement_response(request: ActionRequest) -> dict[str, Any]:
    script_json = _content_script(request)
    hook = str(script_json.get("script", {}).get("hook", "")).strip()
    caption = str(script_json.get("post_optimization", {}).get("caption", "")).strip()
    media_url = (request.mediaUrl or "").strip()

    suggestions = [
        "Open the first second with stronger visual contrast or on-screen text.",
        "Keep each content beat to one clear idea so the reel lands faster.",
        "End the caption with a direct audience question to drive comments.",
    ]
    if media_url:
        suggestions.insert(1, "Add one proof shot from the final media so the visual payoff feels immediate.")

    summary = "The draft has a solid structure and mainly needs tighter pacing plus a stronger close."
    if hook:
        summary = f'The hook "{hook}" is strong, but the middle beats can become sharper and more visual.'

    return {
        "summary": summary,
        "suggestions": suggestions,
        "refinedCaption": caption.rstrip(".! ") + " What would you try first?" if caption else "",
    }


@app.get("/health")
async def health():
    return {"status": "ok", "model": settings.openrouter_model}


@app.post("/{action}")
async def run_action(action: str, request: ActionRequest):
    logger.info("Agent action requested: %s", action)

    try:
        if action == "generate-script":
            creator_url = _resolve_creator_url(request)
            project_name = _project_field(request, "name")
            notes = _build_generation_notes(request)

            plan, _ = agent.generate_plan(
                creator_url=creator_url,
                notes=notes,
                project_name=project_name,
            )
            return plan

        if action == "analyze-trends":
            creator_url = _resolve_creator_url(request)
            project_name = _project_field(request, "name")
            notes = "\n".join(
                filter(
                    None,
                    [
                        _build_generation_notes(request),
                        "Focus especially on trend format, hook style, and hashtag strategy.",
                    ],
                )
            )
            plan, _ = agent.generate_plan(
                creator_url=creator_url,
                notes=notes,
                project_name=project_name,
            )
            trend_analysis = plan.get("trend_analysis", {})
            return {
                "summary": plan.get("inference_note")
                or f"{trend_analysis.get('topic', 'This reel angle')} fits the creator's current positioning.",
                "trends": [
                    {
                        "name": trend_analysis.get("topic", "Current Instagram reel angle"),
                        "whyItWorks": trend_analysis.get(
                            "hook_style",
                            "Short-form audiences respond well to clear tension in the opening line.",
                        ),
                        "angle": plan.get("script", {}).get(
                            "hook",
                            "Use the creator's strongest proof point in the first line.",
                        ),
                    }
                ],
                "sources": plan.get("sources", []),
            }

        if action == "schedule-optimize":
            return _build_schedule_recommendation(request)

        if action == "suggest-improvements":
            return _build_improvement_response(request)

        raise HTTPException(status_code=400, detail=f"Unsupported action: {action}")
    except Exception as e:
        logger.exception("Error during agent action %s", action)
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8001)
