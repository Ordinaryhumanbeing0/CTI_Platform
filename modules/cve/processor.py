"""
High-level CVE processing pipeline.

Processes all unprocessed articles by:

1. Extracting CVEs
2. Normalizing CVEs
3. Validating CVEs
4. Deduplicating against the database
5. Storing new CVEs
6. Linking CVEs to Articles
7. Marking the article as processed
"""

from datetime import datetime

from database.db import db
from database.models import Article

from modules.cve.extractor import extract_cves_from_text
from modules.cve.normalizer import normalize_cve
from modules.cve.validator import validate_cve
from modules.cve.deduplicator import filter_new_cves
from modules.cve.storage import (
    store_cves,
    create_article_relationships,
)
from modules.utils.logger import get_logger

logger = get_logger(__name__)


def process_all_articles(batch_size: int = 100) -> dict:
    """
    Process every article that has not yet undergone CVE extraction.

    Returns
    -------
    dict
        Processing summary.
    """

    summary = {
        "articles_processed": 0,
        "cves_found": 0,
        "new_cves": 0,
        "duplicates": 0,
        "relationships_created": 0,
        "invalid_matches": 0,
        "errors": 0,
    }

    while True:

        # Always fetch the next batch of UNPROCESSED articles.
        batch = (
            Article.query
            .filter_by(cve_processed=False)
            .order_by(Article.id.asc())
            .limit(batch_size)
            .all()
        )

        if not batch:
            break

        logger.info("Processing batch of %d article(s)...", len(batch))

        for article in batch:

            try:

                logger.info(
                    "Processing Article ID=%s | %s",
                    article.id,
                    article.title,
                )

                summary["articles_processed"] += 1

                #########################################################
                # Build searchable text
                #########################################################

                text = " ".join(
                    filter(
                        None,
                        [
                            article.title,
                            article.summary,
                        ],
                    )
                )

                #########################################################
                # Extract CVEs
                #########################################################

                raw_matches = extract_cves_from_text(text)

                logger.info(
                    "Raw CVEs found: %s",
                    raw_matches,
                )

                summary["cves_found"] += len(raw_matches)

                #########################################################
                # Normalize + Validate
                #########################################################

                normalized = []

                for raw in raw_matches:

                    cve = normalize_cve(raw)

                    valid, reason = validate_cve(cve)

                    if valid:
                        normalized.append(cve)
                    else:
                        summary["invalid_matches"] += 1

                        logger.warning(
                            "Rejected %s (%s)",
                            raw,
                            reason,
                        )

                normalized = list(dict.fromkeys(normalized))

                #########################################################
                # Remove existing CVEs
                #########################################################

                new_cves, duplicates = filter_new_cves(normalized)

                summary["duplicates"] += duplicates

                #########################################################
                # Store new CVEs
                #########################################################

                inserted, errors = store_cves(new_cves)

                summary["new_cves"] += inserted
                summary["errors"] += errors

                #########################################################
                # Link Article <-> CVEs
                #########################################################

                relationships = create_article_relationships(
                    article.id,
                    normalized,
                )

                summary["relationships_created"] += relationships

                #########################################################
                # Mark article as processed
                #########################################################

                article.cve_processed = True
                article.last_processed_at = datetime.utcnow()

                db.session.commit()

                logger.info(
                    "Finished Article %s | Found=%d | New=%d | Linked=%d",
                    article.id,
                    len(normalized),
                    inserted,
                    relationships,
                )

            except Exception as exc:

                db.session.rollback()

                summary["errors"] += 1

                logger.exception(
                    "Failed processing Article %s: %s",
                    article.id,
                    exc,
                )

    logger.info("=" * 60)
    logger.info("CVE Processing Finished")
    logger.info("Articles processed : %d", summary["articles_processed"])
    logger.info("CVEs found         : %d", summary["cves_found"])
    logger.info("New CVEs           : %d", summary["new_cves"])
    logger.info("Duplicates         : %d", summary["duplicates"])
    logger.info("Relationships      : %d", summary["relationships_created"])
    logger.info("Invalid            : %d", summary["invalid_matches"])
    logger.info("Errors             : %d", summary["errors"])
    logger.info("=" * 60)

    return summary