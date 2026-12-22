import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';

const login = async (email: string, password: string) =>
  (await request(app).post('/api/v1/auth/login').send({ email, password })).body.data.accessToken as string;

describe('shops', () => {
  let tourist = '';
  let hotelier = '';
  let shop: { id: string; products: { id: string; stock: number; name: { en: string } }[] };

  beforeAll(async () => {
    tourist = await login('tourist@tourplan.bd', 'Tourist@123');
    hotelier = await login('hotel@tourplan.bd', 'Vendor@123');
    shop = (await request(app).get('/api/v1/shops/kolatoli-dry-fish-house')).body.data;
  });

  it('lists approved shops and shows products on the detail page', async () => {
    const res = await request(app).get('/api/v1/shops');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(shop.products.length).toBeGreaterThan(0);
  });

  it('needs a login to order', async () => {
    const res = await request(app).post('/api/v1/shop-orders').send({});
    expect(res.status).toBe(401);
  });

  it('validates the order body', async () => {
    const res = await request(app).post('/api/v1/shop-orders').set('authorization', `Bearer ${tourist}`).send({ shopId: shop.id, items: [] });
    expect(res.status).toBe(400);
  });

  it('refuses a product with no stock', async () => {
    const empty = shop.products.find((p) => p.stock === 0)!;
    const res = await request(app)
      .post('/api/v1/shop-orders')
      .set('authorization', `Bearer ${tourist}`)
      .send({ shopId: shop.id, items: [{ productId: empty.id, qty: 1 }], deliveryAddress: 'Kolatoli Road', phone: '01712345678' });
    expect(res.status).toBe(409);
    expect(res.body.errorCode).toBe('OUT_OF_STOCK');
  });

  it('lets only shop owners add products', async () => {
    const res = await request(app).post('/api/v1/products').set('authorization', `Bearer ${hotelier}`).send({});
    expect(res.status).toBe(403);
  });

  it('lets only admins approve shops', async () => {
    const res = await request(app).patch(`/api/v1/shops/${shop.id}/status`).set('authorization', `Bearer ${tourist}`).send({ status: 'BLOCKED' });
    expect(res.status).toBe(403);
  });
});
