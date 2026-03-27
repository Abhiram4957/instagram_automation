from __future__ import annotations

import hashlib
import logging
import time
from pathlib import Path
from urllib.parse import urlparse

import requests

from instagram_automation.config import Settings


def is_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


class MediaHostingService:
    def __init__(self, settings: Settings, logger: logging.Logger) -> None:
        self.settings = settings
        self.logger = logger

    def prepare_video_url(self, source: str, post_id: str) -> str:
        if is_url(source):
            return source

        path = Path(source).expanduser().resolve()
        if not path.exists():
            raise FileNotFoundError(f"Video file does not exist: {path}")

        if not self._cloudinary_enabled():
            raise RuntimeError(
                "Instagram's official publishing API needs a public video URL. "
                "Either queue a public https URL or configure Cloudinary credentials in .env."
            )

        return self._upload_to_cloudinary(path=path, post_id=post_id)

    def _cloudinary_enabled(self) -> bool:
        return all(
            [
                self.settings.cloudinary_cloud_name,
                self.settings.cloudinary_api_key,
                self.settings.cloudinary_api_secret,
            ]
        )

    def _upload_to_cloudinary(self, path: Path, post_id: str) -> str:
        timestamp = str(int(time.time()))
        public_id = f"{post_id}_{path.stem}"
        params = {
            "folder": self.settings.cloudinary_folder,
            "public_id": public_id,
            "timestamp": timestamp,
        }

        signature = self._cloudinary_signature(params)
        endpoint = f"https://api.cloudinary.com/v1_1/{self.settings.cloudinary_cloud_name}/video/upload"

        self.logger.info("Uploading %s to Cloudinary for scheduled Instagram publishing", path)
        with path.open("rb") as file_handle:
            response = requests.post(
                endpoint,
                data={
                    **params,
                    "api_key": self.settings.cloudinary_api_key,
                    "signature": signature,
                },
                files={"file": file_handle},
                timeout=300,
            )

        payload = response.json()
        if response.status_code >= 400:
            raise RuntimeError(f"Cloudinary upload failed: {payload}")

        secure_url = payload.get("secure_url")
        if not secure_url:
            raise RuntimeError(f"Cloudinary response did not include secure_url: {payload}")

        self.logger.info("Uploaded media to Cloudinary: %s", secure_url)
        return secure_url

    def _cloudinary_signature(self, params: dict[str, str]) -> str:
        signing_string = "&".join(f"{key}={params[key]}" for key in sorted(params))
        signing_string += self.settings.cloudinary_api_secret
        return hashlib.sha1(signing_string.encode("utf-8")).hexdigest()
