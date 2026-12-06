jest.mock('../models/User', () => ({
  findByEmail: jest.fn(), create: jest.fn(), verifyPassword: jest.fn(), updateLastLogin: jest.fn(),
}));
jest.mock('../models/Salon', () => ({ findByEmail: jest.fn(), create: jest.fn(), verifyPassword: jest.fn() }));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Salon = require('../models/Salon');
const errorHandler = require('../middleware/errorHandler');

const JWT_SECRET = 'auth-routes-test-secret-at-least-32-chars';
const app = express();
app.use(express.json());
app.use('/api/auth', require('./authRoutes'));
app.use(errorHandler);

beforeAll(() => { process.env.JWT_SECRET = JWT_SECRET; });
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => console.error.mockRestore());

const validUser = { email: 'Ana@Example.com', password: 'secret1', firstName: 'Ana', lastName: 'K' };

describe('POST /api/auth/register', () => {
  test('creates a user and returns a 7-day JWT without the password hash', async () => {
    User.findByEmail.mockResolvedValue(undefined);
    User.create.mockResolvedValue({ id: 5, email: 'ana@example.com', first_name: 'Ana', last_name: 'K' });
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(User.findByEmail).toHaveBeenCalledWith('ana@example.com'); // normalised
    expect(res.body.user).toEqual({ id: 5, email: 'ana@example.com', firstName: 'Ana', lastName: 'K', subscriptionTier: 'free' });
    const decoded = jwt.verify(res.body.token, JWT_SECRET);
    expect(decoded).toMatchObject({ userId: 5, accountType: 'user' });
    expect(decoded.exp - decoded.iat).toBe(7 * 24 * 3600);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  test('rejects an already registered email with 409', async () => {
    User.findByEmail.mockResolvedValue({ id: 1 });
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(409);
    expect(User.create).not.toHaveBeenCalled();
  });

  test.each([
    ['invalid email', { ...validUser, email: 'not-an-email' }],
    ['short password', { ...validUser, password: '12345' }],
    ['blank first name', { ...validUser, firstName: '   ' }],
    ['missing last name', { email: validUser.email, password: validUser.password, firstName: 'Ana' }],
  ])('returns 400 for %s', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
    expect(User.create).not.toHaveBeenCalled();
  });

  test('passes database failures to the error handler as 500', async () => {
    User.findByEmail.mockRejectedValue(new Error('db down'));
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(500);
  });
});

describe('POST /api/auth/login', () => {
  const stored = { id: 9, email: 'ana@example.com', password_hash: 'hash', first_name: 'Ana', last_name: 'K', subscription_tier: 'premium' };

  test('logs in, records last login and returns the subscription tier', async () => {
    User.findByEmail.mockResolvedValue(stored);
    User.verifyPassword.mockResolvedValue(true);
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: 'secret1' });
    expect(res.status).toBe(200);
    expect(User.verifyPassword).toHaveBeenCalledWith('secret1', 'hash');
    expect(User.updateLastLogin).toHaveBeenCalledWith(9);
    expect(res.body.user.subscriptionTier).toBe('premium');
    expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({ userId: 9, accountType: 'user' });
  });

  test('gives the same 401 for unknown email and wrong password (no account enumeration)', async () => {
    User.findByEmail.mockResolvedValueOnce(undefined);
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'p' });
    User.findByEmail.mockResolvedValueOnce(stored);
    User.verifyPassword.mockResolvedValueOnce(false);
    const wrong = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: 'p' });
    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    expect(User.updateLastLogin).not.toHaveBeenCalled();
  });

  test('returns 400 when the password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@example.com' });
    expect(res.status).toBe(400);
    expect(User.findByEmail).not.toHaveBeenCalled();
  });
});

describe('salon auth', () => {
  const salonBody = { email: 'salon@example.com', password: 'secret1', salonName: 'Brko', city: 'Sarajevo', country: 'BiH' };

  test('registers a salon and issues a salon token', async () => {
    Salon.findByEmail.mockResolvedValue(undefined);
    Salon.create.mockResolvedValue({ id: 3, email: 'salon@example.com', salon_name: 'Brko', city: 'Sarajevo' });
    const res = await request(app).post('/api/auth/salon/register').send(salonBody);
    expect(res.status).toBe(201);
    expect(res.body.salon).toEqual({ id: 3, salonName: 'Brko', email: 'salon@example.com', city: 'Sarajevo' });
    expect(jwt.verify(res.body.token, JWT_SECRET)).toMatchObject({ salonId: 3, accountType: 'salon' });
  });

  test('rejects a salon registration without a city', async () => {
    const { city, ...body } = salonBody;
    const res = await request(app).post('/api/auth/salon/register').send(body);
    expect(res.status).toBe(400);
    expect(Salon.create).not.toHaveBeenCalled();
  });

  test('rejects a duplicate salon email with 409', async () => {
    Salon.findByEmail.mockResolvedValue({ id: 3 });
    const res = await request(app).post('/api/auth/salon/register').send(salonBody);
    expect(res.status).toBe(409);
  });

  test('salon login succeeds with the right password and fails with the wrong one', async () => {
    Salon.findByEmail.mockResolvedValue({ id: 3, email: 'salon@example.com', password_hash: 'h', salon_name: 'Brko', subscription_tier: 'basic' });
    Salon.verifyPassword.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const ok = await request(app).post('/api/auth/salon/login').send({ email: 'salon@example.com', password: 'secret1' });
    const bad = await request(app).post('/api/auth/salon/login').send({ email: 'salon@example.com', password: 'nope' });
    expect(ok.status).toBe(200);
    expect(jwt.verify(ok.body.token, JWT_SECRET)).toMatchObject({ salonId: 3, accountType: 'salon' });
    expect(bad.status).toBe(401);
  });
});
