import api, { authAPI, stylesAPI } from './api';
import useAuthStore from '../context/useAuthStore';

// Replace the HTTP layer so no request leaves the test.
let reply;
beforeEach(() => {
  reply = jest.fn(config => Promise.resolve({ data: {}, status: 200, statusText: 'OK', headers: {}, config }));
  api.defaults.adapter = config => reply(config);
  useAuthStore.getState().logout();
});

test('uses the /api base URL by default', async () => {
  await authAPI.login({ email: 'a@example.com', password: 'p' });
  const config = reply.mock.calls[0][0];
  expect(config.baseURL).toBe('/api');
  expect(config.url).toBe('/auth/login');
});

test('sends no Authorization header when logged out', async () => {
  await stylesAPI.getAll();
  expect(reply.mock.calls[0][0].headers.Authorization).toBeUndefined();
});

test('attaches the stored JWT as a Bearer token', async () => {
  useAuthStore.getState().login({ id: 1 }, 'jwt-123', 'user');
  await stylesAPI.getAll();
  expect(reply.mock.calls[0][0].headers.Authorization).toBe('Bearer jwt-123');
});

test('a 401 logs the user out and rejects the call', async () => {
  // jsdom cannot navigate to /login; silence its 'not implemented' notice.
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  useAuthStore.getState().login({ id: 1 }, 'expired', 'user');
  reply.mockImplementationOnce(config => Promise.reject(Object.assign(new Error('401'), { config, response: { status: 401 } })));
  await expect(stylesAPI.getAll()).rejects.toThrow('401');
  expect(useAuthStore.getState().isAuthenticated).toBe(false);
  expect(useAuthStore.getState().token).toBeNull();
  error.mockRestore();
});

test('other errors keep the session', async () => {
  useAuthStore.getState().login({ id: 1 }, 'jwt-123', 'user');
  reply.mockImplementationOnce(config => Promise.reject(Object.assign(new Error('500'), { config, response: { status: 500 } })));
  await expect(stylesAPI.getAll()).rejects.toThrow('500');
  expect(useAuthStore.getState().token).toBe('jwt-123');
});
