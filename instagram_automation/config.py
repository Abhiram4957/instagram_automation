from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv


load_dotenv()


def _first_env(*names: str, default: str = "") -> str:
    for name in names:
        value = os.getenv(name)
        if value and value.strip():
            return value.strip()
    return default


@dataclass(frozen=True)
class Settings:
    base_dir: Path
    data_dir: Path
    logs_dir: Path
    runs_dir: Path
    queue_file: Path
    latest_plan_file: Path
    timezone_name: str
    creator_profile_url: str
    openrouter_api_key: str
    openrouter_model: str
    instagram_access_token: str
    instagram_business_account_id: str
    instagram_graph_version: str
    cloudinary_cloud_name: str
    cloudinary_api_key: str
    cloudinary_api_secret: str
    cloudinary_folder: str
    scheduler_poll_seconds: int
    log_level: str

    @classmethod
    def from_env(cls) -> "Settings":
        base_dir = Path(__file__).resolve().parent.parent
        data_dir = base_dir / "data"
        logs_dir = base_dir / "logs"
        runs_dir = base_dir / "runs"

        for folder in (data_dir, logs_dir, runs_dir):
            folder.mkdir(parents=True, exist_ok=True)

        return cls(
            base_dir=base_dir,
            data_dir=data_dir,
            logs_dir=logs_dir,
            runs_dir=runs_dir,
            queue_file=data_dir / "post_queue.json",
            latest_plan_file=runs_dir / "latest_plan.json",
            timezone_name=os.getenv("APP_TIMEZONE", "Asia/Kolkata"),
            creator_profile_url=os.getenv("CREATOR_PROFILE_URL", "").strip(),
            openrouter_api_key=_first_env(
                "OPENROUTER_API_KEY",
                "OPEN_ROUTER_API",
                "open_router_api",
                default="",
            ),
            openrouter_model=_first_env(
                "OPENROUTER_MODEL",
                "OPEN_ROUTER_MODEL",
                "MODEL",
                "model",
                default="stepfun/step-3.5-flash:free",
            ),
            instagram_access_token=os.getenv("INSTAGRAM_ACCESS_TOKEN", "").strip(),
            instagram_business_account_id=os.getenv("INSTAGRAM_BUSINESS_ACCOUNT_ID", "").strip(),
            instagram_graph_version=os.getenv("INSTAGRAM_GRAPH_VERSION", "v24.0").strip(),
            cloudinary_cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME", "").strip(),
            cloudinary_api_key=os.getenv("CLOUDINARY_API_KEY", "").strip(),
            cloudinary_api_secret=os.getenv("CLOUDINARY_API_SECRET", "").strip(),
            cloudinary_folder=os.getenv("CLOUDINARY_FOLDER", "instagram_automation").strip(),
            scheduler_poll_seconds=int(os.getenv("SCHEDULER_POLL_SECONDS", "60")),
            log_level=os.getenv("LOG_LEVEL", "INFO").strip().upper(),
        )
