"""
rss_scanner.py

Standalone RSS Scanner for the CTI Platform.

This script continuously scans configured RSS feeds every
10 minutes and stores newly discovered articles into the
existing MySQL database.

Run:
    python rss_scanner.py
"""

import time
import logging
import feedparser

from datetime import datetime
from email.utils import parsedate_to_datetime

from app import create_app
from database.db import db
from database.models import Article


# -------------------------------------------------------
# Configuration
# -------------------------------------------------------

SCAN_INTERVAL = 600      # 10 minutes

RSS_FEEDS = [
    ("The Hacker News", "https://feeds.feedburner.com/TheHackersNews"),
    ("BleepingComputer", "https://www.bleepingcomputer.com/feed/"),
    ("KrebsOnSecurity", "https://krebsonsecurity.com/feed/"),
    ("CISA", "https://www.cisa.gov/news.xml"),
]


# -------------------------------------------------------
# Logging
# -------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)

logger = logging.getLogger("RSS Scanner")


# -------------------------------------------------------
# Helpers
# -------------------------------------------------------

def parse_date(entry):
    """Safely convert RSS date into datetime."""

    for field in ("published", "updated"):

        value = entry.get(field)

        if value:
            try:
                return parsedate_to_datetime(value)
            except Exception:
                pass

    return datetime.utcnow()


# -------------------------------------------------------
# RSS Scan
# -------------------------------------------------------

def scan():

    logger.info("=" * 60)
    logger.info("Starting RSS Scan")

    total_articles = 0
    inserted = 0
    duplicates = 0
    feed_errors = 0

    app = create_app()

    with app.app_context():

        for source_name, feed_url in RSS_FEEDS:

            logger.info(f"Scanning {source_name}")

            try:

                feed = feedparser.parse(feed_url)

                logger.info(f"Found {len(feed.entries)} articles")

                for entry in feed.entries:

                    total_articles += 1

                    url = entry.get("link")

                    if not url:
                        continue

                    # Duplicate article
                    if Article.query.filter_by(url=url).first():

                        duplicates += 1
                        continue

                    article = Article(

                        title=entry.get("title", "Untitled"),

                        source=source_name,

                        author=entry.get("author"),

                        url=url,

                        guid=entry.get("id", url),

                        summary=entry.get("summary", ""),

                        tags=",".join(
                            tag["term"] if isinstance(tag, dict) else tag.term
                            for tag in entry.get("tags", [])
                        ) if entry.get("tags") else None,

                        published_date=parse_date(entry)
                    )

                    db.session.add(article)

                    inserted += 1

                logger.info(f"Completed {source_name}")

            except Exception as e:

                feed_errors += 1

                logger.error(f"{source_name} failed")

                logger.exception(e)

        try:

            db.session.commit()

            logger.info("Database commit successful")

        except Exception as e:

            db.session.rollback()

            logger.exception("Database commit failed")

            logger.exception(e)

    logger.info("-" * 60)
    logger.info(f"Feeds scanned      : {len(RSS_FEEDS)}")
    logger.info(f"Articles found     : {total_articles}")
    logger.info(f"Inserted           : {inserted}")
    logger.info(f"Duplicates skipped : {duplicates}")
    logger.info(f"Feed errors        : {feed_errors}")
    logger.info("=" * 60)

    return inserted


# -------------------------------------------------------
# Background Service
# -------------------------------------------------------

def run():

    logger.info("")
    logger.info("=" * 60)
    logger.info("CTI RSS Background Scanner Started")
    logger.info("Polling Interval : 10 minutes")
    logger.info("=" * 60)

    while True:

        start = time.time()

        try:

            new_articles = scan()

            logger.info(f"Scan finished. {new_articles} new articles inserted.")

        except KeyboardInterrupt:

            logger.info("Scanner stopped by user.")

            break

        except Exception:

            logger.exception("Unexpected scanner failure")

        elapsed = time.time() - start

        sleep_time = max(0, SCAN_INTERVAL - elapsed)

        logger.info(f"Next scan in {int(sleep_time)} seconds...\n")

        time.sleep(sleep_time)


# -------------------------------------------------------

if __name__ == "__main__":
    run()