# instagram_automation

`instagram_automation` is a full-stack Instagram content operations workspace that combines AI-assisted content planning, draft review, scheduling, messaging, and publishing support in one project.

The repository includes:

- A React + Tailwind frontend for project managers and content workflows
- An Express + MongoDB backend with Socket.IO and scheduling support
- A FastAPI bridge for AI content generation actions
- A legacy Python CLI for queueing and publishing Instagram content

Sensitive environment files are intentionally not tracked in git.

## What It Does

- Generate Reel drafts with AI
- Analyze trends for a project or creator niche
- Edit structured scripts, captions, hashtags, and posting recommendations
- Schedule content and monitor publishing state
- Review logs and collaboration activity
- Run with demo auth and mock AI/Instagram behavior for local development

## Project Structure

```text
backend/                 Express API + MongoDB + scheduler
frontend/                React application
instagram_automation/    Legacy Python automation package
agent_server.py          FastAPI bridge for AI actions
main.py                  Python CLI entry point
data/                    Local queue/state data
logs/                    Local runtime logs
runs/                    Generated AI outputs
```

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Clerk, Socket.IO client
- Backend: Node.js, Express, MongoDB, Mongoose, Socket.IO, node-cron
- Python: requests, python-dotenv, FastAPI, uvicorn
- AI: OpenRouter-compatible content generation flow
- Publishing: Instagram Graph API with optional mock mode

## Prerequisites

- Node.js 20+ and npm
- Python 3.10+
- MongoDB running locally or remotely

## Setup

### 1. Install JavaScript dependencies

```bash
npm install
```

### 2. Install Python dependencies

The committed `requirements.txt` covers the legacy CLI base packages. The FastAPI bridge used by `agent_server.py` also needs FastAPI runtime packages.

```bash
python -m pip install -r requirements.txt
python -m pip install fastapi uvicorn pydantic
```

### 3. Create local environment files

Create these files manually on your machine:

- `.env`
- `backend/.env`
- `frontend/.env`

This repository does not publish `.env` or `.env.example` files.

### 4. Configure backend environment

The backend uses values such as:

- `PORT`
- `MONGODB_URI`
- `CLIENT_URL`
- `CORS_ORIGINS`
- `CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `ALLOW_DEV_AUTH`
- `AGENT_BASE_URL`
- `AGENT_TIMEOUT_MS`
- `ENABLE_AGENT_MOCK`
- `INSTAGRAM_ACCESS_TOKEN`
- `DEFAULT_INSTAGRAM_BUSINESS_ACCOUNT_ID`
- `INSTAGRAM_GRAPH_VERSION`
- `INSTAGRAM_MOCK_MODE`
- `SCHEDULER_ENABLED`
- `SCHEDULER_CRON`
- `SCHEDULER_RETRY_MINUTES`
- `SCHEDULER_MAX_RETRIES`

### 5. Configure frontend environment

The frontend reads:

- `VITE_API_URL`
- `VITE_SOCKET_URL`
- `VITE_CLERK_PUBLISHABLE_KEY`

### 6. Configure Python agent / CLI environment

The Python workflow uses values such as:

- `APP_TIMEZONE`
- `CREATOR_PROFILE_URL`
- `OPENROUTER_API_KEY` or `OPEN_ROUTER_API`
- `OPENROUTER_MODEL`
- `INSTAGRAM_ACCESS_TOKEN`
- `INSTAGRAM_BUSINESS_ACCOUNT_ID`
- `INSTAGRAM_GRAPH_VERSION`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER`
- `SCHEDULER_POLL_SECONDS`
- `LOG_LEVEL`

## Running the App

Start the frontend, backend, and agent bridge together:

```bash
npm run dev
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`
- FastAPI agent bridge: `http://127.0.0.1:8001`

You can also run services individually:

```bash
npm run dev:frontend
npm run dev:backend
npm run dev:agent
```

## Development Modes

This project is designed to stay usable in local development even when external services are incomplete.

- If Clerk keys are missing, the frontend falls back to a demo project manager session.
- If `AGENT_BASE_URL` is missing and `ENABLE_AGENT_MOCK=true`, the backend returns structured mock AI output.
- If Instagram credentials are missing and `INSTAGRAM_MOCK_MODE=true`, scheduling flows can still be tested without live publishing.

## Useful Commands

### Frontend

```bash
npm run build --workspace frontend
npm run lint --workspace frontend
```

### Backend

```bash
npm run dev --workspace backend
```

### Python CLI

```bash
python main.py generate-content --creator-url https://www.instagram.com/example/
python main.py queue-post --video path-or-url --publish-at 2026-03-27T19:30:00
python main.py show-queue
python main.py run-once
python main.py run-scheduler
```

## Main App Areas

- Dashboard for projects and pipeline visibility
- AI Content Studio for draft generation and editing
- Calendar for scheduling and rescheduling
- Activity/log view for operational traceability
- Messaging workflow for collaboration

## Notes for Public Repo Use

- Keep real keys and tokens only in local environment files or secret managers.
- Do not commit `.env`, `.env.example`, or production credentials.
- Local data under `data/`, generated plans under `runs/`, and logs under `logs/` are operational artifacts, not source code.
