"""Validation for CVE identifiers."""
import re
from typing import Tuple

# Validate exact format: CVE-YYYY-N where year is 4 digits and N is 4-7 digits
_VALID_CVE_RE = re.compile(r"^CVE-(\d{4})-(\d{4,7})$")


def validate_cve(cve_str: str) -> Tuple[bool, str]:
    """Validate normalized CVE string.

    Returns (is_valid, reason)
    """
    if not cve_str:
        return False, "empty"
    m = _VALID_CVE_RE.match(cve_str)
    if not m:
        return False, "format"
    year = int(m.group(1))
    if year < 1999 or year > 2100:
        return False, "year"
    return True, "ok"
