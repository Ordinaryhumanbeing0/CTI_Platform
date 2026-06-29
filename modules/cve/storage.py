"""Storage helpers for discovered CVEs."""
from typing import List, Tuple
from database.db import db
from database.models import CVE, Article
from sqlalchemy.exc import SQLAlchemyError
from modules.utils.logger import get_logger

logger = get_logger(__name__)


def store_cves(cve_ids: List[str]) -> Tuple[int, int]:
    """Insert new CVEs into the CVE table.

    Returns (inserted_count, errors)
    """
    inserted = 0
    errors = 0
    if not cve_ids:
        return 0, 0
    try:
        for cve_id in cve_ids:
            obj = CVE(id=cve_id)
            db.session.add(obj)
            inserted += 1
        db.session.commit()
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.error("DB error storing CVEs: %s", exc, exc_info=True)
        errors = 1
        inserted = 0
    return inserted, errors


def create_article_relationships(article_id: int, cve_ids: List[str]) -> int:
    """Create relationships between an article and CVEs. Returns number created."""
    created = 0
    if not cve_ids:
        return 0
    try:
        article = Article.query.get(article_id)
        if not article:
            return 0
        for cve_id in cve_ids:
            cve = CVE.query.get(cve_id)
            if cve and not article.cves.filter_by(id=cve_id).first():
                article.cves.append(cve)
                created += 1
        db.session.add(article)
        db.session.commit()
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.error("DB error creating relationships for article %s: %s", article_id, exc, exc_info=True)
        created = 0
    return created
