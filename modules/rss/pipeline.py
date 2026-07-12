"""
modules/rss/pipeline.py
-----------------------
Top-level orchestrator for the RSS ingestion workflow.

Data flow
---------
fetcher.fetch_all_feeds()
    → parser.parse_all_feeds()
        → deduplicator.filter_new_articles()
            → storage.store_articles()

The ``run_pipeline()`` function must be called inside a Flask application
context so that SQLAlchemy can access the database.
"""

from typing import Any

from modules.rss import fetcher, parser, deduplicator, storage
from modules.utils.logger import get_logger

logger = get_logger(__name__)


def run_pipeline() -> dict[str, Any]:
    """
    Execute the full RSS ingestion pipeline.

    Must be called within a Flask application context.

    Returns
    -------
    dict
        Summary with keys:
        ``feeds_processed``, ``articles_found``, ``articles_added``,
        ``duplicates_skipped``, ``errors``.
    """
    logger.info("=" * 60)
    logger.info("RSS Ingestion Pipeline — START")
    logger.info("=" * 60)

    summary: dict[str, Any] = {
        "feeds_processed": 0,
        "articles_found": 0,
        "articles_added": 0,
        "duplicates_skipped": 0,
        "errors": 0,
    }

    # ------------------------------------------------------------------
    # Step 1 — Fetch
    # ------------------------------------------------------------------
    try:
        feed_results = fetcher.fetch_all_feeds()
    except FileNotFoundError as exc:
        logger.error("Cannot locate feeds.json: %s", exc)
        summary["errors"] += 1
        return summary

    total_feeds = len(feed_results)
    error_feeds = sum(1 for r in feed_results if r["error"])
    summary["feeds_processed"] = total_feeds - error_feeds
    summary["errors"] = error_feeds

    logger.info(
        "Feeds: %d total, %d fetched successfully, %d failed.",
        total_feeds, summary["feeds_processed"], error_feeds
    )

    # ------------------------------------------------------------------
    # Step 2 — Parse
    # ------------------------------------------------------------------
    all_articles = parser.parse_all_feeds(feed_results)
    summary["articles_found"] = len(all_articles)

    # ------------------------------------------------------------------
    # Step 3 — Deduplicate
    # ------------------------------------------------------------------
    new_articles, duplicate_count = deduplicator.filter_new_articles(all_articles)
    summary["duplicates_skipped"] = duplicate_count

    # ------------------------------------------------------------------
    # Step 4 — Store
    # ------------------------------------------------------------------
    inserted_count, inserted_articles = storage.store_articles(new_articles)
    summary["articles_added"] = inserted_count

    # ------------------------------------------------------------------
    # Summary
    # ------------------------------------------------------------------
    logger.info("=" * 60)
    logger.info("RSS Ingestion Pipeline — COMPLETE")
    logger.info(
        "  Feeds processed : %d", summary["feeds_processed"]
    )
    logger.info(
        "  Articles found  : %d", summary["articles_found"]
    )
    logger.info(
        "  Articles added  : %d", summary["articles_added"]
    )
    logger.info(
        "  Duplicates skip : %d", summary["duplicates_skipped"]
    )
    logger.info(
        "  Errors          : %d", summary["errors"]
    )
    logger.info("=" * 60)

    return summary
