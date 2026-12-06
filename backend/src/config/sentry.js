// Sentry error tracking for the API.
// Disabled unless SENTRY_DSN is set, so local dev, tests and CI send nothing.
// The DSN comes from the environment only; never commit it.
const Sentry = require('@sentry/node');

const SENSITIVE_HEADERS = ['authorization', 'cookie', 'x-api-key'];

let enabled = false;

function parseSampleRate(value, fallback = 0) {
  if (value === undefined || value === '') return fallback;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : fallback;
}

// Requests carry passwords, JWTs and base64 face photos: never send them.
function scrubEvent(event) {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    if (event.request.headers) {
      for (const name of Object.keys(event.request.headers)) {
        if (SENSITIVE_HEADERS.includes(name.toLowerCase())) delete event.request.headers[name];
      }
    }
  }
  if (event.user) {
    event.user = event.user.id !== undefined ? { id: event.user.id } : undefined;
  }
  return event;
}

function initSentry(env = process.env) {
  if (enabled) return true;
  if (!env.SENTRY_DSN) return false;
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV || 'development',
    release: env.SENTRY_RELEASE || undefined,
    tracesSampleRate: parseSampleRate(env.SENTRY_TRACES_SAMPLE_RATE, 0),
    sendDefaultPii: false,
    beforeSend: scrubEvent,
  });
  enabled = true;
  return true;
}

// Reports 5xx errors only; 4xx (validation, auth) are expected client errors.
function setupErrorHandler(app) {
  if (enabled) Sentry.setupExpressErrorHandler(app);
}

function isEnabled() {
  return enabled;
}

module.exports = { initSentry, setupErrorHandler, isEnabled, scrubEvent, parseSampleRate, Sentry };
