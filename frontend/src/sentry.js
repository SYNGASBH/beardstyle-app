// Sentry error tracking for the browser.
// Off unless REACT_APP_SENTRY_DSN is set at build time. The SDK is loaded as a
// separate chunk only when enabled, so it adds nothing to the main bundle otherwise.
// No session replay: the app handles face photos.

let sdkPromise = null;

export function parseSampleRate(value, fallback = 0) {
  if (value === undefined || value === '') return fallback;
  const rate = Number(value);
  return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : fallback;
}

// Strip anything that could carry tokens, passwords or images.
export function scrubEvent(event) {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    if (event.request.headers) {
      Object.keys(event.request.headers).forEach((name) => {
        if (['authorization', 'cookie'].includes(name.toLowerCase())) delete event.request.headers[name];
      });
    }
  }
  if (event.user) event.user = event.user.id !== undefined ? { id: event.user.id } : undefined;
  if (Array.isArray(event.breadcrumbs)) {
    event.breadcrumbs = event.breadcrumbs.map((crumb) => {
      if (!crumb.data) return crumb;
      const data = { ...crumb.data };
      if (typeof data.url === 'string' && data.url.startsWith('data:')) data.url = '[data-url]';
      return { ...crumb, data };
    });
  }
  return event;
}

export function sentryOptions(env) {
  return {
    dsn: env.REACT_APP_SENTRY_DSN,
    environment: env.REACT_APP_SENTRY_ENVIRONMENT || env.NODE_ENV || 'development',
    release: env.REACT_APP_SENTRY_RELEASE || undefined,
    tracesSampleRate: parseSampleRate(env.REACT_APP_SENTRY_TRACES_SAMPLE_RATE, 0),
    sendDefaultPii: false,
    beforeSend: scrubEvent,
  };
}

export function initSentry(env = process.env, loadSdk = () => import('./sentrySdk')) {
  if (sdkPromise) return sdkPromise;
  if (!env.REACT_APP_SENTRY_DSN) return null;
  sdkPromise = loadSdk()
    .then((Sentry) => {
      Sentry.init(sentryOptions(env));
      return Sentry;
    })
    .catch((error) => {
      // Monitoring must never break the app (e.g. blocked by an ad blocker).
      console.warn('Sentry could not be loaded:', error);
      return null;
    });
  return sdkPromise;
}

export function captureException(error, context) {
  if (!sdkPromise) return;
  sdkPromise.then((Sentry) => {
    if (Sentry) Sentry.captureException(error, context);
  });
}

export function resetSentryForTests() {
  sdkPromise = null;
}
