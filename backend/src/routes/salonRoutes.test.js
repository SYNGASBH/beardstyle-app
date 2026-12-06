jest.mock('../models/Salon', () => ({
  findById: jest.fn(), getStats: jest.fn(), getCustomers: jest.fn(), createCustomer: jest.fn(),
  getCustomerById: jest.fn(), createSession: jest.fn(), getSessionByCode: jest.fn(),
  getSessionById: jest.fn(), getSessionHistory: jest.fn(), updateSessionStyle: jest.fn(),
  completeSession: jest.fn(), getActiveSessions: jest.fn(),
}));

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const Salon = require('../models/Salon');
const errorHandler = require('../middleware/errorHandler');

const JWT_SECRET = 'salon-routes-test-secret-at-least-32-chars';
const app = express();
app.use(express.json());
app.use('/api/salon', require('./salonRoutes'));
app.use(errorHandler);

let salonToken, userToken;
beforeAll(() => {
  process.env.JWT_SECRET = JWT_SECRET;
  salonToken = jwt.sign({ salonId: 3, accountType: 'salon' }, JWT_SECRET);
  userToken = jwt.sign({ userId: 9, accountType: 'user' }, JWT_SECRET);
});
beforeEach(() => jest.clearAllMocks());

const asSalon = req => req.set('Authorization', `Bearer ${salonToken}`);

describe('access control', () => {
  test.each(['/profile', '/stats', '/customers', '/sessions/active'])('GET %s needs a token', async path => {
    const res = await request(app).get(`/api/salon${path}`);
    expect(res.status).toBe(401);
  });

  test('a regular user token is refused with 403', async () => {
    const res = await request(app).get('/api/salon/customers').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
    expect(Salon.getCustomers).not.toHaveBeenCalled();
  });

  test('a token signed with another secret is refused', async () => {
    const forged = jwt.sign({ salonId: 3, accountType: 'salon' }, 'some-other-secret');
    const res = await request(app).get('/api/salon/profile').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });
});

describe('customers', () => {
  test('lists only the authenticated salon\'s customers', async () => {
    Salon.getCustomers.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    const res = await asSalon(request(app).get('/api/salon/customers'));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(Salon.getCustomers).toHaveBeenCalledWith(3);
  });

  test('requires a customer name', async () => {
    const res = await asSalon(request(app).post('/api/salon/customers').send({ customerEmail: 'c@example.com' }));
    expect(res.status).toBe(400);
    expect(Salon.createCustomer).not.toHaveBeenCalled();
  });

  test('creates a customer for the salon from the token, not the body', async () => {
    Salon.createCustomer.mockResolvedValue({ id: 11 });
    const res = await asSalon(request(app).post('/api/salon/customers').send({ customerName: 'Edo', salonId: 999 }));
    expect(res.status).toBe(201);
    expect(Salon.createCustomer).toHaveBeenCalledWith(3, expect.objectContaining({ customerName: 'Edo' }));
  });

  test('returns 404 for another salon\'s customer', async () => {
    Salon.getCustomerById.mockResolvedValue(undefined);
    const res = await asSalon(request(app).get('/api/salon/customers/77'));
    expect(res.status).toBe(404);
    expect(Salon.getCustomerById).toHaveBeenCalledWith('77', 3);
  });
});

describe('sessions', () => {
  test('creating a session checks the customer belongs to the salon', async () => {
    Salon.getCustomerById.mockResolvedValue(undefined);
    const res = await asSalon(request(app).post('/api/salon/session/create').send({ customerId: 5 }));
    expect(res.status).toBe(404);
    expect(Salon.createSession).not.toHaveBeenCalled();
  });

  test('creates a session and returns its join code', async () => {
    Salon.getCustomerById.mockResolvedValue({ id: 5 });
    Salon.createSession.mockResolvedValue({ id: 20, session_code: 'ABC123', customer_id: 5, status: 'active', started_at: 't' });
    const res = await asSalon(request(app).post('/api/salon/session/create').send({ customerId: 5 }));
    expect(res.status).toBe(201);
    expect(res.body.session).toMatchObject({ id: 20, sessionCode: 'ABC123', status: 'active' });
  });

  test('joining by code works without login but not for finished sessions', async () => {
    Salon.getSessionByCode.mockResolvedValueOnce({ id: 20, status: 'active' }).mockResolvedValueOnce({ id: 21, status: 'completed' }).mockResolvedValueOnce(undefined);
    expect((await request(app).get('/api/salon/session/join/ABC123')).status).toBe(200);
    expect((await request(app).get('/api/salon/session/join/OLD111')).status).toBe(400);
    expect((await request(app).get('/api/salon/session/join/NOPE00')).status).toBe(404);
  });

  test('style changes are attributed to the salon or the customer', async () => {
    Salon.updateSessionStyle.mockResolvedValue({ id: 1 });
    await asSalon(request(app).put('/api/salon/session/20/style').send({ styleId: 4 }));
    await request(app).put('/api/salon/session/20/style').send({ styleId: 5, notes: 'kraće' });
    expect(Salon.updateSessionStyle).toHaveBeenNthCalledWith(1, '20', 4, 'salon', undefined);
    expect(Salon.updateSessionStyle).toHaveBeenNthCalledWith(2, '20', 5, 'customer', 'kraće');
  });

  test('style change without styleId is rejected', async () => {
    const res = await request(app).put('/api/salon/session/20/style').send({});
    expect(res.status).toBe(400);
  });

  test('a salon cannot complete another salon\'s session', async () => {
    Salon.getSessionById.mockResolvedValue(undefined);
    const res = await asSalon(request(app).post('/api/salon/session/20/complete').send({}));
    expect(res.status).toBe(404);
    expect(Salon.completeSession).not.toHaveBeenCalled();
  });

  test('model errors become a 500 through the error handler', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    Salon.getActiveSessions.mockRejectedValue(new Error('db down'));
    const res = await asSalon(request(app).get('/api/salon/sessions/active'));
    expect(res.status).toBe(500);
    console.error.mockRestore();
  });
});
