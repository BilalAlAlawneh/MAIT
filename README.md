# MAIT: local backend milestone

The existing React/TypeScript frontend now calls a Python FastAPI API. SQLite is the local development database; this milestone does not require a managed database or AI credentials.

## Run locally

From this folder, run the API in one terminal (Python 3.10+):

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:create_app --factory --host 127.0.0.1 --port 8000
```

In another terminal, using the Node/pnpm versions in `.mise.toml` (or Node 24 with pnpm):

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1
```

Open `http://127.0.0.1:8443` and create a test account. Complete or end a sample interview, reopen it from History, then sign out and back in to confirm it is still there. Do not use a real password you reuse elsewhere. The Vite proxy sends `/api/*` to port `8000`. The default database is `backend/data/mait.sqlite3`; set `MAIT_DB_PATH` to use another path. API documentation is at `http://127.0.0.1:8000/docs`.

## Verify

```sh
python -m unittest backend.test_api
pnpm build
```

The backend test covers sign-up, sign-in/out, wrong passwords, profile edits, duplicate submission, interview persistence across app restart, and account isolation. The API requires the `X-MAIT-Client: web` header on write requests; the frontend adapter sends it automatically.

## Scope

This is a local milestone, not a production deployment. It saves the transcript when you finish or end the interview; in-progress drafts remain in the browser. Real AI questions/scoring, email recovery and verification, admin APIs, login rate limiting, production HTTPS configuration, and migration to PostgreSQL are not implemented. Report submission saves reports but there is no connected admin UI. The existing mock service remains in the project for sample questions and options. Do not expose this build publicly as-is.
