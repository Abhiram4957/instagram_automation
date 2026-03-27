from __future__ import annotations

import argparse
import json
from pathlib import Path

from instagram_automation.config import Settings
from instagram_automation.logging_utils import setup_logging
from instagram_automation.media_hosting import is_url
from instagram_automation.queue_store import QueueStore, parse_publish_at
from instagram_automation.scheduler_service import SchedulerService, format_posts_for_display


def build_parser(settings: Settings) -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Instagram content engine and scheduled uploader")
    subparsers = parser.add_subparsers(dest="command", required=True)

    generate_parser = subparsers.add_parser("generate-content", help="Research trends and generate the next reel plan")
    generate_parser.add_argument("--creator-url", default=settings.creator_profile_url, help="Instagram creator profile URL")
    generate_parser.add_argument("--notes", default="", help="Optional extra creator or campaign notes")
    generate_parser.add_argument("--output", default="", help="Optional path for the saved JSON plan")

    queue_parser = subparsers.add_parser("queue-post", help="Queue a video for scheduled publishing")
    queue_parser.add_argument("--video", required=True, help="Local video path or public https URL")
    queue_parser.add_argument("--publish-at", required=True, help="ISO datetime. If timezone is omitted, APP_TIMEZONE is used.")
    queue_parser.add_argument("--caption", default="", help="Caption text")
    queue_parser.add_argument("--caption-file", default="", help="Path to a caption text file")
    queue_parser.add_argument("--plan-file", default="", help="Path to a generated plan JSON file")
    queue_parser.add_argument("--use-latest-plan", action="store_true", help="Use runs/latest_plan.json for the caption")

    subparsers.add_parser("show-queue", help="Show queued and processed posts")
    subparsers.add_parser("run-once", help="Run one scheduler pass and publish due posts")
    subparsers.add_parser("run-scheduler", help="Run the scheduler loop continuously")

    return parser


def main() -> int:
    settings = Settings.from_env()
    logger = setup_logging(settings.logs_dir, settings.log_level)
    parser = build_parser(settings)
    args = parser.parse_args()
    store = QueueStore(settings.queue_file)

    logger.info("Command started: %s", args.command)

    if args.command == "generate-content":
        from instagram_automation.content_agent import ContentAgent

        creator_url = (args.creator_url or "").strip()
        if not creator_url:
            raise SystemExit("Missing creator URL. Set CREATOR_PROFILE_URL or pass --creator-url.")

        agent = ContentAgent(settings, logger)
        output_path = Path(args.output).expanduser().resolve() if args.output else None
        plan, saved_path = agent.generate_plan(
            creator_url=creator_url,
            notes=args.notes,
            output_path=output_path,
        )
        print(saved_path)
        print(json.dumps(plan, indent=2))
        return 0

    if args.command == "queue-post":
        if not is_url(args.video):
            video_path = Path(args.video).expanduser().resolve()
            if not video_path.exists():
                raise SystemExit(f"Video file does not exist: {video_path}")
            args.video = str(video_path)

        caption = _resolve_caption(
            explicit_caption=args.caption,
            caption_file=args.caption_file,
            plan_file=args.plan_file,
            use_latest_plan=args.use_latest_plan,
            settings=settings,
        )
        if not caption:
            raise SystemExit("Caption is required. Pass --caption, --caption-file, --plan-file, or --use-latest-plan.")

        publish_at_utc = parse_publish_at(args.publish_at, settings.timezone_name)
        post = store.add_post(
            video_source=args.video,
            publish_at_utc=publish_at_utc,
            caption=caption,
            plan_file=args.plan_file or (str(settings.latest_plan_file) if args.use_latest_plan else ""),
        )
        logger.info("Queued post %s for %s", post["id"], post["publish_at"])
        print(json.dumps(post, indent=2))
        return 0

    if args.command == "show-queue":
        print(format_posts_for_display(store.list_posts(), settings.timezone_name))
        return 0

    scheduler = SchedulerService(settings, logger, store)
    if args.command == "run-once":
        scheduler.run_once()
        print(format_posts_for_display(store.list_posts(), settings.timezone_name))
        return 0

    if args.command == "run-scheduler":
        scheduler.run_forever()
        return 0

    raise SystemExit(f"Unknown command: {args.command}")


def _resolve_caption(
    explicit_caption: str,
    caption_file: str,
    plan_file: str,
    use_latest_plan: bool,
    settings: Settings,
) -> str:
    if explicit_caption.strip():
        return explicit_caption.strip()

    if caption_file.strip():
        return Path(caption_file).expanduser().resolve().read_text(encoding="utf-8").strip()

    chosen_plan_file = ""
    if plan_file.strip():
        chosen_plan_file = str(Path(plan_file).expanduser().resolve())
    elif use_latest_plan:
        chosen_plan_file = str(settings.latest_plan_file)

    if chosen_plan_file:
        payload = json.loads(Path(chosen_plan_file).read_text(encoding="utf-8"))
        caption = payload.get("post_optimization", {}).get("caption", "").strip()
        if caption:
            return caption

    return ""
