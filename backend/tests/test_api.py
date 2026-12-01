from contextlib import closing
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import database
from main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    test_database = tmp_path / "test_styleverse.db"

    monkeypatch.setattr(
        database,
        "DATABASE_PATH",
        test_database,
    )

    with TestClient(app) as test_client:
        assert database.DATABASE_PATH == test_database
        assert test_database.exists()
        yield test_client


@pytest.fixture
def design_payload():
    return {
        "garment": "Dress",
        "color": "#800020",
        "fabric": "Silk",
        "description": "Elegant evening dress",
        "size": "M",
        "sleeve_length": "Long",
        "fit": "Slim",
        "pattern": "Floral",
    }


@pytest.fixture
def saved_design(client, design_payload):
    response = client.post(
        "/designs",
        json=design_payload,
    )

    assert response.status_code == 201, response.text

    with closing(database.get_connection()) as connection, connection:
        row = connection.execute(
            "SELECT * FROM designs ORDER BY id DESC LIMIT 1"
        ).fetchone()

        assert row is not None
        return dict(row)


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_create_design(client, saved_design, design_payload):
    for key, value in design_payload.items():
        assert saved_design[key] == value


def test_get_designs(client, saved_design):
    response = client.get("/designs")

    assert response.status_code == 200
    assert "Elegant evening dress" in response.text


def test_update_design(client, saved_design, design_payload):
    design_id = saved_design["id"]

    response = client.put(
        f"/designs/{design_id}",
        json={
            **design_payload,
            "color": "#0000FF",
            "size": "L",
        },
    )

    assert response.status_code == 200, response.text

    with closing(database.get_connection()) as connection, connection:
        row = connection.execute(
            "SELECT * FROM designs WHERE id = ?",
            (design_id,),
        ).fetchone()

        assert row["color"] == "#0000FF"
        assert row["size"] == "L"


def test_initial_version(client, saved_design):
    response = client.get(
        f"/designs/{saved_design['id']}/versions"
    )

    assert response.status_code == 200
    assert response.json()["total_versions"] == 1


def test_version_history(client, saved_design, design_payload):
    design_id = saved_design["id"]

    response = client.put(
        f"/designs/{design_id}",
        json={**design_payload, "color": "#0000FF"},
    )

    assert response.status_code == 200

    response = client.get(
        f"/designs/{design_id}/versions"
    )

    assert response.status_code == 200
    assert response.json()["total_versions"] == 2
    assert response.json()["versions"][0]["color"] == "#0000FF"


def test_specific_version(client, saved_design):
    response = client.get(
        f"/designs/{saved_design['id']}/versions/1"
    )

    assert response.status_code == 200
    assert response.json()["version"]["color"] == "#800020"


def test_restore_version(client, saved_design, design_payload):
    design_id = saved_design["id"]

    response = client.put(
        f"/designs/{design_id}",
        json={**design_payload, "color": "#0000FF"},
    )

    assert response.status_code == 200

    response = client.post(
        f"/designs/{design_id}/restore/1"
    )

    assert response.status_code == 200

    response = client.get(
        f"/designs/{design_id}/versions"
    )

    assert response.status_code == 200
    assert response.json()["total_versions"] == 3
    assert response.json()["versions"][0]["color"] == "#800020"


def test_delete_design(client, saved_design):
    design_id = saved_design["id"]

    response = client.delete(f"/designs/{design_id}")

    assert response.status_code == 200

    with closing(database.get_connection()) as connection, connection:
        design = connection.execute(
            "SELECT * FROM designs WHERE id = ?",
            (design_id,),
        ).fetchone()

        versions = connection.execute(
            "SELECT * FROM design_versions WHERE design_id = ?",
            (design_id,),
        ).fetchall()

        assert design is None
        assert len(versions) == 0


def test_invalid_garment(client, design_payload):
    response = client.post(
        "/designs",
        json={**design_payload, "garment": "Invalid"},
    )

    assert response.status_code == 422


def test_invalid_size(client, design_payload):
    response = client.post(
        "/designs",
        json={**design_payload, "size": "INVALID"},
    )

    assert response.status_code == 422


def test_missing_design(client):
    response = client.get("/designs/999999/versions")

    assert response.status_code == 404


def test_missing_version(client, saved_design):
    response = client.get(
        f"/designs/{saved_design['id']}/versions/999"
    )

    assert response.status_code == 404


def test_color_palette_api(client):
    response = client.post(
        "/ai/color-palettes",
        json={"description": "Elegant summer dress"},
    )

    assert response.status_code == 200
    assert response.json()["total_palettes"] == 3


def test_fabric_api(client):
    response = client.post(
        "/ai/fabric-recommendations",
        json={"description": "Elegant silk dress"},
    )

    assert response.status_code == 200
    assert response.json()["total_recommendations"] == 3


def test_occasion_api(client):
    response = client.post(
        "/ai/occasion-recommendations",
        json={"occasion": "wedding"},
    )

    assert response.status_code == 200
    assert response.json()["total_recommendations"] == 3


def test_complete_design_api(client):
    response = client.post(
        "/ai/complete-design",
        json={
            "description": (
                "Black leather oversized jacket "
                "with long sleeves and XL size"
            )
        },
    )

    assert response.status_code == 200
    assert response.json()["total_designs"] == 3

    for design in response.json()["designs"]:
        assert design["garment"] == "Jacket"
        assert design["fabric"] == "Leather"
        assert design["size"] == "XL"
        assert design["fit"] == "Oversized"
        assert design["sleeve_length"] == "Long"


@pytest.mark.parametrize(
    "endpoint",
    [
        "/ai/color-palettes",
        "/ai/fabric-recommendations",
        "/ai/complete-design",
    ],
)
def test_empty_prompt(client, endpoint):
    response = client.post(
        endpoint,
        json={"description": "   "},
    )

    assert response.status_code == 422


def test_invalid_occasion(client):
    response = client.post(
        "/ai/occasion-recommendations",
        json={"occasion": "invalid"},
    )

    assert response.status_code == 422


def test_add_to_favorites(client, saved_design):
    design_id = saved_design["id"]

    response = client.patch(
        f"/designs/{design_id}/favorite",
        json={"is_favorite": True},
    )

    assert response.status_code == 200
    assert response.json()["design"]["is_favorite"] == 1


def test_remove_from_favorites(client, saved_design):
    design_id = saved_design["id"]

    response = client.patch(
        f"/designs/{design_id}/favorite",
        json={"is_favorite": True},
    )

    assert response.status_code == 200

    response = client.patch(
        f"/designs/{design_id}/favorite",
        json={"is_favorite": False},
    )

    assert response.status_code == 200
    assert response.json()["design"]["is_favorite"] == 0


def test_favorite_missing_design(client):
    response = client.patch(
        "/designs/999999/favorite",
        json={"is_favorite": True},
    )

    assert response.status_code == 404


def test_invalid_favorite_payload(client, saved_design):
    response = client.patch(
        f"/designs/{saved_design['id']}/favorite",
        json={"is_favorite": "invalid"},
    )

    assert response.status_code == 422


def test_basic_ai_suggestion_api(client):
    response = client.post(
        "/ai/suggest-design",
        json={
            "description": "Elegant red silk evening dress"
        },
    )

    assert response.status_code == 200

    design = response.json()["design"]

    assert design["garment"] == "Dress"
    assert design["fabric"] == "Silk"
    assert design["color"] == "#B22222"
    assert design["description"]


def test_basic_ai_short_description(client):
    response = client.post(
        "/ai/suggest-design",
        json={"description": "Dress"},
    )

    assert response.status_code == 422


def test_basic_ai_long_description(client):
    response = client.post(
        "/ai/suggest-design",
        json={"description": "a" * 1001},
    )

    assert response.status_code == 422


def test_delete_missing_design(client):
    response = client.delete("/designs/999999")

    assert response.status_code == 404


def test_update_missing_design(client, design_payload):
    response = client.put(
        "/designs/999999",
        json=design_payload,
    )

    assert response.status_code == 404


def test_restore_missing_version(client, saved_design):
    response = client.post(
        f"/designs/{saved_design['id']}/restore/999"
    )

    assert response.status_code == 404
