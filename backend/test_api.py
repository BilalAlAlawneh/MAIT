import tempfile
import unittest
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app


class TestBackend(unittest.TestCase):
    def test_two_accounts_and_database_restart(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "mait-test.db"
            app = create_app(path)
            headers = {"X-MAIT-Client": "web"}
            first = TestClient(app, headers=headers)
            second = TestClient(app, headers=headers)
            credentials = {"name": "Test One", "email": "one@example.test", "password": "fixture-password-123"}
            self.assertEqual(first.get("/api/interviews").status_code, 401)
            self.assertEqual(TestClient(app).post("/api/auth/signup", json=credentials).status_code, 403)
            account = first.post("/api/auth/signup", json=credentials)
            self.assertEqual(account.status_code, 201)
            self.assertIn("HttpOnly", account.headers["set-cookie"])
            first_id = account.json()["id"]
            self.assertEqual(first.get("/api/interviews").json(), [])
            self.assertEqual(first.post("/api/auth/signup", json=credentials).status_code, 409)

            payload = {
                "requestId": str(uuid4()), "status": "completed",
                "setup": {"role": "Developer", "level": "Entry-level", "type": "General", "difficulty": "Standard", "length": "15 minutes"},
                "answers": [{"question": f"Question {i}", "answer": f"Answer {i}"} for i in range(3)],
            }
            self.assertEqual(first.post("/api/interviews", json={**payload, "answers": []}).status_code, 422)
            saved = first.post("/api/interviews", json=payload)
            self.assertEqual(saved.status_code, 201)
            item = saved.json()
            url = f"/api/interviews/{item['id']}"
            self.assertEqual(first.post("/api/interviews", json=payload).json()["id"], item["id"])
            self.assertEqual(len(first.get("/api/interviews").json()), 1)
            self.assertTrue(first.get(url).json()["evaluationPending"])
            self.assertEqual(first.post(f"{url}/reports", json={"message": "Sample issue"}).status_code, 201)

            self.assertEqual(second.post("/api/auth/signup", json={**credentials, "email": "two@example.test"}).status_code, 201)
            self.assertEqual(second.get("/api/interviews").json(), [])
            self.assertEqual(second.get(url).status_code, 404)
            self.assertEqual(second.delete(url).status_code, 404)
            self.assertEqual(second.post(f"{url}/reports", json={"message": "Sample issue"}).status_code, 404)

            self.assertEqual(first.post("/api/auth/logout").status_code, 204)
            self.assertEqual(first.get("/api/auth/me").status_code, 401)
            restarted = TestClient(create_app(path), headers=headers)
            self.assertEqual(restarted.post("/api/auth/login", json={**credentials, "password": "incorrect-123"}).status_code, 401)
            self.assertEqual(restarted.post("/api/auth/login", json=credentials).json()["id"], first_id)
            self.assertEqual(restarted.get(url).json()["answers"][0]["answer"], "Answer 0")
            self.assertEqual(restarted.patch("/api/profile", json={"name": "Updated", "email": credentials["email"], "targetRole": "Developer"}).json()["name"], "Updated")
            self.assertEqual(restarted.delete(url).status_code, 200)
            self.assertEqual(restarted.get(url).status_code, 404)
            self.assertEqual(restarted.delete("/api/profile").status_code, 204)
            self.assertEqual(restarted.get("/api/auth/me").status_code, 401)


if __name__ == "__main__":
    unittest.main()
