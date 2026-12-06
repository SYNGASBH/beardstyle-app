import { initSentry, captureException, scrubEvent, sentryOptions, parseSampleRate, resetSentryForTests } from './sentry';

const DSN = 'https://public@o1.ingest.sentry.io/1';
const fakeSdk = () => ({ init: jest.fn(), captureException: jest.fn() });

beforeEach(() => resetSentryForTests());

test('does nothing and loads no SDK chunk without REACT_APP_SENTRY_DSN', () => {
  const load = jest.fn();
  expect(initSentry({ NODE_ENV: 'production' }, load)).toBeNull();
  expect(load).not.toHaveBeenCalled();
  expect(() => captureException(new Error('x'))).not.toThrow();
});

test('loads the SDK once and initialises it from build-time env', async () => {
  const sdk = fakeSdk();
  const load = jest.fn().mockResolvedValue(sdk);
  const env = { REACT_APP_SENTRY_DSN: DSN, NODE_ENV: 'production', REACT_APP_SENTRY_RELEASE: 'web@1' };
  await initSentry(env, load);
  await initSentry(env, load);
  expect(load).toHaveBeenCalledTimes(1);
  expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({
    dsn: DSN, environment: 'production', release: 'web@1', tracesSampleRate: 0, sendDefaultPii: false,
  }));
});

test('forwards captured errors once the SDK is ready', async () => {
  const sdk = fakeSdk();
  await initSentry({ REACT_APP_SENTRY_DSN: DSN }, () => Promise.resolve(sdk));
  const error = new Error('render failed');
  captureException(error, { tags: { area: 'ar' } });
  await Promise.resolve();
  expect(sdk.captureException).toHaveBeenCalledWith(error, { tags: { area: 'ar' } });
});

test('a blocked SDK download never breaks the app', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await expect(initSentry({ REACT_APP_SENTRY_DSN: DSN }, () => Promise.reject(new Error('blocked')))).resolves.toBeNull();
  expect(() => captureException(new Error('x'))).not.toThrow();
  await Promise.resolve();
  warn.mockRestore();
});

test('environment and trace rate can be overridden', () => {
  const options = sentryOptions({ REACT_APP_SENTRY_DSN: DSN, NODE_ENV: 'production', REACT_APP_SENTRY_ENVIRONMENT: 'staging', REACT_APP_SENTRY_TRACES_SAMPLE_RATE: '0.1' });
  expect(options).toMatchObject({ environment: 'staging', tracesSampleRate: 0.1 });
});

test.each([[undefined, 0], ['', 0], ['x', 0], ['1.5', 0], ['0.25', 0.25]])('parseSampleRate(%p) -> %p', (input, expected) => {
  expect(parseSampleRate(input)).toBe(expected);
});

test('scrubs tokens, bodies, user details and inline image data', () => {
  const event = scrubEvent({
    request: { url: '/upload', data: 'image', cookies: { a: 1 }, headers: { Authorization: 'Bearer t', Accept: '*/*' } },
    user: { id: 4, email: 'person@example.com' },
    breadcrumbs: [{ category: 'fetch', data: { url: 'data:image/jpeg;base64,AAAA' } }, { category: 'ui.click' }],
  });
  expect(event.request).toEqual({ url: '/upload', headers: { Accept: '*/*' } });
  expect(event.user).toEqual({ id: 4 });
  expect(event.breadcrumbs[0].data.url).toBe('[data-url]');
  expect(event.breadcrumbs[1]).toEqual({ category: 'ui.click' });
});
