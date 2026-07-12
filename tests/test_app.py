import pytest

from app import create_app
from database.db import db
from database.models import Article


class TestConfig:
    TESTING = True
    SECRET_KEY = "test-secret"
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_TRACK_MODIFICATIONS = False


@pytest.fixture()
def client():
    app = create_app(TestConfig)
    app_context = app.app_context()
    app_context.push()
    db.create_all()

    with app.test_client() as test_client:
        yield test_client

    db.session.remove()
    db.drop_all()
    app_context.pop()


def test_health_endpoint_returns_ok(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.get_json()["status"] == "ok"


def test_dashboard_summary_endpoint_returns_live_metrics(client):
    db.session.add(
        Article(
            title="Live article",
            source="Example Feed",
            url="https://example.com/live",
            summary="Test summary",
            tags="security",
        )
    )
    db.session.commit()

    response = client.get("/api/dashboard/summary")

    assert response.status_code == 200
    payload = response.get_json()
    assert payload["status"] == "success"
    assert payload["article_count"] >= 1
    assert len(payload["sources"]) >= 1


def test_rss_articles_endpoint_returns_paginated_results(client):
    db.session.add(
        Article(
            title="Paginated article",
            source="Example Feed",
            url="https://example.com/paginated",
            summary="Test summary",
            tags="security",
        )
    )
    db.session.commit()

    response = client.get("/api/rss/articles?page=1&per_page=10")

    assert response.status_code == 200
    payload = response.get_json()
    assert payload["status"] == "success"
    assert payload["total"] >= 1
    assert len(payload["articles"]) >= 1


def test_dashboard_status_endpoint(client):
    response = client.get("/api/dashboard/status")
    assert response.status_code == 200
    payload = response.get_json()
    assert "last_updated" in payload


def test_dashboard_summary_improved(client):
    response = client.get("/api/dashboard/summary")
    assert response.status_code == 200
    payload = response.get_json()
    assert "last_updated" in payload
    assert "stats" in payload
    assert "articles" in payload
    assert "cves" in payload
    assert "article_count" in payload  # legacy

