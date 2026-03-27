from __future__ import annotations

import json
import logging
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import requests

from instagram_automation.config import Settings
from instagram_automation.json_utils import extract_json_object


class ContentAgent:
    def __init__(self, settings: Settings, logger: logging.Logger) -> None:
        self.settings = settings
        self.logger = logger
        if not settings.openrouter_api_key:
            raise ValueError("OPEN_ROUTER_API is missing. Add your OpenRouter key to the .env file.")
        self.api_url = "https://openrouter.ai/api/v1/chat/completions"

    def generate_plan(
        self,
        creator_url: str,
        notes: str = "",
        output_path: Path | None = None,
        project_name: str = "",
    ) -> tuple[dict, Path]:
        local_now = datetime.now(ZoneInfo(self.settings.timezone_name))
        profile_context = self._fetch_profile_context(creator_url)
        prompt = self._build_prompt(
            creator_url=creator_url,
            notes=notes,
            local_now=local_now,
            project_name=project_name,
            profile_context=profile_context,
        )

        self.logger.info("Generating content plan for %s with model %s", creator_url, self.settings.openrouter_model)
        raw_text = self._request_plan_json(prompt)
        plan = extract_json_object(raw_text)
        plan = self._normalize_plan(plan, creator_url, project_name=project_name)

        saved_path = self._save_plan(plan=plan, raw_text=raw_text, output_path=output_path, local_now=local_now)
        self.logger.info("Saved generated content plan to %s", saved_path)
        return plan, saved_path

    def _save_plan(
        self,
        plan: dict,
        raw_text: str,
        output_path: Path | None,
        local_now: datetime,
    ) -> Path:
        timestamp = local_now.strftime("%Y%m%d_%H%M%S")
        raw_path = self.settings.runs_dir / f"raw_response_{timestamp}.txt"
        raw_path.write_text(raw_text, encoding="utf-8")

        final_path = output_path or self.settings.runs_dir / f"content_plan_{timestamp}.json"
        final_path.write_text(json.dumps(plan, indent=2), encoding="utf-8")
        self.settings.latest_plan_file.write_text(json.dumps(plan, indent=2), encoding="utf-8")
        return final_path

    def _request_plan_json(self, prompt: str) -> str:
        messages = [
            {
                "role": "system",
                "content": (
                    "You are an Instagram reels strategist. "
                    "Return one valid JSON object and nothing else."
                ),
            },
            {
                "role": "user",
                "content": prompt,
            },
        ]

        primary_payload = {
            "model": self.settings.openrouter_model,
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": 2200,
            "response_format": {"type": "json_object"},
            "plugins": [{"id": "response-healing"}],
            "reasoning": {
                "effort": "none",
                "exclude": True,
            },
        }

        try:
            payload = self._post_openrouter(primary_payload)
            content = self._extract_openrouter_text(payload)
            if content.strip():
                return content

            self.logger.warning(
                "OpenRouter returned no direct text for %s on primary request. Retrying with relaxed settings. Payload snippet: %s",
                self.settings.openrouter_model,
                self._safe_payload_snippet(payload),
            )
        except RuntimeError as exc:
            self.logger.warning("Primary OpenRouter request failed for %s: %s", self.settings.openrouter_model, exc)

        fallback_payload = {
            "model": self.settings.openrouter_model,
            "messages": messages,
            "temperature": 0.1,
            "max_tokens": 3200,
            "plugins": [{"id": "response-healing"}],
            "reasoning": {
                "effort": "none",
                "exclude": True,
            },
        }

        payload = self._post_openrouter(fallback_payload)
        content = self._extract_openrouter_text(payload)
        if content.strip():
            return content

        if self._looks_like_reasoning_only_length_stop(payload):
            self.logger.warning(
                "OpenRouter returned reasoning-only output for %s. Retrying with a shorter prompt and larger budget.",
                self.settings.openrouter_model,
            )
            compact_messages = [
                {
                    "role": "system",
                    "content": (
                        "Return exactly one valid JSON object. "
                        "No markdown, no explanation, no reasoning."
                    ),
                },
                {
                    "role": "user",
                    "content": self._limit_text(prompt, max_chars=1600),
                },
            ]
            recovery_payload = {
                "model": self.settings.openrouter_model,
                "messages": compact_messages,
                "temperature": 0.0,
                "max_tokens": 4000,
                "reasoning": {
                    "effort": "none",
                    "exclude": True,
                },
            }
            payload = self._post_openrouter(recovery_payload)
            content = self._extract_openrouter_text(payload)
            if content.strip():
                return content

        if not content.strip():
            raise RuntimeError(
                "OpenRouter returned no assistant text while generating the content plan. "
                f"Payload snippet: {self._safe_payload_snippet(payload)}"
            )
        return content

    def _post_openrouter(self, body: dict) -> dict:
        try:
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.settings.openrouter_api_key}",
                    "Content-Type": "application/json",
                    "HTTP-Referer": "https://localhost",
                    "X-Title": "instagram-automation",
                },
                json=body,
                timeout=60,
            )
            response.raise_for_status()
            return response.json()
        except Exception as exc:
            detail = ""
            if hasattr(exc, "response") and exc.response is not None:
                detail = exc.response.text
            if detail:
                raise RuntimeError(f"OpenRouter request failed while generating the content plan: {detail}") from exc
            raise RuntimeError(f"OpenRouter request failed while generating the content plan: {exc}") from exc

    @classmethod
    def _extract_openrouter_text(cls, payload: dict) -> str:
        choices = payload.get("choices") or []
        if choices:
            choice = choices[0] or {}
            message = choice.get("message", {}) if isinstance(choice.get("message"), dict) else {}
            content = cls._flatten_content(message.get("content"))
            if content.strip():
                return content

            text = cls._flatten_content(choice.get("text"))
            if text.strip():
                return text

        output = payload.get("output") or []
        if isinstance(output, list):
            output_parts = []
            for item in output:
                if not isinstance(item, dict):
                    continue
                if item.get("type") != "message":
                    continue
                text = cls._flatten_content(item.get("content"))
                if text.strip():
                    output_parts.append(text)
            if output_parts:
                return "\n".join(part for part in output_parts if part.strip()).strip()

        return ""

    @staticmethod
    def _looks_like_reasoning_only_length_stop(payload: dict) -> bool:
        choices = payload.get("choices") or []
        if not choices:
            return False

        choice = choices[0] or {}
        finish_reason = str(choice.get("finish_reason", "")).strip().lower()
        message = choice.get("message", {}) if isinstance(choice.get("message"), dict) else {}
        content = message.get("content")
        reasoning = message.get("reasoning")

        return finish_reason == "length" and not content and bool(reasoning)

    @classmethod
    def _flatten_content(cls, value) -> str:
        if isinstance(value, str):
            return value

        if isinstance(value, list):
            parts: list[str] = []
            for item in value:
                if isinstance(item, str):
                    parts.append(item)
                    continue
                if not isinstance(item, dict):
                    continue

                for key in ("text", "content", "output_text"):
                    candidate = item.get(key)
                    if isinstance(candidate, str) and candidate.strip():
                        parts.append(candidate)
                        break
            return "\n".join(part for part in parts if part.strip()).strip()

        return ""

    @staticmethod
    def _safe_payload_snippet(payload: dict, limit: int = 1200) -> str:
        serialized = json.dumps(payload, ensure_ascii=True)
        if len(serialized) <= limit:
            return serialized
        return serialized[: limit - 3] + "..."

    @staticmethod
    def _build_prompt(
        creator_url: str,
        notes: str,
        local_now: datetime,
        project_name: str,
        profile_context: str,
    ) -> str:
        extra_notes = ContentAgent._limit_text(notes.strip() or "No extra notes.", max_chars=700)
        compact_profile_context = ContentAgent._limit_text(
            profile_context.strip() or "No public profile context was extracted.",
            max_chars=700,
        )
        project_label = project_name.strip() or "Not provided"
        return f"""
Create one strong Instagram Reel plan as valid JSON.

Today is {local_now.strftime("%Y-%m-%d %H:%M:%S %Z")}.
Project name:
{project_label}

Creator profile URL:
{creator_url}

Public profile context:
{compact_profile_context}

Additional brief:
{extra_notes}

Return only JSON with this structure:
{{
  "title": "",
  "inference_note": "",
  "trend_analysis": {{
    "topic": "",
    "hook_style": "",
    "content_format": "",
    "hashtags": [],
    "video_duration": ""
  }},
  "script": {{
    "hook": "",
    "content_points": [],
    "cta": "",
    "full_narrative": ""
  }},
  "post_optimization": {{
    "caption": "",
    "hashtags": [],
    "best_post_time": ""
  }},
  "sources": []
}}

Rules:
- Make the idea specific to this creator or project, not generic.
- Keep the reel shootable in 15-30 seconds.
- Keep the hook to one sentence.
- Keep content_points to 3-4 short beats.
- full_narrative must be a ready-to-record script.
- Caption should feel engaging and human.
- Use at most 5 hashtags in each hashtag array.
- best_post_time must include a weekday and timezone.
- Only include real source URLs you are confident about.
- If profile details are inferred, say so in inference_note.
""".strip()

    def _fetch_profile_context(self, creator_url: str) -> str:
        lookup_url = creator_url
        if "hl=" not in lookup_url:
            lookup_url = creator_url.rstrip("/") + "/?hl=en"

        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0 Safari/537.36"
            )
        }

        try:
            response = requests.get(lookup_url, headers=headers, timeout=30)
            response.raise_for_status()
        except Exception as exc:
            self.logger.warning("Could not fetch creator profile HTML: %s", exc)
            return "Profile HTML could not be fetched directly; rely on public web results."

        html = response.text
        extracted = self._extract_meta_content(html, 'name="description"')
        if extracted:
            return self._clean_profile_text(extracted)

        extracted = self._extract_meta_content(html, 'property="og:description"')
        if extracted:
            return self._clean_profile_text(extracted)

        return "Direct profile meta description was not found; rely on public web results."

    @staticmethod
    def _clean_profile_text(text: str) -> str:
        cleaned = (
            text.replace("&#064;", "@")
            .replace("&#x2019;", "'")
            .replace("&#x27;", "'")
            .replace("&#x27a4;", "->")
            .replace("&quot;", '"')
            .replace("&amp;", "&")
            .replace("&#10;", " ")
            .replace("\n", " ")
        )
        return " ".join(cleaned.split())

    def _normalize_plan(self, plan: dict, creator_url: str, project_name: str = "") -> dict:
        trend_analysis = plan.setdefault("trend_analysis", {})
        script = plan.setdefault("script", {})
        post_optimization = plan.setdefault("post_optimization", {})
        creator_handle = self._extract_creator_handle(creator_url)

        trend_analysis["hashtags"] = self._normalize_hashtags(trend_analysis.get("hashtags", []))
        post_optimization["hashtags"] = self._normalize_hashtags(post_optimization.get("hashtags", []))

        best_post_time = str(post_optimization.get("best_post_time", "")).strip()
        if re.fullmatch(r"\d{1,2}:\d{2}", best_post_time):
            post_optimization["best_post_time"] = f"Wednesday {best_post_time} {self.settings.timezone_name}"
        elif not best_post_time:
            post_optimization["best_post_time"] = f"Wednesday 7:30 PM {self.settings.timezone_name}"

        sources = plan.get("sources", [])
        cleaned_sources = []
        for source in sources:
            source_text = str(source).strip()
            if not source_text.startswith(("http://", "https://")):
                continue
            if "/popular/" in source_text:
                continue
            if "instagram.com" in source_text and creator_handle not in source_text:
                continue
            if self._url_looks_reachable(source_text):
                cleaned_sources.append(source_text)

        if creator_url not in cleaned_sources and self._url_looks_reachable(creator_url):
            cleaned_sources.insert(0, creator_url)

        plan["sources"] = cleaned_sources[:5]
        plan["title"] = str(plan.get("title", "")).strip() or self._build_title(
            project_name=project_name,
            creator_handle=creator_handle,
            topic=trend_analysis.get("topic", ""),
        )
        plan["inference_note"] = str(plan.get("inference_note", "")).strip()
        script["hook"] = str(script.get("hook", "")).strip()
        script["cta"] = str(script.get("cta", "")).strip()
        script["content_points"] = [
            str(point).strip() for point in script.get("content_points", [])[:4] if str(point).strip()
        ]
        script["full_narrative"] = (
            str(script.get("full_narrative", "")).strip() or self._build_full_narrative(script)
        )
        return plan

    @staticmethod
    def _normalize_hashtags(values: list) -> list[str]:
        normalized: list[str] = []
        for value in values:
            text = str(value).strip()
            if not text:
                continue
            if not text.startswith("#"):
                text = f"#{text.lstrip('#')}"
            if text not in normalized:
                normalized.append(text)
        return normalized[:5]

    @staticmethod
    def _url_looks_reachable(url: str) -> bool:
        try:
            response = requests.get(url, timeout=10, allow_redirects=True, headers={"User-Agent": "Mozilla/5.0"})
            return response.status_code < 400
        except Exception:
            return False

    @staticmethod
    def _extract_meta_content(html: str, marker: str) -> str:
        marker_index = html.find(marker)
        if marker_index == -1:
            return ""

        tag_start = html.rfind("<meta", 0, marker_index)
        tag_end = html.find("/>", marker_index)
        if tag_start == -1 or tag_end == -1:
            return ""

        snippet = html[tag_start : tag_end + 2]
        match = re.search(r'content="([^"]+)"', snippet, flags=re.IGNORECASE | re.DOTALL)
        if not match:
            return ""

        return match.group(1)

    @staticmethod
    def _limit_text(text: str, max_chars: int) -> str:
        normalized = " ".join(text.split())
        if len(normalized) <= max_chars:
            return normalized
        return normalized[: max_chars - 3].rstrip() + "..."

    @staticmethod
    def _extract_creator_handle(url: str) -> str:
        parsed = urlparse(url)
        segments = [segment for segment in parsed.path.split("/") if segment]
        return segments[0] if segments else ""

    @staticmethod
    def _build_title(project_name: str, creator_handle: str, topic: str) -> str:
        base_name = project_name.strip()
        if not base_name:
            base_name = creator_handle.replace("_", " ").replace(".", " ").strip().title()
        if not base_name:
            base_name = "Instagram"

        topic_text = str(topic or "").strip()
        if topic_text:
            compact_topic = ContentAgent._limit_text(topic_text, max_chars=42)
            return f"{base_name} | {compact_topic}"
        return f"{base_name} Reel Script"

    @staticmethod
    def _build_full_narrative(script: dict) -> str:
        hook = str(script.get("hook", "")).strip()
        content_points = [str(point).strip() for point in script.get("content_points", []) if str(point).strip()]
        cta = str(script.get("cta", "")).strip()

        beats: list[str] = []
        if hook:
            beats.append(f"0-3 sec: {hook}")

        timing_windows = ["3-8 sec", "8-14 sec", "14-20 sec", "20-26 sec"]
        for window, point in zip(timing_windows, content_points):
            beats.append(f"{window}: {point}")

        if cta:
            beats.append(f"Final 3 sec: {cta}")

        return "\n".join(beats).strip()
