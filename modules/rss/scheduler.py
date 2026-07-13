"""
modules/rss/scheduler.py
------------------------
Background scheduler for automatic RSS ingestion, CVE extraction, and NVD enrichment.
"""

import logging
from modules.utils.logger import get_logger

logger = get_logger(__name__)


def run_scheduled_pipeline(app) -> None:
    """
    Runs every 10 minutes.

    Workflow:
        RSS Fetch
            ↓
        Parse Articles
            ↓
        Deduplicate Articles
            ↓
        Store Articles
            ↓
        Extract CVEs
            ↓
        Store CVEs
            ↓
        Link Articles ↔ CVEs
            ↓
        Enrich New CVEs
    """

    with app.app_context():

        from modules.rss import fetcher, parser, deduplicator, storage

        from modules.cve.extractor import extract_cves_from_text
        from modules.cve.normalizer import normalize_cve
        from modules.cve.validator import validate_cve
        from modules.cve.deduplicator import filter_new_cves
        from modules.cve.storage import (
            store_cves,
            create_article_relationships,
        )
        from modules.cve.enrichment import enrich_cve

        logger.info("=" * 70)
        logger.info("[Scheduler] RSS scan started...")

        # ---------------------------------------------------------
        # Fetch RSS feeds
        # ---------------------------------------------------------

        try:
            feed_results = fetcher.fetch_all_feeds()
        except Exception as exc:
            logger.exception("[Scheduler] RSS fetch failed: %s", exc)
            return

        # ---------------------------------------------------------
        # Parse feeds
        # ---------------------------------------------------------

        all_articles = parser.parse_all_feeds(feed_results)

        logger.info(
            "[Scheduler] %d articles fetched.",
            len(all_articles),
        )

        # ---------------------------------------------------------
        # Remove duplicates
        # ---------------------------------------------------------

        new_articles, duplicate_count = deduplicator.filter_new_articles(
            all_articles
        )

        logger.info(
            "[Scheduler] %d duplicate articles skipped.",
            duplicate_count,
        )

        # ---------------------------------------------------------
        # Store articles
        # ---------------------------------------------------------

        inserted_count, inserted_articles = storage.store_articles(
            new_articles
        )

        logger.info(
            "[Scheduler] %d new articles inserted.",
            inserted_count,
        )

        # ---------------------------------------------------------
        # Extract CVEs
        # ---------------------------------------------------------

        total_cves = 0
        newly_discovered_cves = []

        for article in inserted_articles:

            try:

                text = " ".join(
                    filter(
                        None,
                        [
                            article.title,
                            article.summary,
                        ],
                    )
                )

                logger.info("-" * 60)
                logger.info("Article ID : %s", article.id)
                logger.info("Title      : %s", article.title)

                raw = extract_cves_from_text(text)

                logger.info("Raw CVEs   : %s", raw)

                normalized = []

                for cve in raw:

                    normalized_cve = normalize_cve(cve)

                    valid, reason = validate_cve(normalized_cve)

                    if valid:

                        normalized.append(normalized_cve)

                    else:

                        logger.warning(
                            "Rejected CVE: %s | Reason: %s",
                            normalized_cve,
                            reason,
                        )

                logger.info(
                    "Normalized : %s",
                    normalized,
                )

                if not normalized:
                    continue

                unique = list(dict.fromkeys(normalized))

                total_cves += len(unique)

                new_cves, duplicates = filter_new_cves(unique)

                logger.info("New CVEs   : %s", new_cves)
                logger.info("Duplicates : %d", duplicates)

                if new_cves:

                    store_cves(new_cves)

                    newly_discovered_cves.extend(new_cves)

                create_article_relationships(
                    article.id,
                    unique,
                )

            except Exception:

                logger.exception(
                    "[Scheduler] Failed processing article %s",
                    article.id,
                )

        # ---------------------------------------------------------
        # Enrichment
        # ---------------------------------------------------------

        newly_discovered_cves = list(
            dict.fromkeys(newly_discovered_cves)
        )

        for cve in newly_discovered_cves:

            try:

                enrich_cve(cve)

            except Exception:

                logger.exception(
                    "Failed to enrich %s",
                    cve,
                )

        logger.info(
            "[Scheduler] %d CVEs extracted.",
            total_cves,
        )

        logger.info(
            "[Scheduler] Enrichment complete."
        )

        logger.info(
            "[Scheduler] Next execution in 10 minutes."
        )

        logger.info("=" * 70)


def start_scheduler(app, interval_minutes: int = 10):

    try:

        from apscheduler.schedulers.background import (
            BackgroundScheduler,
        )

        from apscheduler.triggers.interval import (
            IntervalTrigger,
        )

    except ImportError:

        logger.error(
            "APScheduler not installed."
        )

        return

    scheduler = BackgroundScheduler(
        job_defaults={
            "coalesce": True,
            "max_instances": 1,
        },
        logger=logging.getLogger("apscheduler"),
    )

    scheduler.add_job(
        func=run_scheduled_pipeline,
        args=[app],
        trigger=IntervalTrigger(minutes=interval_minutes),
        id="rss_ingestion_scheduler",
        replace_existing=True,
    )

    scheduler.start()

    logger.info(
        "RSS Scheduler started (%d minute interval).",
        interval_minutes,
    )


def stop_scheduler(scheduler):

    if scheduler and scheduler.running:

        scheduler.shutdown(wait=False)

        logger.info("RSS Scheduler stopped.")