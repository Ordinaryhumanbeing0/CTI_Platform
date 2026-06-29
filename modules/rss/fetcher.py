"""
modules/rss/fetcher.py
----------------------
Downloads raw RSS feed data for every enabled entry in feeds.json.

Responsibilities
----------------
- Load feeds.json from disk.
- Iterate over each enabled feed.
- Fetch the raw content with a configurable timeout.
- Handle network errors gracefully so one bad feed never stops others.
- Return raw feed data keyed by source name.
"""

import json
import time
from pathlib import Path
from typing import Any

import feedparser
import requests

from modules.utils.logger import get_logger

logger = get_logger(__name__)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
FEEDS_JSON_PATH = Path(__file__).resolve().parent / "feeds.json"
REQUEST_TIMEOUT: int = 15      # seconds per feed request
RETRY_ATTEMPTS: int = 2        # how many times to retry a failing feed
RETRY_DELAY: float = 2.0       # seconds between retries


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def load_feeds() -> list[dict[str, Any]]:
    """
    Load the list of RSS feeds from feeds.json.

    Returns
    -------
    list[dict]
        A list of feed configuration dicts with at least ``name`` and ``url``.

    Raises
    ------
    FileNotFoundError
        If feeds.json cannot be found on disk.
    json.JSONDecodeError
        If feeds.json contains malformed JSON.
    """
    logger.info("Loading feeds configuration from: %s", FEEDS_JSON_PATH)

    if not FEEDS_JSON_PATH.exists():
        raise FileNotFoundError(f"feeds.json not found at {FEEDS_JSON_PATH}")

    with FEEDS_JSON_PATH.open("r", encoding="utf-8") as fh:
        feeds = json.load(fh)

    enabled = [f for f in feeds if f.get("enabled", True)]
    logger.info("Loaded %d feed(s) (%d enabled).", len(feeds), len(enabled))
    return enabled


def fetch_all_feeds() -> list[dict[str, Any]]:
    """
    Fetch raw parsed feed objects for every enabled feed.

    Returns
    -------
    list[dict]
        Each element contains:
        ``name``   – human-readable feed name
        ``url``    – original feed URL
        ``parsed`` – feedparser.FeedParserDict, or ``None`` on failure
        ``error``  – error message string, or ``None`` on success
    """
    feeds = load_feeds()
    results: list[dict[str, Any]] = []

    for feed_cfg in feeds:
        name = feed_cfg.get("name", "Unknown")
        url = feed_cfg.get("url", "")

        if not url:
            logger.warning("[%s] No URL configured — skipping.", name)
            results.append({"name": name, "url": url, "parsed": None,
                             "error": "No URL configured"})
            continue

        logger.info("[%s] Fetching feed: %s", name, url)
        parsed, error = _fetch_with_retry(name, url)
        results.append({"name": name, "url": url, "parsed": parsed, "error": error})

    return results


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _fetch_with_retry(name: str, url: str) -> tuple[Any, str | None]:
    """
    Try to download and parse an RSS feed, retrying on transient failures.

    Parameters
    ----------
    name : str
        Human-readable feed name used in log messages.
    url : str
        Feed URL to download.

    Returns
    -------
    tuple
        ``(feedparser.FeedParserDict, None)`` on success.
        ``(None, error_message)`` on final failure.
    """
    for attempt in range(1, RETRY_ATTEMPTS + 1):
        try:
            # Use requests to fetch so we control the timeout, then hand the
            # raw content to feedparser for XML/Atom/RSS parsing.
            response = requests.get(url, timeout=REQUEST_TIMEOUT, headers={
                "User-Agent": "CTI-Platform/2.0 RSS Fetcher (+https://github.com/cti-platform)"
            })
            response.raise_for_status()

            parsed = feedparser.parse(response.content)

            entry_count = len(parsed.get("entries", []))
            logger.info(
                "[%s] Feed downloaded successfully — %d entries found.",
                name, entry_count
            )
            return parsed, None

        except requests.exceptions.Timeout:
            logger.warning(
                "[%s] Attempt %d/%d timed out after %ds.",
                name, attempt, RETRY_ATTEMPTS, REQUEST_TIMEOUT
            )
        except requests.exceptions.ConnectionError as exc:
            logger.warning(
                "[%s] Attempt %d/%d connection error: %s",
                name, attempt, RETRY_ATTEMPTS, exc
            )
        except requests.exceptions.HTTPError as exc:
            logger.warning(
                "[%s] Attempt %d/%d HTTP error: %s",
                name, attempt, RETRY_ATTEMPTS, exc
            )
        except Exception as exc:  # pylint: disable=broad-except
            logger.error(
                "[%s] Attempt %d/%d unexpected error: %s",
                name, attempt, RETRY_ATTEMPTS, exc, exc_info=True
            )
            # Non-retryable — bail immediately
            return None, str(exc)

        if attempt < RETRY_ATTEMPTS:
            logger.info("[%s] Retrying in %.1fs…", name, RETRY_DELAY)
            time.sleep(RETRY_DELAY)

    error_msg = f"Failed after {RETRY_ATTEMPTS} attempt(s)"
    logger.error("[%s] %s", name, error_msg)
    return None, error_msg
