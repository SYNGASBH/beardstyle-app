# Error tracking (Sentry) and tests

## Sentry

Sentry is **off by default**. Nothing is sent unless a DSN is set, so local dev, tests and CI never report.

| Where | Variable | Notes |
|---|---|---|
| Backend (runtime) | `SENTRY_DSN` | Node project DSN |
| Backend | `SENTRY_ENVIRONMENT` | defaults to `NODE_ENV` |
| Backend | `SENTRY_TRACES_SAMPLE_RATE` | `0`–`1`, default `0` (errors only) |
| Backend | `SENTRY_RELEASE` | optional, e.g. the git SHA |
| Frontend (build time) | `REACT_APP_SENTRY_DSN` | React project DSN, baked into the bundle |
| Frontend | `REACT_APP_SENTRY_ENVIRONMENT`, `REACT_APP_SENTRY_TRACES_SAMPLE_RATE`, `REACT_APP_SENTRY_RELEASE` | same meaning as backend |

Setup:
1. Create two Sentry projects (Node/Express and React).
2. Put the DSNs in your local `.env` (never in git). A DSN only allows sending events, but keep it out of the public repo anyway.
3. `docker compose up -d --build` (the frontend DSN is a build argument, so rebuild the frontend after changing it).

What is reported:
- **Backend:** unhandled errors that end as HTTP 5xx (via `Sentry.setupExpressErrorHandler`, registered before `errorHandler`). 4xx validation and auth errors are not reported.
- **Frontend:** uncaught errors, unhandled promise rejections and crashes caught by `ErrorBoundary`.

Privacy (the app handles face photos and passwords):
- `sendDefaultPii: false`; request bodies, cookies and `Authorization` headers are stripped in `beforeSend`; users are reduced to their id.
- Inline `data:` image URLs are removed from frontend breadcrumbs.
- No Session Replay.
- The browser SDK (~32 kB gzip) is a separate lazy chunk that is only downloaded when `REACT_APP_SENTRY_DSN` is set; a blocked download never breaks the app.

Code: `backend/src/config/sentry.js`, `backend/src/instrument.js` (must stay the first `require` in `server.js`), `frontend/src/sentry.js`.

## Tests

- Backend: `cd backend && npm test -- --runInBand` (Jest + Supertest, DB and AI services mocked). Coverage thresholds in `backend/package.json` fail CI if coverage drops.
- Frontend: `cd frontend && npm test -- --watchAll=false --runInBand`.
- Both run in `.github/workflows/ci.yml` on every push and pull request. No paid AI APIs are called.
