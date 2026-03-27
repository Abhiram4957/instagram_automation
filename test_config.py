import sys
import os
from pathlib import Path

# Add root to sys.path
sys.path.insert(0, os.getcwd())

try:
    print("Testing Settings.from_env()...")
    from instagram_automation.config import Settings
    settings = Settings.from_env()
    print(f"Success! Base Dir: {settings.base_dir}")
    print(f"OpenRouter API Key: {settings.openrouter_api_key[:10]}...")
    print(f"OpenRouter Model: {settings.openrouter_model}")
except Exception as e:
    print(f"FAILED: {e}")
    import traceback
    traceback.print_exc()
