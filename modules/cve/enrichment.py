import json
from datetime import datetime
from typing import Any

import requests
from sqlalchemy.exc import SQLAlchemyError

from database.db import db
from database.models import CVE, EPSS, KEV
from modules.utils.logger import get_logger

logger = get_logger(__name__)

NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"
CISA_KEV_URL = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
EPSS_API_URL = "https://api.first.org/data/v1/epss"
REQUEST_TIMEOUT = 15
USER_AGENT = "CTI-Platform/1.0"


def enrich_cve(cve_id: str) -> dict:
    """Create or update a CVE from NVD, local KEV cache, and FIRST EPSS."""
    cve_id = normalize_cve_id(cve_id)
    if not cve_id:
        return {"status": "error", "message": "Empty CVE ID"}

    try:
        cve = db.session.get(CVE, cve_id)
        existed = cve is not None

        nvd_data = fetch_nvd_cve(cve_id)
        if not nvd_data:
            logger.info("No NVD record found for %s", cve_id)
            return {"status": "not_found", "cve_id": cve_id}

        if cve is None:
            cve = CVE(id=cve_id)
            db.session.add(cve)

        apply_nvd_data(cve, nvd_data)
        db.session.flush()

        sync_kev_catalog()
        kev_entry = get_kev_entry(cve_id)
        epss_entry = sync_epss_score(cve_id)

        db.session.commit()
        logger.info(
            "Enriched %s from NVD (kev=%s, epss=%s)",
            cve_id,
            bool(kev_entry),
            bool(epss_entry),
        )
        return {
            "status": "updated" if existed else "created",
            "cve_id": cve_id,
            "kev": bool(kev_entry),
            "epss": epss_entry.epss if epss_entry else None,
        }
    except requests.RequestException as exc:
        db.session.rollback()
        logger.warning("External enrichment request failed for %s: %s", cve_id, exc)
        return {"status": "error", "cve_id": cve_id, "message": str(exc)}
    except SQLAlchemyError as exc:
        db.session.rollback()
        logger.error("Database error while enriching %s: %s", cve_id, exc, exc_info=True)
        return {"status": "error", "cve_id": cve_id, "message": str(exc)}


def fetch_nvd_cve(cve_id: str) -> dict[str, Any] | None:
    response = requests.get(
        NVD_API_URL,
        params={"cveId": cve_id},
        timeout=REQUEST_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()
    vulnerabilities = response.json().get("vulnerabilities", [])
    if not vulnerabilities:
        return None
    return vulnerabilities[0].get("cve", {})


def apply_nvd_data(cve: CVE, vuln: dict[str, Any]) -> None:
    """Map the nested NVD 2.0 CVE structure onto the local CVE model."""
    cvss_metric = select_cvss_metric(vuln.get("metrics", {}))
    cvss_data = cvss_metric.get("cvssData", {}) if cvss_metric else {}
    vendors, products = extract_affected_products(vuln.get("configurations", []))

    cve.description = extract_description(vuln)
    cve.published_date = parse_datetime(vuln.get("published"))
    cve.modified_date = parse_datetime(vuln.get("lastModified"))
    cve.cvss = cvss_data.get("baseScore")
    cve.severity = cvss_data.get("baseSeverity") or cvss_metric.get("baseSeverity")
    cve.attack_vector = cvss_data.get("attackVector")
    cve.attack_complexity = cvss_data.get("attackComplexity")
    cve.privileges_required = cvss_data.get("privilegesRequired")
    cve.user_interaction = cvss_data.get("userInteraction")
    cve.scope = cvss_data.get("scope")
    cve.confidentiality_impact = cvss_data.get("confidentialityImpact")
    cve.integrity_impact = cvss_data.get("integrityImpact")
    cve.availability_impact = cvss_data.get("availabilityImpact")
    cve.cwe = extract_cwe(vuln.get("weaknesses", []))
    cve.vendor = ", ".join(vendors) if vendors else None
    cve.product = ", ".join(products) if products else None
    cve.references = json.dumps(extract_references(vuln.get("references", [])))


def select_cvss_metric(metrics: dict[str, Any]) -> dict[str, Any]:
    for key in ("cvssMetricV31", "cvssMetricV30", "cvssMetricV2"):
        values = metrics.get(key) or []
        if values:
            return values[0]
    return {}


def extract_description(vuln: dict[str, Any]) -> str | None:
    descriptions = vuln.get("descriptions", [])
    english = next((item for item in descriptions if item.get("lang") == "en"), None)
    selected = english or (descriptions[0] if descriptions else {})
    return selected.get("value")


def extract_cwe(weaknesses: list[dict[str, Any]]) -> str | None:
    for weakness in weaknesses:
        for description in weakness.get("description", []):
            value = description.get("value")
            if value and value.startswith("CWE-"):
                return value
    return None


def extract_affected_products(configurations: list[dict[str, Any]]) -> tuple[list[str], list[str]]:
    """Read CPE 2.3 criteria from NVD configurations and extract vendor/product."""
    vendors: set[str] = set()
    products: set[str] = set()

    def walk_node(node: dict[str, Any]) -> None:
        for match in node.get("cpeMatch", []):
            criteria = match.get("criteria")
            if not criteria:
                continue
            parts = criteria.split(":")
            if len(parts) >= 5:
                vendor = clean_cpe_value(parts[3])
                product = clean_cpe_value(parts[4])
                if vendor:
                    vendors.add(vendor)
                if product:
                    products.add(product)
        for child in node.get("children", []):
            walk_node(child)

    for config in configurations:
        for node in config.get("nodes", []):
            walk_node(node)

    return sorted(vendors), sorted(products)


def extract_references(references: dict[str, Any] | list[dict[str, Any]]) -> list[str]:
    items = references.get("referenceData", []) if isinstance(references, dict) else references
    urls = []
    for item in items or []:
        url = item.get("url")
        if url and url not in urls:
            urls.append(url)
    return urls


def sync_kev_catalog(force: bool = False) -> int:
    """Cache the CISA KEV catalog locally and reuse it for CVE lookups."""
    if not force and KEV.query.first():
        return 0

    response = requests.get(
        CISA_KEV_URL,
        timeout=REQUEST_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()

    synced = 0
    for entry in response.json().get("vulnerabilities", []):
        cve_id = normalize_cve_id(entry.get("cveID", ""))
        if not cve_id:
            continue

        cve = db.session.get(CVE, cve_id)
        if cve is None:
            cve = CVE(id=cve_id)
            db.session.add(cve)
            db.session.flush()

        kev = KEV.query.filter_by(cve_id=cve_id).first()
        if kev is None:
            kev = KEV(cve_id=cve_id)
            db.session.add(kev)

        kev.date_added = parse_datetime(entry.get("dateAdded"))
        kev.description = entry.get("shortDescription") or entry.get("vulnerabilityName")
        synced += 1

    logger.info("Synchronized %d CISA KEV entries into the local cache.", synced)
    return synced


def get_kev_entry(cve_id: str) -> KEV | None:
    return KEV.query.filter_by(cve_id=cve_id).first()


def sync_epss_score(cve_id: str) -> EPSS | None:
    response = requests.get(
        EPSS_API_URL,
        params={"cve": cve_id},
        timeout=REQUEST_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
    )
    response.raise_for_status()
    data = response.json().get("data", [])
    if not data:
        logger.info("No EPSS score found for %s", cve_id)
        return None

    score = data[0]
    epss = EPSS.query.filter_by(cve_id=cve_id).first()
    if epss is None:
        epss = EPSS(cve_id=cve_id, epss=0.0)
        db.session.add(epss)

    epss.epss = parse_float(score.get("epss")) or 0.0
    epss.percentile = parse_float(score.get("percentile"))
    return epss


def normalize_cve_id(value: str) -> str:
    return (value or "").strip().upper()


def clean_cpe_value(value: str) -> str:
    value = (value or "").replace("\\", "").replace("_", " ").strip()
    return "" if value in {"*", "-"} else value


def parse_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        try:
            return datetime.strptime(value, "%Y-%m-%d")
        except ValueError:
            logger.debug("Unable to parse datetime value: %s", value)
            return None


def parse_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None
