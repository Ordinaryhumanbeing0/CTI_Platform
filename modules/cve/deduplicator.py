"""Deduplication utilities for CVE extraction."""
from typing import List, Set, Tuple
from database.models import CVE
from database.db import db


def filter_new_cves(cve_list: List[str]) -> Tuple[List[str], int]:
    """Return (new_cves, duplicates_skipped) by checking against DB.

    Uses a single query to find existing CVE IDs.
    """
    if not cve_list:
        return [], 0
    unique = list(dict.fromkeys(cve_list))  # preserve order, remove dupes
    existing = set(
        r[0] for r in db.session.query(CVE.id).filter(CVE.id.in_(unique)).all()
    )
    new = [c for c in unique if c not in existing]
    duplicates = len(unique) - len(new)
    return new, duplicates
