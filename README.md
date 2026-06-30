# Aegis Cyber Threat Intelligence (CTI) Platform

A production-ready Flask backend for a SOC-grade Cyber Threat Intelligence platform.  
This document covers **Phase 1** (Flask foundation + database) and **Phase 2** (RSS ingestion engine).

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Directory Structure](#directory-structure)
3. [Installation & Setup](#installation--setup)
4. [Running the Server](#running-the-server)
5. [API Endpoints](#api-endpoints)
6. [Phase 2 – RSS Ingestion Engine](#phase-2--rss-ingestion-engine)
7. [Database Models](#database-models)

---

## Project Overview

Aegis CTI ingests cybersecurity threat intelligence from multiple RSS feeds, removes duplicates,
and stores articles in a MySQL database. Future phases will add CVE enrichment (NVD, CISA KEV,
EPSS) and a fully interactive SOC dashboard.

---

## Directory Structure

```text
cti-platform/
│
├── app.py                  # Application factory + dev server entry point
├── config.py               # Environment-driven configuration
├── requirements.txt        # All Python dependencies
├── .env                    # Your local credentials (never commit)
├── .env.example            # Credentials template
│
├── database/               # Database layer
│   ├── db.py               # SQLAlchemy + Migrate instances
│   └── models.py           # ORM models (CVE, Article, Vendor, KEV, EPSS)
│
├── routes/                 # Flask Blueprints
│   ├── main.py             # / and /health
│   └── rss.py              # /api/rss/update and /api/rss/articles
│
├── modules/                # Business logic (no Flask dependencies)
│   ├── utils/
│   │   └── logger.py       # Centralised logging factory
│   └── rss/
│       ├── feeds.json      # RSS feed configuration (edit to add feeds)
│       ├── fetcher.py      # Downloads raw feed data with retry/timeout
│       ├── parser.py       # Normalises feedparser entries into dicts
│       ├── deduplicator.py # URL/GUID duplicate detection against DB
│       ├── storage.py      # Batch-inserts articles in one transaction
│       ├── pipeline.py     # Orchestrates fetch->parse->dedup->store
│       └── scheduler.py    # Optional APScheduler wrapper (disabled by default)
│
├── migrations/             # Alembic migration scripts (auto-generated)
├── logs/                   # Runtime log files (auto-created on first run)
├── templates/              # Jinja2 HTML templates
└── static/                 # CSS, JS, and image assets
```

---

## Installation & Setup

### 1. Prerequisites

- Python 3.10+
- MySQL Server 8.0+

### 2. Create a Virtual Environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1      # Windows PowerShell
# source venv/bin/activate       # macOS / Linux
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```ini
FLASK_APP=app.py
FLASK_ENV=development
SECRET_KEY=your-very-secret-key

DB_HOST=localhost
DB_PORT=3306
DB_NAME=cti_platform
DB_USER=root
DB_PASSWORD=your_password
```

### 5. Create the MySQL Database

```sql
CREATE DATABASE cti_platform;
```

### 6. Run Database Migrations

```bash
.\venv\Scripts\flask db init        # First time only — creates migrations/ folder
.\venv\Scripts\flask db migrate -m "Initial schema"
.\venv\Scripts\flask db upgrade     # Applies migrations to MySQL
```

---

## Running the Server

```powershell
.\venv\Scripts\flask run --host=127.0.0.1 --port=5000
```

> **Always use the venv Flask binary** to ensure the correct packages are loaded.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Renders the CTI dashboard frontend |
| `GET` | `/health` | Database connectivity health check |
| `GET/POST` | `/api/rss/update` | Trigger the full RSS ingestion pipeline |
| `GET` | `/api/rss/articles` | Retrieve stored articles (paginated) |

### `GET /health`

```json
{ "status": "ok", "database": "connected" }
```

### `GET /api/rss/update`

Runs the full ingestion pipeline and returns a summary:

```json
{
  "status": "success",
  "feeds_processed": 10,
  "articles_found": 185,
  "articles_added": 42,
  "duplicates_skipped": 143,
  "errors": 0
}
```

### `GET /api/rss/articles`

Query parameters:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | int | 1 | Page number (1-based) |
| `per_page` | int | 20 | Items per page (max 100) |
| `source` | string | — | Filter by source name (partial, case-insensitive) |

Example: `GET /api/rss/articles?page=1&per_page=5&source=BleepingComputer`

---

## Phase 2 – RSS Ingestion Engine

### Data Flow

```
feeds.json
    |
    v
fetcher.py       <- Downloads each feed; retries on failure; skips bad feeds
    |
    v
parser.py        <- Extracts: title, url, guid, summary, author,
    |               published_date, tags from every entry
    v
deduplicator.py  <- Queries DB; skips article if URL or GUID already exists
    |
    v
storage.py       <- Batch-inserts new articles in a single transaction
    |
    v
MySQL (articles) <- Indexed by url (unique) and guid
```

### How to Add a New RSS Feed

Open [`modules/rss/feeds.json`](modules/rss/feeds.json) and append an entry:

```json
{
  "name": "My New Feed",
  "url": "https://example.com/rss.xml",
  "enabled": true
}
```

- Set `"enabled": false` to temporarily pause a feed without deleting it.
- No code changes or restarts needed — the pipeline reads this file on every run.

### Triggering RSS Updates

**Browser / curl:**

```bash
curl http://127.0.0.1:5000/api/rss/update
```

**Python:**

```python
import requests
r = requests.get("http://127.0.0.1:5000/api/rss/update")
print(r.json())
```

### Enabling the Automatic Scheduler

The scheduler is implemented in `modules/rss/scheduler.py` but **disabled by default**.

To enable automatic updates every N hours:

1. Install APScheduler:
   ```bash
   pip install apscheduler
   ```

2. Add to `create_app()` in `app.py`:
   ```python
   from modules.rss.scheduler import start_scheduler
   from modules.rss.pipeline import run_pipeline

   def scheduled_job():
       with app.app_context():
           run_pipeline()

   start_scheduler(scheduled_job, interval_hours=6)
   ```

---

## Database Models

| Table | Key Fields |
|-------|-----------|
| `articles` | `id`, `title`, `source`, `author`, `url` (unique), `guid` (indexed), `summary`, `tags`, `published_date` |
| `cves` | `id` (CVE-YYYY-NNNN), `cvss`, `severity`, `vendor`, `product`, `description` |
| `kevs` | `id`, `cve_id` (FK → cves), `date_added`, `description` |
| `epss_scores` | `id`, `cve_id` (FK → cves), `epss`, `percentile` |
| `vendors` | `id`, `name` (unique) |

Migration history is tracked automatically by Alembic in the `alembic_version` table.

---

## System Architecture

The CTI Platform processes threat intelligence using the following pipeline:

```text
RSS Feeds
     │
     ▼
RSS Parser
     │
     ▼
CVE Extraction
     │
     ▼
CVE Enrichment
     │
     ▼
MySQL Database
     │
     ▼
Flask REST API
     │
     ▼
Frontend Dashboard
```

### Workflow

1. Collect threat intelligence from RSS feeds.
2. Parse articles and extract CVE identifiers.
3. Enrich CVEs using external intelligence sources (NVD, KEV, EPSS).
4. Store enriched data in MySQL.
5. Expose the data through Flask REST APIs.
6. Display live vulnerability intelligence in the frontend dashboard.

---
