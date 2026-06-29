import requests
from sqlalchemy.exc import IntegrityError

from database.db import db
from database.models import CVE, EPSS, KEV
from modules.utils.logger import get_logger

logger = get_logger(__name__)


def enrich_cve(cve_id: str) -> dict:
    """Fetch a minimal CVE profile from NVD and supplement it with CISA KEV indicators."""
    cve_id = cve_id.strip().upper()
    if not cve_id:
        return {"status": "error", "message": "Empty CVE ID"}

    existing = CVE.query.get(cve_id)
    if existing:
        return {"status": "already_exists", "cve_id": cve_id}

    try:
        nvd_url = f"https://services.nvd.nist.gov/rest/json/cves/2.0?cveId={cve_id}"
        response = requests.get(nvd_url, timeout=10, headers={"User-Agent": "CTI-Platform/1.0"})
        response.raise_for_status()
        payload = response.json()
        if payload.get("vulnerabilities"):
            vuln = payload["vulnerabilities"][0]["cve"]
            description = vuln.get("descriptions", [{}])[0].get("value")
            metrics = vuln.get("metrics", {})
            cvss = None
            severity = None
            if metrics.get("cvssMetricV31"):
                cvss = metrics["cvssMetricV31"][0].get("cvssData", {}).get("baseScore")
                severity = metrics["cvssMetricV31"][0].get("cvssData", {}).get("baseSeverity")
            published = vuln.get("published")
            modified = vuln.get("lastModified")
            vendor = None
            product = None
            if vuln.get("productInfo"):
                vendor = vuln["productInfo"].get("vendor")
                product = vuln["productInfo"].get("product")
            cve_obj = CVE(
                id=cve_id,
                cvss=cvss,
                severity=severity,
                published_date=published,
                modified_date=modified,
                vendor=vendor,
                product=product,
                description=description,
            )
            db.session.add(cve_obj)
            db.session.flush()

            kev_response = requests.get("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", timeout=10)
            if kev_response.ok:
                kev_payload = kev_response.json()
                for entry in kev_payload.get("vulnerabilities", []):
                    if entry.get("cveID") == cve_id:
                        db.session.add(
                            KEV(
                                cve_id=cve_id,
                                date_added=entry.get("dateAdded"),
                                description=entry.get("shortDescription"),
                            )
                        )
                        break

            db.session.commit()
            return {"status": "created", "cve_id": cve_id}

        return {"status": "not_found", "cve_id": cve_id}
    except requests.RequestException as exc:
        logger.warning("NVD request failed for %s: %s", cve_id, exc)
        return {"status": "error", "message": str(exc)}
    except IntegrityError as exc:
        db.session.rollback()
        logger.warning("Integrity error while enriching %s: %s", cve_id, exc)
        return {"status": "error", "message": str(exc)}
