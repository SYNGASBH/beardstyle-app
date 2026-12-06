jest.mock('@sentry/node', () => ({ init: jest.fn(), setupExpressErrorHandler: jest.fn() }));

function load() {
  let mod;
  jest.isolateModules(() => { mod = require('./sentry'); });
  return { sentry: mod, Sentry: require('@sentry/node') };
}

beforeEach(() => jest.clearAllMocks());

test('stays disabled without SENTRY_DSN and never registers the Express handler', () => {
  const { sentry, Sentry } = load();
  expect(sentry.initSentry({ NODE_ENV: 'production' })).toBe(false);
  sentry.setupErrorHandler({});
  expect(Sentry.init).not.toHaveBeenCalled();
  expect(Sentry.setupExpressErrorHandler).not.toHaveBeenCalled();
  expect(sentry.isEnabled()).toBe(false);
});

test('initialises once from env with PII off and tracing off by default', () => {
  const { sentry, Sentry } = load();
  const env = { SENTRY_DSN: 'https://public@example.ingest.sentry.io/1', NODE_ENV: 'production', SENTRY_RELEASE: 'abc123' };
  expect(sentry.initSentry(env)).toBe(true);
  expect(sentry.initSentry(env)).toBe(true);
  expect(Sentry.init).toHaveBeenCalledTimes(1);
  expect(Sentry.init).toHaveBeenCalledWith(expect.objectContaining({
    dsn: env.SENTRY_DSN, environment: 'production', release: 'abc123', tracesSampleRate: 0, sendDefaultPii: false,
  }));
  const app = {};
  sentry.setupErrorHandler(app);
  expect(Sentry.setupExpressErrorHandler).toHaveBeenCalledWith(app);
});

test('SENTRY_ENVIRONMENT overrides NODE_ENV and a valid trace rate is used', () => {
  const { sentry, Sentry } = load();
  sentry.initSentry({ SENTRY_DSN: 'x', NODE_ENV: 'production', SENTRY_ENVIRONMENT: 'staging', SENTRY_TRACES_SAMPLE_RATE: '0.2' });
  expect(Sentry.init).toHaveBeenCalledWith(expect.objectContaining({ environment: 'staging', tracesSampleRate: 0.2 }));
});

test.each([[undefined, 0], ['', 0], ['abc', 0], ['-1', 0], ['2', 0], ['1', 1], ['0.05', 0.05]])(
  'parseSampleRate(%p) -> %p', (input, expected) => {
    const { sentry } = load();
    expect(sentry.parseSampleRate(input)).toBe(expected);
  });

test('scrubs request bodies, cookies, auth headers and user details before sending', () => {
  const { sentry } = load();
  const event = sentry.scrubEvent({
    request: {
      url: '/api/styles/generate-realistic',
      data: { password: 'secret', image: 'data:image/jpeg;base64,AAAA' },
      cookies: { session: 'x' },
      headers: { Authorization: 'Bearer jwt', Cookie: 'a=b', 'user-agent': 'jest' },
    },
    user: { id: 7, email: 'person@example.com', ip_address: '1.2.3.4' },
  });
  expect(event.request).toEqual({ url: '/api/styles/generate-realistic', headers: { 'user-agent': 'jest' } });
  expect(event.user).toEqual({ id: 7 });
});

test('drops a user without an id entirely', () => {
  const { sentry } = load();
  expect(sentry.scrubEvent({ user: { email: 'a@b.c' } }).user).toBeUndefined();
});
