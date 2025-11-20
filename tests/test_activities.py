from uuid import uuid4
from fastapi.testclient import TestClient
from src.app import app

client = TestClient(app)


def test_signup_and_unregister_flow():
    # Use a unique test email so it doesn't collide with existing participants
    test_email = f"test-{uuid4().hex}@mergington.edu"
    activity_name = "Chess Club"

    # Ensure the activity exists
    r = client.get("/activities")
    assert r.status_code == 200
    activities = r.json()
    assert activity_name in activities

    # Sign up the test user
    signup = client.post(f"/activities/{activity_name}/signup?email={test_email}")
    assert signup.status_code == 200
    assert "Signed up" in signup.json().get("message", "")

    # Verify the user appears in participants list
    r2 = client.get("/activities")
    assert r2.status_code == 200
    activities2 = r2.json()
    assert test_email in activities2[activity_name]["participants"]

    # Unregister the test user
    delete = client.delete(f"/activities/{activity_name}/participants?email={test_email}")
    assert delete.status_code == 200
    assert "Unregistered" in delete.json().get("message", "")

    # Verify the user was removed
    r3 = client.get("/activities")
    assert r3.status_code == 200
    activities3 = r3.json()
    assert test_email not in activities3[activity_name]["participants"]
