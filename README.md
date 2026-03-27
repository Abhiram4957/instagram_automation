# InstaFlow AI

InstaFlow AI is a full-stack Instagram content automation and collaboration MVP for project managers.

It includes:

- `frontend/`: React + Tailwind PM workspace
- `backend/`: Express + MongoDB API, Socket.io messaging, cron scheduler, and FastAPI agent proxy
- `instagram_automation/`: legacy Python CLI automation that was already in this folder and has been preserved

## MVP Features

- Clerk-ready authentication with roles and a demo PM fallback for local development
- AI chat workflow for:
  - `generate-script`
  - `analyze-trends`
  - `schedule-optimize`
  - `suggest-improvements`
- Content item storage with status tracking and version history
- Calendar view for scheduled posts
- Realtime PM ↔ Editor messaging with Socket.io
- Logs checklist for `script_generated`, `approved`, `edited`, `scheduled`, and `posted`
- Instagram Graph API posting flow with retries and cron-based scheduling
- Multi-project support for one PM managing multiple Instagram accounts

## Folder Structure

```text
backend/
frontend/
agent/
instagram_automation/
data/
logs/
runs/
```

## Local Setup

1. Install workspace dependencies:

```bash
npm install
```

2. Copy the env templates:

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```


4. Configure required services:

- MongoDB in `backend/.env`
- Clerk keys in `backend/.env` and `frontend/.env`
- FastAPI agent base URL in `backend/.env`
- Instagram Graph API credentials in `backend/.env`

5. Start the app:

```bash
npm run dev
```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:4000`.

## Development Notes

- If Clerk is not configured, the app uses a demo Project Manager session so the MVP can still run locally.
- If `AGENT_BASE_URL` is missing and `ENABLE_AGENT_MOCK=true`, the backend returns structured mock AI responses.
- If Instagram credentials are missing and `INSTAGRAM_MOCK_MODE=true`, scheduled posts are marked as posted in mock mode instead of hitting the live Graph API.
- Auto-posting expects a public media URL on the content item, which fits the MVP editor handoff flow.

## Backend API Areas

- `/api/projects`
- `/api/content`
- `/api/schedule`
- `/api/messages`
- `/api/logs`
- `/api/agent-proxy`

## Legacy Python CLI

The original Python-based automation workflow is still available in this repository. Its files were left intact so you can keep using the CLI commands and migration references while the web app grows.
