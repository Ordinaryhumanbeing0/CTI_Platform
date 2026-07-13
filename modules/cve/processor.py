"""High-level CVE processing pipeline for articles."""
from datetime import datetime
from typing import List, Tuple
from modules.cve.extractor import extract_cves_from_text
from modules.cve.normalizer import normalize_cve
from modules.cve.validator import validate_cve
from modules.cve.deduplicator import filter_new_cves
from modules.cve.storage import store_cves, create_article_relationships
from modules.utils.logger import get_logger
from database.models import Article
from datetime import datetime
from database.db import db

logger = get_logger(__name__)


def process_all_articles(batch_size: int = 100) -> dict:
    """Process all articles and extract CVEs.

    Returns a summary dict.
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

    # Iterate articles in batches
    Article.query.filter_by(cve_processed=False)
    offset = 0
    while True:
        batch = Article.query.limit(batch_size).offset(offset).all()
        if not batch:
            break
        for article in batch:
            try:
                logger.info("Processing article id=%s", article.id)
                summary["articles_processed"] += 1

                text = ' '.join(filter(None, [article.title, article.summary]))
                # article body not currently stored; if present add here

                raw = extract_cves_from_text(text)
                summary["cves_found"] += len(raw)

                # Normalize and validate
                normalized = []
                invalid = 0
                for r in raw:
                    n = normalize_cve(r)
                    ok, reason = validate_cve(n)
                    if ok:
                        normalized.append(n)
                    else:
                        invalid += 1
                        logger.debug("Invalid CVE '%s' reason=%s", r, reason)
                summary["invalid_matches"] += invalid

                # Deduplicate across DB
                new_cves, dup_count = filter_new_cves(normalized)
                summary["duplicates"] += dup_count

                # Store new CVEs
                inserted, err = store_cves(new_cves)
                summary["new_cves"] += inserted
                summary["errors"] += err

                # Create relationships (for both new and existing CVEs normalized)
                # Use unique normalized list
                unique_norm = list(dict.fromkeys(normalized))
                created = create_article_relationships(article.id, unique_norm)
                summary["relationships_created"] += created

                article.cve_processed = True
                article.last_processed_at = datetime.utcnow()
                
                db.session.commit()

                logger.info("Article %s: found=%d invalid=%d new=%d dup=%d rel_created=%d",
                            article.id, len(raw), invalid, inserted, dup_count, created)
            except Exception as exc:  # pylint: disable=broad-except
                logger.error("Error processing article %s: %s", article.id, exc, exc_info=True)
                summary["errors"] += 1
        offset += batch_size
    return summary
