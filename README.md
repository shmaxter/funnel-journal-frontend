# Funnel Journal Frontend

Standalone React/Vite frontend for the Funnel Journal backend.

The app turns objectives into quests:

- Create objectives
- Select one objective
- Create manual quests
- Generate starter quests from the backend AI endpoint
- Mark quests done

It intentionally does not connect to any production database.

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev
```

Default local URL: `http://localhost:5173`.

## Environment

```bash
VITE_API_BASE_URL=http://localhost:5001/api
```

Point this at your deployed backend API for production.
