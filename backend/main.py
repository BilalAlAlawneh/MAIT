import hashlib
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, Field, StringConstraints


COOKIE = "mait_session"
SESSION_TTL = 7 * 86400
Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Preference = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)]
Email = Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
AnswerText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]


class Login(BaseModel):
    email: Email
    password: Password


class Signup(Login):
    name: Short


class Profile(BaseModel):
    name: Short
    email: Email
    targetRole: Preference = ""
    experience: Preference = ""


class Setup(BaseModel):
    role: Short
    type: Short
    level: Short
    difficulty: Short
    length: Literal["15 minutes", "30 minutes", "45 minutes"]


class Answer(BaseModel):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
    answer: AnswerText


class Completion(BaseModel):
    requestId: UUID
    answers: list[Answer] = Field(max_length=9)
    setup: Setup
    status: Literal["completed", "early"]


class Report(BaseModel):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


def password_key(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=32768, r=8, p=3, maxmem=64 * 1024 * 1024)


def token_key(token):
    return hashlib.sha256(token.encode()).hexdigest()


def public_user(row):
    return {
        "id": row["id"], "name": row["name"], "email": row["email"],
        "initials": "".join(part[0].upper() for part in row["name"].split()[:2]),
        "targetRole": row["target_role"], "experience": row["experience"], "role": "user",
    }


def create_app(db_path=None):
    database = Path(db_path or os.getenv("MAIT_DB_PATH", "backend/data/mait.sqlite3"))
    database.parent.mkdir(parents=True, exist_ok=True)
    secure_cookie = os.getenv("MAIT_SECURE_COOKIE") == "1"
    app = FastAPI(title="MAIT API", version="0.1.0")

    @contextmanager
    def connect():
        con = sqlite3.connect(database, timeout=5)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA foreign_keys = ON")
        try:
            with con:
                yield con
        finally:
            con.close()

    with connect() as db:
        db.executescript(Path(__file__).with_name("schema.sql").read_text())

    @app.middleware("http")
    async def api_headers(request, call_next):
        if request.url.path.startswith("/api/"):
            if request.method not in {"GET", "HEAD", "OPTIONS"} and request.headers.get("X-MAIT-Client") != "web":
                return Response(status_code=403)
            response = await call_next(request)
            response.headers["Cache-Control"] = "no-store"
            return response
        return await call_next(request)

    def issue_session(db, request, response, user_id):
        old = request.cookies.get(COOKIE)
        if old:
            db.execute("DELETE FROM login_sessions WHERE token_hash=?", (token_key(old),))
        now = int(time.time())
        db.execute("DELETE FROM login_sessions WHERE expires_at<=?", (now,))
        token = secrets.token_urlsafe(32)
        db.execute("INSERT INTO login_sessions VALUES (?, ?, ?)", (token_key(token), user_id, now + SESSION_TTL))
        response.set_cookie(COOKIE, token, httponly=True, samesite="lax", secure=secure_cookie, max_age=SESSION_TTL)

    def require_user(request: Request):
        token = request.cookies.get(COOKIE)
        if token:
            with connect() as db:
                row = db.execute(
                    "SELECT u.* FROM users u JOIN login_sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?",
                    (token_key(token), int(time.time())),
                ).fetchone()
            if row:
                return row
        raise HTTPException(401, "Sign in to continue.")

    @app.get("/api/health")
    def health():
        return {"ok": True}

    @app.post("/api/auth/signup", status_code=201)
    def signup(body: Signup, request: Request, response: Response):
        uid = str(uuid4())
        salt = secrets.token_bytes(16)
        key = password_key(body.password, salt)
        with connect() as db:
            try:
                db.execute(
                    "INSERT INTO users(id,name,email,password_salt,password_key) VALUES (?,?,?,?,?)",
                    (uid, body.name, body.email.lower(), salt, key),
                )
            except sqlite3.IntegrityError as exc:
                raise HTTPException(409, "An account already exists for that email.") from exc
            issue_session(db, request, response, uid)
            return public_user(db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone())

    @app.post("/api/auth/login")
    def login(body: Login, request: Request, response: Response):
        with connect() as db:
            row = db.execute("SELECT * FROM users WHERE email=?", (body.email.lower(),)).fetchone()
            candidate = password_key(body.password, row["password_salt"] if row else bytes(16))
            if not secrets.compare_digest(candidate, row["password_key"] if row else bytes(len(candidate))) or not row:
                raise HTTPException(401, "Incorrect email or password.")
            issue_session(db, request, response, row["id"])
            return public_user(row)

    @app.get("/api/auth/me")
    def me(user=Depends(require_user)):
        return public_user(user)

    @app.post("/api/auth/logout", status_code=204)
    def logout(request: Request):
        token = request.cookies.get(COOKIE)
        if token:
            with connect() as db:
                db.execute("DELETE FROM login_sessions WHERE token_hash=?", (token_key(token),))
        response = Response(status_code=204)
        response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=secure_cookie)
        return response

    @app.patch("/api/profile")
    def update_profile(body: Profile, user=Depends(require_user)):
        # Email is a login identifier; don't change it until verified email changes exist.
        if body.email.lower() != user["email"]:
            raise HTTPException(400, "Email changes are not available yet.")
        with connect() as db:
            db.execute("UPDATE users SET name=?,target_role=?,experience=? WHERE id=?",
                       (body.name, body.targetRole, body.experience, user["id"]))
            return public_user(db.execute("SELECT * FROM users WHERE id=?", (user["id"],)).fetchone())

    @app.delete("/api/profile", status_code=204)
    def delete_profile(user=Depends(require_user)):
        with connect() as db:
            db.execute("DELETE FROM users WHERE id=?", (user["id"],))
        response = Response(status_code=204)
        response.delete_cookie(COOKIE, httponly=True, samesite="lax", secure=secure_cookie)
        return response

    def owned_interview(db, user_id, interview_id):
        row = db.execute("SELECT payload FROM interviews WHERE owner_id=? AND id=?", (user_id, interview_id)).fetchone()
        if row is None:
            raise HTTPException(404, "Session not found.")
        return json.loads(row["payload"])

    @app.get("/api/interviews")
    def list_interviews(user=Depends(require_user)):
        with connect() as db:
            rows = db.execute("SELECT payload FROM interviews WHERE owner_id=? ORDER BY created_at DESC", (user["id"],))
            return [json.loads(row["payload"]) for row in rows]

    @app.post("/api/interviews", status_code=201)
    def save_interview(body: Completion, user=Depends(require_user)):
        expected = {"15 minutes": 3, "30 minutes": 6, "45 minutes": 9}[body.setup.length]
        if len(body.answers) > expected or (body.status == "completed" and len(body.answers) != expected):
            raise HTTPException(422, "Answer count does not match the interview length.")
        uid = user["id"]
        item = {
            **body.setup.model_dump(), "id": str(uuid4()), "userId": uid,
            "createdAt": datetime.now(timezone.utc).isoformat(), "status": body.status,
            "answers": [{**answer.model_dump(), "score": 0} for answer in body.answers],
            "duration": int(body.setup.length.split()[0]), "score": 0, "change": 0,
            "evaluationPending": True,
        }
        with connect() as db:
            db.execute(
                "INSERT INTO interviews VALUES (?,?,?,?,?) ON CONFLICT(owner_id,request_id) DO NOTHING",
                (item["id"], uid, str(body.requestId), item["createdAt"], json.dumps(item)),
            )
            row = db.execute("SELECT payload FROM interviews WHERE owner_id=? AND request_id=?", (uid, str(body.requestId))).fetchone()
            return json.loads(row["payload"])

    @app.get("/api/interviews/{interview_id}")
    def get_interview(interview_id: UUID, user=Depends(require_user)):
        with connect() as db:
            return owned_interview(db, user["id"], str(interview_id))

    @app.delete("/api/interviews/{interview_id}")
    def delete_interview(interview_id: UUID, user=Depends(require_user)):
        with connect() as db:
            cursor = db.execute("DELETE FROM interviews WHERE owner_id=? AND id=?", (user["id"], str(interview_id)))
            if cursor.rowcount == 0:
                raise HTTPException(404, "Session not found.")
        return {"deletedId": str(interview_id)}

    @app.post("/api/interviews/{interview_id}/reports", status_code=201)
    def report_interview(interview_id: UUID, body: Report, user=Depends(require_user)):
        rid = str(uuid4())
        with connect() as db:
            item = owned_interview(db, user["id"], str(interview_id))
            db.execute("INSERT INTO reports VALUES (?,?,?)", (rid, str(interview_id), body.message))
        return {"id": rid, "user": user["name"], "session": item["role"], "issue": body.message, "status": "Open"}

    return app
