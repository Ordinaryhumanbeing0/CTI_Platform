"""
modules/rss/parser.py
---------------------
Transforms raw feedparser entries into normalised Article dicts.

Every function in this module is pure — no I/O, no database access.
"""

import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any

from modules.utils.logger import get_logger

logger = get_logger(__name__)

# Maximum lengths that match the Article table column definitions
_MAX_TITLE_LEN: int = 255
_MAX_URL_LEN: int = 512
_MAX_SOURCE_LEN: int = 100
_MAX_AUTHOR_LEN: int = 150
_MAX_GUID_LEN: int = 512
_MAX_TAGS_LEN: int = 500


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def parse_feed(feed_result: dict[str, Any]) -> list[dict[str, Any]]:
    """
    Extract and normalise all entries from a single fetched feed.

    Parameters
    ----------
    feed_result : dict
        One element from the list returned by ``fetcher.fetch_all_feeds()``.
        Must contain ``name``, ``url``, ``parsed``, and ``error`` keys.

    Returns
    -------
    list[dict]
        A list of normalised article dicts ready for deduplication / storage.
        Empty list if the feed failed to load or contains no entries.
    """
    name = feed_result.get("name", "Unknown")
    parsed = feed_result.get("parsed")

    if parsed is None:
        logger.warning("[%s] Skipping — no parsed data available.", name)
        return []

    entries = parsed.get("entries", [])
    if not entries:
        logger.info("[%s] No entries found in feed.", name)
        return []

    articles: list[dict[str, Any]] = []
    for entry in entries:
        try:
            article = _parse_entry(entry, source_name=name)
            if article:
                articles.append(article)
        except Exception as exc:  # pylint: disable=broad-except
            logger.error(
                "[%s] Failed to parse entry '%s': %s",
                name, entry.get("title", "<no title>"), exc, exc_info=True
            )

    logger.info("[%s] Parsed %d/%d entries successfully.", name, len(articles), len(entries))
    return articles


def parse_all_feeds(feed_results: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Parse every feed result into a flat list of normalised articles.

    Parameters
    ----------
    feed_results : list[dict]
        Output of ``fetcher.fetch_all_feeds()``.

    Returns
    -------
    list[dict]
        All articles across all feeds.
    """
    all_articles: list[dict[str, Any]] = []
    for feed_result in feed_results:
        all_articles.extend(parse_feed(feed_result))
    logger.info("Total articles parsed across all feeds: %d", len(all_articles))
    return all_articles


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _parse_entry(entry: Any, source_name: str) -> dict[str, Any] | None:
    """
    Map a single feedparser entry to a normalised article dict.

    Parameters
    ----------
    entry : feedparser.util.FeedParserDict
        Raw entry object from feedparser.
    source_name : str
        Name of the parent feed (used as the ``source`` field).

    Returns
    -------
    dict or None
        Normalised article dict, or ``None`` if the entry has no usable title.
    """
    title = _clean_text(entry.get("title", ""))
    if not title:
        logger.debug("Skipping entry with no title from [%s].", source_name)
        return None

    link = _truncate(entry.get("link", ""), _MAX_URL_LEN)
    guid = _extract_guid(entry)
    summary = _clean_html(entry.get("summary", entry.get("description", "")))
    author = _truncate(_clean_text(entry.get("author", "")), _MAX_AUTHOR_LEN)
    published_date = _parse_date(entry)
    tags = _extract_tags(entry)

    article: dict[str, Any] = {
        "title": _truncate(title, _MAX_TITLE_LEN),
        "url": link,
        "guid": _truncate(guid, _MAX_GUID_LEN),
        "summary": summary,
        "author": _truncate(author, _MAX_AUTHOR_LEN),
        "source": _truncate(source_name, _MAX_SOURCE_LEN),
        "published_date": published_date,
        "tags": _truncate(tags, _MAX_TAGS_LEN),
    }
    return article


def _extract_guid(entry: Any) -> str:
    """Return the best available unique identifier for the entry."""
    return (
        entry.get("id")
        or entry.get("link")
        or entry.get("title", "")
    )


def _parse_date(entry: Any) -> datetime | None:
    """
    Attempt to parse a publication date from the feedparser entry.

    Tries ``published_parsed``, ``updated_parsed`` (struct_time tuples
    provided by feedparser), and falls back to the raw ``published``/
    ``updated`` strings.
    """
    # feedparser provides pre-parsed struct_time tuples
    for key in ("published_parsed", "updated_parsed"):
        struct = entry.get(key)
        if struct:
            try:
                return datetime(*struct[:6], tzinfo=timezone.utc).replace(tzinfo=None)
            except (TypeError, ValueError):
                pass

    # Fall back to raw string parsing (RFC 2822 / HTTP-date)
    for key in ("published", "updated"):
        raw = entry.get(key, "")
        if raw:
            try:
                dt = parsedate_to_datetime(raw)
                return dt.replace(tzinfo=None)
            except Exception:  # pylint: disable=broad-except
                pass

    return None


def _extract_tags(entry: Any) -> str:
    """
    Collect category/tag labels and return a comma-separated string.
    """
    tags = entry.get("tags", [])
    if not tags:
        return ""
    labels = [t.get("term", "") for t in tags if t.get("term")]
    return ", ".join(labels)


def _clean_text(text: str) -> str:
    """Strip leading/trailing whitespace and collapse internal whitespace."""
    return " ".join(text.split()).strip()


def _clean_html(html: str) -> str:
    """
    Remove HTML tags from a string and collapse whitespace.
    Uses a simple regex — sufficient for RSS summaries.
    """
    clean = re.sub(r"<[^>]+>", " ", html or "")
    return _clean_text(clean)


def _truncate(value: str, max_len: int) -> str:
    """Truncate a string to ``max_len`` characters."""
    if not value:
        return ""
    return value[:max_len]
