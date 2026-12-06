jest.mock('../config/database', () => ({ query: jest.fn() }));
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const User = require('./User');

beforeEach(() => jest.clearAllMocks());

describe('User.isPremium', () => {
  const future = new Date(Date.now() + 86400000).toISOString();
  const past = new Date(Date.now() - 86400000).toISOString();
  test.each([
    ['no user', null, false],
    ['free tier', { subscription_tier: 'free' }, false],
    ['lifetime premium', { subscription_tier: 'premium', subscription_expires: null }, true],
    ['active premium', { subscription_tier: 'premium', subscription_expires: future }, true],
    ['expired premium', { subscription_tier: 'premium', subscription_expires: past }, false],
  ])('%s', (_label, user, expected) => {
    expect(User.isPremium(user)).toBe(expected);
  });
});

test('create stores a bcrypt hash, never the plain password', async () => {
  query.mockResolvedValue({ rows: [{ id: 1, email: 'a@example.com' }] });
  const user = await User.create({ email: 'a@example.com', password: 'secret1', firstName: 'A', lastName: 'B' });
  expect(user).toEqual({ id: 1, email: 'a@example.com' });
  const [sql, params] = query.mock.calls[0];
  expect(sql).toMatch(/INSERT INTO users/);
  expect(params).not.toContain('secret1');
  expect(await bcrypt.compare('secret1', params[1])).toBe(true);
});

test('verifyPassword checks against the stored hash', async () => {
  const hash = await bcrypt.hash('secret1', 4);
  await expect(User.verifyPassword('secret1', hash)).resolves.toBe(true);
  await expect(User.verifyPassword('wrong', hash)).resolves.toBe(false);
});

test('lookups use parameterised queries and only active accounts', async () => {
  query.mockResolvedValue({ rows: [] });
  await User.findByEmail("x' OR 1=1 --");
  await User.findById(5);
  expect(query).toHaveBeenNthCalledWith(1, expect.stringMatching(/email = \$1 AND is_active = true/), ["x' OR 1=1 --"]);
  expect(query).toHaveBeenNthCalledWith(2, expect.stringMatching(/id = \$1 AND is_active = true/), [5]);
});

test('profile updates keep existing values for omitted fields', async () => {
  query.mockResolvedValue({ rows: [{ id: 5 }] });
  await User.update(5, { firstName: 'Novo' });
  const [sql, params] = query.mock.calls[0];
  expect(sql).toMatch(/COALESCE\(\$2, first_name\)/);
  expect(params).toEqual([5, 'Novo', undefined, undefined]);
});
