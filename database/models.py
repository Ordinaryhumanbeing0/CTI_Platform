from datetime import datetime
from .db import db

# Association table for many-to-many relationship between articles and CVEs
article_cves = db.Table(
    'article_cves',
    db.Column('article_id', db.Integer, db.ForeignKey('articles.id'), primary_key=True),
    db.Column('cve_id', db.String(50), db.ForeignKey('cves.id'), primary_key=True)
)

class CVE(db.Model):
    """Placeholder model for Vulnerabilities (CVEs)."""
    __tablename__ = 'cves'
    
    id = db.Column(db.String(50), primary_key=True)  # e.g., 'CVE-2024-3094'
    cvss = db.Column(db.Float, nullable=True)
    severity = db.Column(db.String(20), nullable=True)
    published_date = db.Column(db.DateTime, nullable=True)
    modified_date = db.Column(db.DateTime, nullable=True)
    vendor = db.Column(db.String(100), nullable=True)
    product = db.Column(db.String(100), nullable=True)
    description = db.Column(db.Text, nullable=True)
    attack_vector = db.Column(db.String(20), nullable=True)
    attack_complexity = db.Column(db.String(20), nullable=True)
    privileges_required = db.Column(db.String(20), nullable=True)
    user_interaction = db.Column(db.String(20), nullable=True)
    scope = db.Column(db.String(20), nullable=True)
    confidentiality_impact = db.Column(db.String(20), nullable=True)
    integrity_impact = db.Column(db.String(20), nullable=True)
    availability_impact = db.Column(db.String(20), nullable=True)
    cwe = db.Column(db.String(50), nullable=True)
    references = db.Column(db.Text, nullable=True)
    
    # Processing Status
    cve_processed = db.Column(db.Boolean, default=False, nullable=False)
    last_processed_at = db.Column(db.DateTime, nullable=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    kev_entries = db.relationship('KEV', backref='cve', cascade='all, delete-orphan', lazy=True)
    epss_entries = db.relationship('EPSS', backref='cve', cascade='all, delete-orphan', lazy=True)

    def __repr__(self):
        return f"<CVE {self.id} (CVSS: {self.cvss})>"


class Article(db.Model):
    """Model for Threat News Articles ingested from RSS feeds."""
    __tablename__ = 'articles'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.String(255), nullable=False)
    source = db.Column(db.String(100), nullable=True)       # Feed name
    author = db.Column(db.String(150), nullable=True)       # Article author
    url = db.Column(db.String(512), nullable=True, unique=True)  # Primary dedup key
    guid = db.Column(db.String(512), nullable=True, index=True)  # Fallback dedup key
    summary = db.Column(db.Text, nullable=True)
    tags = db.Column(db.String(500), nullable=True)         # Comma-separated categories
    published_date = db.Column(db.DateTime, nullable=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    cves = db.relationship(
        'CVE', secondary=article_cves, backref=db.backref('articles', lazy='dynamic'), lazy='dynamic'
    )

    def __repr__(self):
        return f"<Article {self.id}: {self.title[:30]}...>"


class Vendor(db.Model):
    """Placeholder model for target Vendors."""
    __tablename__ = 'vendors'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<Vendor {self.name}>"


class KEV(db.Model):
    """Placeholder model for CISA Known Exploited Vulnerabilities (KEV)."""
    __tablename__ = 'kevs'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    cve_id = db.Column(db.String(50), db.ForeignKey('cves.id'), nullable=False)
    date_added = db.Column(db.DateTime, nullable=True)
    description = db.Column(db.Text, nullable=True)

    # CVSS Metrics
    attack_vector = db.Column(db.String(20), nullable=True)
    attack_complexity = db.Column(db.String(20), nullable=True)
    privileges_required = db.Column(db.String(20), nullable=True)
    user_interaction = db.Column(db.String(20), nullable=True)

    scope = db.Column(db.String(20), nullable=True)

    confidentiality_impact = db.Column(db.String(20), nullable=True)
    integrity_impact = db.Column(db.String(20), nullable=True)
    availability_impact = db.Column(db.String(20), nullable=True)

    # Weakness
    cwe = db.Column(db.String(50), nullable=True)

    # References
    references = db.Column(db.Text, nullable=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<KEV for {self.cve_id}>"


class EPSS(db.Model):
    """Placeholder model for Exploit Prediction Scoring System (EPSS) scores."""
    __tablename__ = 'epss_scores'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    cve_id = db.Column(db.String(50), db.ForeignKey('cves.id'), nullable=False)
    epss = db.Column(db.Float, nullable=False)  # Probability score (0.0 to 1.0)
    percentile = db.Column(db.Float, nullable=True)  # EPSS percentile
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f"<EPSS for {self.cve_id}: {self.epss}>"
