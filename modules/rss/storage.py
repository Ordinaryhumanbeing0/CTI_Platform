"""
modules/rss/storage.py
----------------------
Persists new articles to the MySQL database via SQLAlchemy.

Responsibilities
----------------
- Accept a list of normalised article dicts.
- Map each dict to an ``Article`` ORM instance.
- Commit in a single transaction per batch for performance.
- Roll back cleanly on any database error and log the failure.
"""

from typing import Any

from database.db import db
from database.models import Article
from modules.utils.logger import get_logger

logger = get_logger(__name__)


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def store_articles(articles: list[dict[str, Any]]) -> tuple[int, list[Article]]:
    """
    Persist a list of new (already-deduplicated) articles to the database.

    Parameters
    ----------
    articles : list[dict]
        Normalised article dicts — these should have already passed through
        ``deduplicator.filter_new_articles()`` to remove duplicates.

    Returns
    -------
    tuple[int, list[Article]]
        The number of articles successfully inserted, and the list of inserted Article objects.
    """
    if not articles:
        logger.info("No new articles to store.")
        return 0, []

    inserted = 0
    inserted_articles = []
    try:
        for article_data in articles:
            obj = _dict_to_model(article_data)
            db.session.add(obj)
            inserted_articles.append(obj)
            inserted += 1
            logger.info(
                "Queued for insert: '%s' [%s]",
                article_data.get("title", "<no title>")[:80],
                article_data.get("source", "")
            )

        db.session.commit()
        logger.info("Successfully committed %d article(s) to the database.", inserted)

    except Exception as exc:  # pylint: disable=broad-except
        db.session.rollback()
        logger.error(
            "Database error — rolled back %d article(s): %s",
            inserted, exc, exc_info=True
        )
        inserted = 0
        inserted_articles = []

    return inserted, inserted_articles


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _dict_to_model(data: dict[str, Any]) -> Article:
    """
    Map a normalised article dict to an ``Article`` ORM instance.

    Parameters
    ----------
    data : dict
        Normalised article dict produced by the parser module.

    Returns
    -------
    Article
        An unsaved SQLAlchemy model instance.
    """
    return Article(
        title=data.get("title", ""),
        url=data.get("url") or None,
        guid=data.get("guid") or None,
        summary=data.get("summary") or None,
        author=data.get("author") or None,
        source=data.get("source") or None,
        published_date=data.get("published_date") or None,
        tags=data.get("tags") or None,
    )
