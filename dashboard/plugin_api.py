"""DeepSeek account balance — backend for the desktop status-bar chip.

Mounted at /api/plugins/deepseek-balance/ by the Hermes plugin system.

The DeepSeek API does not expose detailed usage analytics, but it does
expose the account balance via GET /user/balance. We read the API key from
the process environment (the gateway already loads ~/.hermes/.env) with a
direct file-read fallback, and cache the answer so the chip's poll loop
never hammers the API.
"""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.request
from pathlib import Path

from fastapi import APIRouter

router = APIRouter()

BALANCE_URL = "https://api.deepseek.com/user/balance"
CACHE_TTL_SECONDS = 300  # 5 min — plenty for a status-bar chip

_cache: dict = {"at": 0.0, "data": None}


def _api_key() -> str | None:
    key = (os.environ.get("DEEPSEEK_API_KEY") or "").strip()
    if key:
        return key
    # Fallback: read the secrets file directly (gateway may not export it).
    try:
        home = _hermes_home()
        env_file = home / ".env"
        if env_file.is_file():
            for line in env_file.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("DEEPSEEK_API_KEY="):
                    return line.split("=", 1)[1].strip().strip("\"'")
    except Exception:
        pass
    return None


def _hermes_home() -> Path:
    """Platform-aware Hermes home (Windows uses %LOCALAPPDATA%\\hermes)."""
    try:
        from hermes_constants import get_hermes_home
        return get_hermes_home()
    except Exception:
        pass
    val = os.environ.get("HERMES_HOME", "").strip()
    if val:
        return Path(val)
    if sys.platform == "win32":
        local_appdata = os.environ.get("LOCALAPPDATA", "").strip()
        base = Path(local_appdata) if local_appdata else Path.home() / "AppData" / "Local"
        return base / "hermes"
    return Path.home() / ".hermes"


@router.get("/balance")
def get_balance() -> dict:
    now = time.time()
    if _cache["data"] is not None and now - _cache["at"] < CACHE_TTL_SECONDS:
        return _cache["data"]

    key = _api_key()
    if not key:
        payload = {"ok": False, "error": "DEEPSEEK_API_KEY not found"}
        _cache.update(at=now, data=payload)
        return payload

    try:
        req = urllib.request.Request(
            BALANCE_URL,
            headers={"Authorization": f"Bearer {key}", "Accept": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        infos = raw.get("balance_infos") or []
        info = infos[0] if infos else {}
        payload = {
            "ok": bool(raw.get("is_available")),
            "balance": float(info.get("total_balance") or 0),
            "currency": info.get("currency") or "USD",
            "checked_at": now,
        }
    except Exception as exc:  # network / JSON / auth failures
        payload = {"ok": False, "error": str(exc)[:200], "checked_at": now}

    _cache.update(at=now, data=payload)
    return payload
