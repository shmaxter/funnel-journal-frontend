# Deployment

## Frontend Options

### Cloudflare Pages

1. Connect the GitHub repository.
2. Build command: `npm run build`
3. Output directory: `dist`
4. Environment variable:
   - `VITE_API_BASE_URL=https://journal-api.yourdomain.com/api`

### Heroku Static Frontend

Use a static buildpack or serve `dist` from a lightweight Node static server. Cloudflare Pages is simpler for this template.

## Cloudflare DNS

1. Create a `CNAME` record:
   - Name: `journal`
   - Target: Cloudflare Pages target or hosting target
2. Set SSL/TLS mode to Full.
3. Ensure the backend `CLIENT_ORIGIN` matches this frontend domain.

## Production Checklist

- Frontend `.env` is not committed.
- Backend API uses HTTPS.
- Backend `CLIENT_ORIGIN` matches the final frontend URL.
- Cloudflare DNS points frontend and backend to separate hosts, for example:
  - `journal.yourdomain.com`
  - `journal-api.yourdomain.com`
