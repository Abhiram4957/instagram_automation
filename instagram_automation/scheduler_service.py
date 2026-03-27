from __future__ import annotations

import json
import logging
import time
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from instagram_automation.config import Settings
from instagram_automation.instagram_graph import InstagramGraphPublisher
from instagram_automation.media_hosting import MediaHostingService
from instagram_automation.queue_store import QueueStore


class SchedulerService:
    def __init__(self, settings: Settings, logger: logging.Logger, store: QueueStore) -> None:
        self.settings = settings
        self.logger = logger
        self.store = store
        self.media_hosting = MediaHostingService(settings, logger)
        self.publisher = InstagramGraphPublisher(settings, logger)

    def run_forever(self) -> None:
        self.logger.info(
            "Scheduler started. Polling every %s seconds. Queue file: %s",
            self.settings.scheduler_poll_seconds,
            self.store.queue_file,
        )
        while True:
            self.run_once()
            time.sleep(self.settings.scheduler_poll_seconds)

    def run_once(self) -> None:
        now_utc = datetime.now(timezone.utc)
        due_posts = self.store.get_due_posts(now_utc)
        self.logger.info("Scheduler tick at %s. Due posts: %s", now_utc.isoformat(), len(due_posts))

        for post in due_posts:
            self._publish_post(post)

    def _publish_post(self, post: dict) -> None:
        post_id = post["id"]
        try:
            self.store.update_post(post_id, status="publishing", last_error="")
            video_url = post["public_video_url"] or self.media_hosting.prepare_video_url(
                source=post["video_source"],
                post_id=post_id,
            )
            result = self.publisher.publish_reel(video_url=video_url, caption=post["caption"])

            self.store.update_post(
                post_id,
                status="published",
                public_video_url=video_url,
                creation_id=result["creation_id"],
                media_id=result["media_id"],
                published_at=datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
                last_error="",
            )
            self.logger.info("Published scheduled post %s successfully", post_id)
        except Exception as exc:
            self.store.update_post(post_id, status="failed", last_error=str(exc))
            self.logger.exception("Failed to publish scheduled post %s", post_id)


def format_posts_for_display(posts: list[dict], timezone_name: str) -> str:
    if not posts:
        return "Queue is empty."

    lines = []
    tz = ZoneInfo(timezone_name)
    for post in posts:
        publish_at_local = datetime.fromisoformat(post["publish_at"]).astimezone(tz)
        lines.append(
            json.dumps(
                {
                    "id": post["id"],
                    "status": post["status"],
                    "publish_at": publish_at_local.isoformat(),
                    "video_source": post["video_source"],
                    "media_id": post["media_id"],
                    "last_error": post["last_error"],
                },
                ensure_ascii=True,
            )
        )
    return "\n".join(lines)
