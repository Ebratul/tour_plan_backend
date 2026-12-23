import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';

const B = '/api/v1/distance';

describe('distance', () => {
  it('lists districts, destinations and attractions with coordinates', async () => {
    const res = await request(app).get(`${B}/places`);
    expect(res.status).toBe(200);
    const kinds = new Set(res.body.data.map((p: { kind: string }) => p.kind));
    expect(kinds).toEqual(new Set(['district', 'destination', 'attraction']));
    expect(res.body.data.filter((p: { kind: string }) => p.kind === 'district')).toHaveLength(64);
  });

  it('measures Dhaka to Cox’s Bazar with a road estimate and bus summary', async () => {
    const res = await request(app).get(B).query({ from: 'district:dhaka', to: 'destination:coxs-bazar' });
    expect(res.status).toBe(200);
    const d = res.body.data;
    expect(d.straightKm).toBeGreaterThan(280);
    expect(d.straightKm).toBeLessThan(340);
    expect(d.roadKmApprox).toBeGreaterThan(d.straightKm);
    expect(d.driveMinApprox).toBeGreaterThan(0);
    expect(d.bus === null || d.bus.minFare > 0).toBe(true);
  });

  it('is symmetric', async () => {
    const [a, b] = await Promise.all([
      request(app).get(B).query({ from: 'district:sylhet', to: 'district:khulna' }),
      request(app).get(B).query({ from: 'district:khulna', to: 'district:sylhet' }),
    ]);
    expect(a.body.data.straightKm).toBe(b.body.data.straightKm);
  });

  it('rejects the same place twice and bad keys (400)', async () => {
    expect((await request(app).get(B).query({ from: 'district:dhaka', to: 'district:dhaka' })).status).toBe(400);
    expect((await request(app).get(B).query({ from: 'dhaka', to: 'district:dhaka' })).status).toBe(400);
    expect((await request(app).get(B).query({ from: 'district:dhaka' })).status).toBe(400);
  });

  it('returns 404 for an unknown place', async () => {
    const res = await request(app).get(B).query({ from: 'destination:nowhere', to: 'district:dhaka' });
    expect(res.status).toBe(404);
    expect(res.body.errorCode).toBe('PLACE_NOT_FOUND');
  });
});
