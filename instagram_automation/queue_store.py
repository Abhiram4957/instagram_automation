from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo


def now_utc_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def parse_publish_at(value: str, timezone_name: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=ZoneInfo(timezone_name))
    return parsed.astimezone(timezone.utc)


class QueueStore:
    def __init__(self, queue_file: Path) -> None:
        self.queue_file = queue_file
        self.queue_file.parent.mkdir(parents=True, exist_ok=True)
        if not self.queue_file.exists():
            self._write({"posts": []})

    def list_posts(self) -> list[dict]:
        return self._read()["posts"]

    def add_post(
        self,
        video_source: str,
        publish_at_utc: datetime,
        caption: str,
        plan_file: str | None = None,
    ) -> dict:
        payload = self._read()
        post = {
            "id": uuid.uuid4().hex[:12],
            "video_source": video_source,
            "public_video_url": "",
            "caption": caption,
            "status": "queued",
            "publish_at": publish_at_utc.replace(microsecond=0).isoformat(),
            "created_at": now_utc_iso(),
            "updated_at": now_utc_iso(),
            "published_at": "",
            "media_id": "",
            "creation_id": "",
            "plan_file": plan_file or "",
            "last_error": "",
        }
        payload["posts"].append(post)
        self._write(payload)
        return post

    def get_due_posts(self, now_utc: datetime) -> list[dict]:
        due_posts: list[dict] = []
        for post in self.list_posts():
            if post["status"] != "queued":
                continue
            publish_at = datetime.fromisoformat(post["publish_at"])
            if publish_at <= now_utc:
                due_posts.append(post)
        return due_posts

    def update_post(self, post_id: str, **changes: str) -> dict:
        payload = self._read()
        for post in payload["posts"]:
            if post["id"] == post_id:
                post.update(changes)
                post["updated_at"] = now_utc_iso()
                self._write(payload)
                return post
        raise KeyError(f"Post not found: {post_id}")

    def _read(self) -> dict:
        return json.loads(self.queue_file.read_text(encoding="utf-8"))

    def _write(self, payload: dict) -> None:
        self.queue_file.write_text(json.dumps(payload, indent=2), encoding="utf-8")
