"""CVE extractor: uses compiled regex to find CVE identifiers in text."""
import re
from typing import Set, List

# Comprehensive regex: match CVE-YYYY-NNNN... with 4+ digits in the id part
CVE_REGEX = re.compile(r"\bCVE\s*-?\s*(\d{4})\s*-?\s*(\d{4,7})\b", re.IGNORECASE)


def extract_cves_from_text(text: str) -> List[str]:
    """Extract raw CVE-like strings from text using compiled regex.

    Returns a list of raw matches (may need normalization/validation).
    """
    if not text:
        return []
    matches = CVE_REGEX.findall(text)
    results = [f"CVE-{year}-{num}" for year, num in matches]
    return results
