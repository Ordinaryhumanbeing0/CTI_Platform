"""
routes/rss.py
-------------
Flask API Blueprint for the RSS Ingestion Engine.

Endpoints
---------
GET /api/rss/update
    Trigger the full RSS ingestion pipeline manually.

GET /api/rss/articles
    Return all stored articles ordered by newest first, with pagination.
"""

from flask import Blueprint, jsonify, request, current_app
from sqlalchemy import case
from database.models import Article
from modules.rss.pipeline import run_pipeline
from modules.utils.logger import get_logger
from modules.cve.processor import process_all_articles

logger = get_logger(__name__)

rss_bp = Blueprint("rss", __name__, url_prefix="/api/rss")


# ---------------------------------------------------------------------------
# POST / GET /api/rss/update
# ---------------------------------------------------------------------------

@rss_bp.route("/update", methods=["GET", "POST"])
def update():
    """
    Trigger the RSS ingestion pipeline.

    Returns
    -------
    JSON
        {
            "status": "success" | "error",
            "feeds_processed": int,
            "articles_found": int,
            "articles_added": int,
            "duplicates_skipped": int,
            "errors": int
        }
    """
    logger.info("Manual RSS update triggered via API.")

    try:
        summary = run_pipeline()
        status = "error" if summary["errors"] > 0 and summary["feeds_processed"] == 0 else "success"
        response = {
            "status": status,
            "feeds_processed": summary["feeds_processed"],
            "articles_found": summary["articles_found"],
            "articles_added": summary["articles_added"],
            "duplicates_skipped": summary["duplicates_skipped"],
            "errors": summary["errors"],
        }
        http_status = 200
        logger.info("RSS update complete: %s", response)
    except Exception as exc:  # pylint: disable=broad-except
        logger.error("Unhandled error during RSS update: %s", exc, exc_info=True)
        response = {
            "status": "error",
            "message": str(exc),
            "feeds_processed": 0,
            "articles_found": 0,
            "articles_added": 0,
            "duplicates_skipped": 0,
            "errors": 1,
        }
        http_status = 500

    return jsonify(response), http_status


# ---------------------------------------------------------------------------
# GET /api/rss/articles
# ---------------------------------------------------------------------------

@rss_bp.route("/articles", methods=["GET"])
def get_articles():
    """
    Return stored RSS articles ordered by newest first.

    Query Parameters
    ----------------
    page : int
        Page number (1-based). Default: 1.
    per_page : int
        Items per page (max 100). Default: 20.
    source : str
        Filter by source name (partial, case-insensitive).

    Returns
    -------
    JSON
        {
            "status": "success",
            "page": int,
            "per_page": int,
            "total": int,
            "total_pages": int,
            "articles": [ {...}, ... ]
        }
    """
    page = max(1, request.args.get("page", 1, type=int))
    per_page = min(100, max(1, request.args.get("per_page", 20, type=int)))
    source_filter = request.args.get("source", "").strip()

    # MySQL-compatible ordering: rows with NULL published_date sort last,
    # then by created_at descending as the tiebreaker.
    null_last = case(
        (Article.published_date.is_(None), 1),
        else_=0
    )
    query = (
        Article.query
        .order_by(null_last, Article.published_date.desc(), Article.created_at.desc())
    )

    if source_filter:
        query = query.filter(Article.source.ilike(f"%{source_filter}%"))

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    articles = [_article_to_dict(a) for a in pagination.items]

    return jsonify({
        "status": "success",
        "page": page,
        "per_page": per_page,
        "total": pagination.total,
        "total_pages": pagination.pages,
        "articles": articles,
    }), 200


# ---------------------------------------------------------------------------
# CVE extraction trigger (runs on all unprocessed articles)
# ---------------------------------------------------------------------------


@rss_bp.route("/extract-cves", methods=["GET"])
def extract_cves():
    logger.info("Manual CVE extraction triggered via API.")
    try:
        summary = process_all_articles()
        return jsonify({"status": "success", **summary}), 200
    except Exception as exc:
        logger.error("Unhandled error during CVE extraction: %s", exc, exc_info=True)
        return jsonify({"status": "error", "message": str(exc)}), 500


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _article_to_dict(article: Article) -> dict:
    """Serialise an Article ORM object to a JSON-safe dict."""
    return {
        "id": article.id,
        "title": article.title,
        "source": article.source,
        "author": article.author,
        "url": article.url,
        "guid": article.guid,
        "summary": article.summary,
        "tags": article.tags,
        "published_date": (
            article.published_date.isoformat() if article.published_date else None
        ),
        "created_at": (
            article.created_at.isoformat() if article.created_at else None
        ),
    }
