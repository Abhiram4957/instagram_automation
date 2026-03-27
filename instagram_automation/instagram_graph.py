from __future__ import annotations

import logging
import time

import requests

from instagram_automation.config import Settings


class InstagramGraphPublisher:
    def __init__(self, settings: Settings, logger: logging.Logger) -> None:
        self.settings = settings
        self.logger = logger
        self.base_url = f"https://graph.facebook.com/{self.settings.instagram_graph_version}"

        if not self.settings.instagram_access_token:
            raise ValueError("INSTAGRAM_ACCESS_TOKEN is missing. Add it to your .env file.")
        if not self.settings.instagram_business_account_id:
            raise ValueError("INSTAGRAM_BUSINESS_ACCOUNT_ID is missing. Add it to your .env file.")

    def publish_reel(self, video_url: str, caption: str) -> dict:
        creation_id = self._create_media_container(video_url=video_url, caption=caption)
        self._wait_for_container(creation_id)
        media_id = self._publish_media(creation_id)
        self.logger.info("Instagram publish complete. creation_id=%s media_id=%s", creation_id, media_id)
        return {"creation_id": creation_id, "media_id": media_id}

    def _create_media_container(self, video_url: str, caption: str) -> str:
        endpoint = f"{self.base_url}/{self.settings.instagram_business_account_id}/media"
        response = requests.post(
            endpoint,
            data={
                "media_type": "REELS",
                "video_url": video_url,
                "caption": caption,
                "share_to_feed": "true",
                "access_token": self.settings.instagram_access_token,
            },
            timeout=120,
        )
        payload = self._parse_graph_response(response)
        creation_id = payload.get("id")
        if not creation_id:
            raise RuntimeError(f"Instagram media container response is missing id: {payload}")

        self.logger.info("Created Instagram media container %s", creation_id)
        return creation_id

    def _wait_for_container(self, creation_id: str, max_attempts: int = 30, sleep_seconds: int = 10) -> None:
        endpoint = f"{self.base_url}/{creation_id}"
        for attempt in range(1, max_attempts + 1):
            response = requests.get(
                endpoint,
                params={
                    "fields": "status,status_code",
                    "access_token": self.settings.instagram_access_token,
                },
                timeout=60,
            )
            payload = self._parse_graph_response(response)
            status_code = (payload.get("status_code") or payload.get("status") or "").upper()
            self.logger.info(
                "Instagram container %s status poll %s/%s: %s",
                creation_id,
                attempt,
                max_attempts,
                status_code or "UNKNOWN",
            )

            if status_code == "FINISHED":
                return
            if status_code in {"ERROR", "EXPIRED"}:
                raise RuntimeError(f"Instagram media container failed with status {status_code}: {payload}")

            time.sleep(sleep_seconds)

        raise TimeoutError(f"Instagram container {creation_id} did not become ready in time.")

    def _publish_media(self, creation_id: str) -> str:
        endpoint = f"{self.base_url}/{self.settings.instagram_business_account_id}/media_publish"
        response = requests.post(
            endpoint,
            data={
                "creation_id": creation_id,
                "access_token": self.settings.instagram_access_token,
            },
            timeout=120,
        )
        payload = self._parse_graph_response(response)
        media_id = payload.get("id")
        if not media_id:
            raise RuntimeError(f"Instagram publish response is missing id: {payload}")
        return media_id

    @staticmethod
    def _parse_graph_response(response: requests.Response) -> dict:
        payload = response.json()
        if response.status_code >= 400:
            raise RuntimeError(f"Instagram Graph API error: {payload}")
        return payload
