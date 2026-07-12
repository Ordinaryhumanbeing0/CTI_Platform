import json
from datetime import datetime

from flask import Blueprint, jsonify, render_template, request
from sqlalchemy import distinct, func, text

from database.db import db
from database.models import Article, CVE
from modules.cve.enrichment import enrich_cve

# Create the main Blueprint
main_bp = Blueprint('main', __name__)


@main_bp.route('/')
def index():
    """Render the CTI Platform Dashboard (welcome page)."""
    return render_template('index.html')


@main_bp.route('/health')
def health():
    """
    Health check endpoint.
    Verifies that the database is connected and responsive.
    """
    try:
        # Use connection pool directly to avoid leaving open transactions on the session
        with db.engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return jsonify({
            "status": "ok",
            "database": "connected"
        }), 200
    except Exception as e:
        # Return a 500 Internal Server Error if the database connection fails
        return jsonify({
            "status": "error",
            "database": "disconnected",
            "message": str(e)
        }), 500


def get_last_updated() -> str:
    """Helper to query the latest updated/created timestamp from articles and CVEs."""
    try:
        max_article_created = db.session.query(func.max(Article.created_at)).scalar()
        max_article_updated = db.session.query(func.max(Article.updated_at)).scalar()
        max_cve_created = db.session.query(func.max(CVE.created_at)).scalar()
        max_cve_updated = db.session.query(func.max(CVE.updated_at)).scalar()
        
        times = [t for t in [max_article_created, max_article_updated, max_cve_created, max_cve_updated] if t is not None]
        if times:
            latest_time = max(times)
            return latest_time.strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception as exc:
        pass
    return "1970-01-01T00:00:00Z"


@main_bp.route('/api/dashboard/status', methods=['GET'])
def dashboard_status():
    """Lightweight endpoint returning only the database's last updated timestamp."""
    return jsonify({
        "last_updated": get_last_updated()
    }), 200


@main_bp.route('/api/dashboard/summary')
def dashboard_summary():
    """Return live dashboard metrics and recent articles for the frontend."""
    try:
        article_count = Article.query.count()
        source_count = db.session.query(func.count(distinct(Article.source))).scalar() or 0
        recent_articles = Article.query.order_by(
            Article.published_date.desc(),
            Article.created_at.desc(),
        ).limit(10).all()
        cve_count = CVE.query.count()
        recent_cves = CVE.query.order_by(
            CVE.published_date.desc(),
            CVE.created_at.desc(),
        ).limit(10).all()

        sources_list = [source[0] for source in db.session.query(distinct(Article.source)).order_by(Article.source).all() if source[0]]

        return jsonify({
            "status": "success",
            "last_updated": get_last_updated(),
            "stats": {
                "article_count": article_count,
                "source_count": source_count,
                "cve_count": cve_count,
                "sources": sources_list,
            },
            "articles": [_article_to_dict(article) for article in recent_articles],
            "cves": [_cve_to_dict(cve) for cve in recent_cves],
            
            # Legacy fields for backwards compatibility
            "article_count": article_count,
            "source_count": source_count,
            "sources": sources_list,
            "recent_articles": [_article_to_dict(article) for article in recent_articles],
            "cve_count": cve_count,
        }), 200
    except Exception as exc:  # pylint: disable=broad-except
        return jsonify({
            "status": "error",
            "message": str(exc),
        }), 500


@main_bp.route('/api/cves/enrich', methods=['POST'])
def enrich_cves():
    """Enrich one or more CVEs from NVD and CISA data sources."""
    payload = request.get_json(silent=True) or {}
    cve_ids = payload.get('cve_ids') or []

    if not isinstance(cve_ids, list) or not cve_ids:
        return jsonify({"status": "error", "message": "Provide a non-empty 'cve_ids' list."}), 400

    results = []
    for cve_id in cve_ids:
        results.append(enrich_cve(str(cve_id)))

    return jsonify({"status": "success", "results": results}), 200


def _article_to_dict(article: Article) -> dict:
    return {
        "id": article.id,
        "title": article.title,
        "source": article.source,
        "author": article.author,
        "url": article.url,
        "guid": article.guid,
        "summary": article.summary,
        "tags": article.tags,
        "published_date": article.published_date.isoformat() if article.published_date else None,
        "created_at": article.created_at.isoformat() if article.created_at else None,
    }


def _cve_to_dict(cve: CVE) -> dict:
    epss_entry = cve.epss_entries[-1] if cve.epss_entries else None
    references = []
    if cve.references:
        try:
            references = json.loads(cve.references)
        except json.JSONDecodeError:
            references = [line for line in cve.references.splitlines() if line.strip()]

    return {
        "id": cve.id,
        "cvss": cve.cvss,
        "severity": cve.severity,
        "published_date": cve.published_date.isoformat() if cve.published_date else None,
        "modified_date": cve.modified_date.isoformat() if cve.modified_date else None,
        "vendor": cve.vendor,
        "product": cve.product,
        "description": cve.description,
        "attack_vector": cve.attack_vector,
        "attack_complexity": cve.attack_complexity,
        "privileges_required": cve.privileges_required,
        "user_interaction": cve.user_interaction,
        "scope": cve.scope,
        "confidentiality_impact": cve.confidentiality_impact,
        "integrity_impact": cve.integrity_impact,
        "availability_impact": cve.availability_impact,
        "cwe": cve.cwe,
        "references": references,
        "epss": epss_entry.epss if epss_entry else None,
        "percentile": epss_entry.percentile if epss_entry else None,
        "kev": bool(cve.kev_entries),
        "created_at": cve.created_at.isoformat() if cve.created_at else None,
    }
