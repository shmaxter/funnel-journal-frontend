# Frontend Architecture

## Stack

- Vite
- React
- Local JWT token storage
- Plain CSS

## View Model

The UI is intentionally one screen:

- Left rail: objectives and creation form
- Main panel: selected objective, completion meter, AI quest generation
- Quest list: actionable entries attached to the selected objective

This keeps the product template useful without teaching a user a complex information architecture.

## API Boundary

All API calls go through `VITE_API_BASE_URL`.

No backend URL is hardcoded into components beyond the development fallback in `src/main.jsx`.
