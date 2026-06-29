"""Normalization utilities for CVE identifiers."""


def normalize_cve(cve_str: str) -> str:
    """Normalize CVE string to canonical upper-case `CVE-YYYY-NNNN` format.

    Trims whitespace and removes surrounding punctuation.
    """
    if not cve_str:
        return ""
    s = cve_str.strip()
    # Remove surrounding punctuation
    s = s.strip(".,;:'\"()[]{}")
    s = s.replace(" ", "")
    s = s.upper()
    # Ensure single hyphens: CVE-YYYY-NNNN
    parts = s.split("-")
    if len(parts) >= 3 and parts[0] == "CVE":
        year = parts[1]
        num = "".join(parts[2:])
        return f"CVE-{year}-{num}"
    return s
