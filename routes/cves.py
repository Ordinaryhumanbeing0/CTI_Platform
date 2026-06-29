from flask import Blueprint, jsonify
from database.models import CVE
from sqlalchemy import desc
from modules.cve.processor import process_all_articles
from modules.utils.logger import get_logger

logger = get_logger(__name__)

cves_bp = Blueprint('cves', __name__, url_prefix='/api/cves')


@cves_bp.route('/', methods=['GET'])
def list_cves():
    query = CVE.query.order_by(desc(CVE.created_at))
    results = []
    for c in query.all():
        results.append({
            'id': c.id,
            'article_count': c.articles.count(),
            'discovered_at': c.created_at.isoformat() if c.created_at else None
        })
    return jsonify({'status': 'success', 'cves': results}), 200



@cves_bp.route('/extract', methods=['GET'])
def extract_cves():
    """Trigger CVE extraction across stored articles."""
    logger.info("Manual CVE extraction triggered via /api/cves/extract")
    try:
        summary = process_all_articles()
        return jsonify({"status": "success", **summary}), 200
    except Exception as exc:
        logger.error("Error running CVE extraction: %s", exc, exc_info=True)
        return jsonify({"status": "error", "message": str(exc)}), 500
