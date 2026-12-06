import useAuthStore from './useAuthStore';

beforeEach(() => {
  useAuthStore.getState().logout();
  localStorage.clear();
});

test('login stores user, token and account type and persists them', () => {
  useAuthStore.getState().login({ id: 1, firstName: 'Ana' }, 'jwt-token', 'user');
  const state = useAuthStore.getState();
  expect(state).toMatchObject({ isAuthenticated: true, token: 'jwt-token', accountType: 'user', user: { id: 1 } });
  expect(JSON.parse(localStorage.getItem('auth-storage')).state.token).toBe('jwt-token');
});

test('logout clears every auth field', () => {
  useAuthStore.getState().login({ id: 1 }, 'jwt-token', 'salon');
  useAuthStore.getState().logout();
  expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: false, user: null, token: null, accountType: null });
  expect(JSON.parse(localStorage.getItem('auth-storage')).state.token).toBeNull();
});

test('updateUser merges into the existing user without touching the token', () => {
  useAuthStore.getState().login({ id: 1, firstName: 'Ana', lastName: 'K' }, 'jwt-token', 'user');
  useAuthStore.getState().updateUser({ firstName: 'Ena' });
  expect(useAuthStore.getState().user).toEqual({ id: 1, firstName: 'Ena', lastName: 'K' });
  expect(useAuthStore.getState().token).toBe('jwt-token');
});
