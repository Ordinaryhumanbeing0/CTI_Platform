"""
modules/rss/deduplicator.py
---------------------------
Detects whether an article already exists in the database.

Deduplication priority
-----------------------
1. Article URL  — checked first (most reliable unique key).
2. GUID         — fallback when URL is absent or empty.

Articles that match an existing record on either key are classified as
duplicates and should be skipped during storage.
"""

from typing import Any

from database.models import Article
from modules.utils.logger import get_logger

logger = get_logger(__name__)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def is_duplicate(article: dict[str, Any]) -> bool:
    """
    Query the database to determine whether an article already exists.

    Parameters
    ----------
    article : dict
        A normalised article dict produced by the parser module.
        Expected keys: ``url``, ``guid``.

    Returns
    -------
    bool
        ``True`` if a duplicate exists, ``False`` otherwise.
    """
    url = (article.get("url") or "").strip()
    guid = (article.get("guid") or "").strip()

    # -- Primary check: URL --------------------------------------------------
    if url:
        exists = Article.query.filter_by(url=url).first()
        if exists:
            logger.debug(
                "Duplicate detected by URL: %s (DB id=%s)", url, exists.id
            )
            return True

    # -- Fallback check: GUID ------------------------------------------------
    if guid:
        exists = Article.query.filter_by(guid=guid).first()
        if exists:
            logger.debug(
                "Duplicate detected by GUID: %s (DB id=%s)", guid, exists.id
            )
            return True

    return False


def filter_new_articles(articles: list[dict[str, Any]]) -> tuple[list, int]:
    """
    Partition a list of parsed articles into new and duplicate sets.

    Parameters
    ----------
    articles : list[dict]
        Normalised article dicts from the parser.

    Returns
    -------
    tuple[list[dict], int]
        ``(new_articles, duplicate_count)`` where ``new_articles`` contains
        only articles not yet stored in the database.
    """
    new_articles: list[dict[str, Any]] = []
    duplicate_count: int = 0

    for article in articles:
        if is_duplicate(article):
            duplicate_count += 1
            logger.info(
                "Skipping duplicate article: '%s'",
                article.get("title", "<no title>")[:80]
            )
        else:
            new_articles.append(article)

    logger.info(
        "Deduplication complete — new: %d, duplicates skipped: %d",
        len(new_articles), duplicate_count
    )
    return new_articles, duplicate_count
