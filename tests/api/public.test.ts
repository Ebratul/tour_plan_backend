import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';

describe('public API', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects invalid registration', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ email: 'bad', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('VALIDATION_ERROR');
    expect(res.body.errors.map((e: { path: string }) => e.path)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('protects admin routes', async () => {
    const res = await request(app).get('/api/v1/admin/dashboard');
    expect(res.status).toBe(401);
  });

  it('blocks scope=admin for guests', async () => {
    const res = await request(app).get('/api/v1/hotels?scope=admin');
    expect(res.status).toBe(403);
  });

  it('lists approved hotels with value score', async () => {
    const res = await request(app).get('/api/v1/hotels?limit=3');
    expect(res.status).toBe(200);
    expect(res.body.data[0]).toHaveProperty('valueScore');
  });

  it('returns a seat map for a trip', async () => {
    const trips = await request(app).get('/api/v1/bus-trips?from=dhaka&to=coxs-bazar&limit=1');
    const res = await request(app).get(`/api/v1/bus-trips/${trips.body.data[0].id}/seats`);
    expect(res.status).toBe(200);
    expect(res.body.data.layout.length).toBeGreaterThan(0);
  });

  it('unknown route gives 404 envelope', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
