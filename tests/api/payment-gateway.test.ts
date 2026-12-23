import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import { env } from '../../src/config/env';
import { prisma } from '../../src/config/prisma';
import { Bkash } from '../../src/modules/payment/payment.gateway';
import { PaymentService } from '../../src/modules/payment/payment.service';
import { SettingService } from '../../src/modules/setting/setting.service';

/**
 * Real gateway flows with the network mocked: nothing reaches bKash or SSLCommerz.
 * The settings cache is stubbed too, so the stored admin settings are never changed.
 */
const api = '/api/v1';
const login = async (email: string, password: string) =>
  (await request(app).post(`${api}/auth/login`).send({ email, password })).body.data.accessToken as string;

const GATEWAY_SETTINGS: Record<string, string | boolean> = {
  payment_demo_enabled: true,
  sslcommerz_enabled: true,
  sslcommerz_sandbox: true,
  sslcommerz_store_id: 'teststore',
  sslcommerz_store_password: 'testpass',
  bkash_enabled: true,
  bkash_base_url: 'https://bkash.test/v2/tokenized-checkout',
  bkash_username: 'user',
  bkash_password: 'pass',
  bkash_app_key: 'key',
  bkash_app_secret: 'secret',
};

type Handler = (url: string, init?: RequestInit) => unknown;
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
let routes: [string, Handler][] = [];
const calls: string[] = [];

describe('payment gateways (bKash, SSLCommerz)', () => {
  let tourist = '';
  let touristId = '';
  const orders: string[] = [];

  const newOrder = async (total = 1500) => {
    const shop = await prisma.shop.findFirstOrThrow({ where: { deletedAt: null } });
    const o = await prisma.shopOrder.create({
      data: { userId: touristId, shopId: shop.id, ownerId: shop.ownerId, shopName: 'Test shop', items: [], deliveryAddress: 'Kolatoli', phone: '01711000009', total },
    });
    orders.push(o.id);
    return o;
  };
  const checkout = (refId: string, gateway: string) =>
    request(app).post(`${api}/payments/checkout`).set('authorization', `Bearer ${tourist}`).send({ purpose: 'SHOP_ORDER', refId, gateway });

  beforeAll(async () => {
    tourist = await login('tourist@tourplan.bd', 'Tourist@123');
    touristId = (await prisma.user.findUniqueOrThrow({ where: { email: 'tourist@tourplan.bd' } })).id;
    const real = SettingService.getCached.bind(SettingService);
    vi.spyOn(SettingService, 'getCached').mockImplementation(((key: string, fallback: never) => (key in GATEWAY_SETTINGS ? GATEWAY_SETTINGS[key] : real(key, fallback))) as typeof SettingService.getCached);
    vi.spyOn(globalThis, 'fetch').mockImplementation((async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input);
      calls.push(url);
      const hit = routes.find(([part]) => url.includes(part));
      if (!hit) throw new Error(`unexpected fetch ${url}`);
      return json(hit[1](url, init));
    }) as typeof fetch);
  });

  afterEach(() => {
    routes = [];
    calls.length = 0;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await prisma.payment.deleteMany({ where: { refId: { in: orders } } });
    await prisma.notification.deleteMany({ where: { userId: touristId, type: { in: ['PAYMENT', 'REFUND'] }, createdAt: { gte: new Date(Date.now() - 10 * 60_000) } } });
    await prisma.shopOrder.deleteMany({ where: { id: { in: orders } } });
  });

  it('lists the configured gateways', async () => {
    const res = await request(app).get(`${api}/payments/gateways`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(['BKASH', 'SSLCOMMERZ', 'DEMO']);
  });

  it('needs a login and a known gateway', async () => {
    const order = await newOrder();
    expect((await request(app).post(`${api}/payments/checkout`).send({ purpose: 'SHOP_ORDER', refId: order.id, gateway: 'BKASH' })).status).toBe(401);
    expect((await checkout(order.id, 'PAYPAL')).status).toBe(400);
  });

  describe('bKash', () => {
    const bkashRoutes = (execute: Record<string, unknown>) => {
      routes = [
        ['/auth/grant-token', () => ({ statusCode: '0000', id_token: 'tok', refresh_token: 'ref', expires_in: 3600 })],
        ['/payment/create', (_u, init) => {
          const b = JSON.parse(String(init?.body)) as Record<string, string>;
          return { paymentId: `TR0011${b.merchantInvoiceNumber}`, bkashURL: 'https://sandbox.payment.bkash.com/?paymentId=x', transactionStatus: 'Initiated', amount: b.amount };
        }],
        ['/payment/execute', () => execute],
        ['/query/payment', () => ({ transactionStatus: 'Initiated' })],
        ['/refund/payment/transaction', () => ({ refundTransactionStatus: 'Completed', refundTrxId: 'RF123' })],
      ];
    };

    it('redirects to bKash, executes on callback and marks the payment paid', async () => {
      Bkash.resetToken();
      const order = await newOrder(1500);
      bkashRoutes({});
      const start = await checkout(order.id, 'BKASH');
      expect(start.status).toBe(201);
      expect(start.body.data.redirectUrl).toMatch(/^https:\/\/sandbox\.payment\.bkash\.com/);
      const payment = start.body.data.payment;
      expect(payment.status).toBe('PENDING');
      expect(calls.filter((c) => c.includes('/auth/grant-token'))).toHaveLength(1);
      calls.length = 0;

      bkashRoutes({ transactionStatus: 'Completed', trxId: 'TRX9', amount: '1500.00', merchantInvoiceNumber: payment.txnId });
      const back = await request(app).get(`${api}/payments/bkash/callback`).query({ paymentID: payment.gatewayRef, status: 'success' });
      expect(back.status).toBe(303);
      expect(back.headers.location).toBe(`${env.CLIENT_URL}/payment/result?status=paid&id=${payment.id}`);
      const stored = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
      expect(stored).toMatchObject({ status: 'PAID', gatewayTxnId: 'TRX9', provider: 'BKASH' });

      // the token is cached: bKash allows only two grants an hour
      expect(calls.filter((c) => c.includes('/auth/grant-token'))).toHaveLength(0);

      // a second callback for the same payment changes nothing
      calls.length = 0;
      const again = await request(app).get(`${api}/payments/bkash/callback`).query({ paymentID: payment.gatewayRef, status: 'success' });
      expect(again.headers.location).toContain('status=paid');
      expect(calls.filter((c) => c.includes('/payment/execute'))).toHaveLength(0);

      // cancelling the order refunds through bKash
      await PaymentService.refundFor('SHOP_ORDER', order.id);
      expect(await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).toMatchObject({ status: 'REFUNDED', refundRef: 'RF123' });
    });

    it('fails when bKash reports a smaller amount', async () => {
      const order = await newOrder(2000);
      bkashRoutes({});
      const payment = (await checkout(order.id, 'BKASH')).body.data.payment;
      bkashRoutes({ transactionStatus: 'Completed', trxId: 'TRX10', amount: '20.00', merchantInvoiceNumber: payment.txnId });
      const back = await request(app).get(`${api}/payments/bkash/callback`).query({ paymentID: payment.gatewayRef, status: 'success' });
      expect(back.headers.location).toContain('status=failed');
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('FAILED');
    });

    it('records a cancel and never executes it', async () => {
      const order = await newOrder();
      bkashRoutes({});
      const payment = (await checkout(order.id, 'BKASH')).body.data.payment;
      calls.length = 0;
      const back = await request(app).get(`${api}/payments/bkash/callback`).query({ paymentID: payment.gatewayRef, status: 'cancel' });
      expect(back.headers.location).toContain('status=cancelled');
      expect(calls).toHaveLength(0);
    });

    it('ignores a callback for an unknown payment', async () => {
      const back = await request(app).get(`${api}/payments/bkash/callback`).query({ paymentID: 'TR0011nope', status: 'success' });
      expect(back.status).toBe(303);
      expect(back.headers.location).toBe(`${env.CLIENT_URL}/payment/result?status=failed`);
    });
  });

  describe('SSLCommerz', () => {
    const sslRoutes = (validation: Record<string, unknown>) => {
      routes = [
        ['/gwprocess/v4/api.php', () => ({ status: 'SUCCESS', GatewayPageURL: 'https://sandbox.sslcommerz.com/EasyCheckOut/abc', sessionkey: 'SESS1' })],
        ['/validator/api/validationserverAPI.php', () => validation],
        ['/validator/api/merchantTransIDvalidationAPI.php', () => ({ APIConnect: 'DONE', status: 'failed', errorReason: 'Refund window closed' })],
      ];
    };

    it('validates the success post with SSLCommerz before marking it paid', async () => {
      const order = await newOrder(1500);
      sslRoutes({});
      const start = await checkout(order.id, 'SSLCOMMERZ');
      expect(start.status).toBe(201);
      expect(start.body.data.redirectUrl).toBe('https://sandbox.sslcommerz.com/EasyCheckOut/abc');
      const payment = start.body.data.payment;

      sslRoutes({ status: 'VALID', tran_id: payment.txnId, amount: '1500.00', currency_type: 'BDT', bank_tran_id: 'BANK7', card_type: 'BKASH-BKash', risk_level: '0' });
      const back = await request(app).post(`${api}/payments/sslcommerz/success`).type('form').send({ tran_id: payment.txnId, val_id: 'VAL1', status: 'VALID' });
      expect(back.status).toBe(303);
      expect(back.headers.location).toContain('status=paid');
      expect(calls.some((c) => c.includes('val_id=VAL1') && c.includes('store_id=teststore'))).toBe(true);
      expect(await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).toMatchObject({ status: 'PAID', gatewayTxnId: 'BANK7', method: 'BKASH-BKash' });

      // a refund the gateway refuses waits for an admin instead of pretending
      await PaymentService.refundFor('SHOP_ORDER', order.id);
      const refunded = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
      expect(refunded.status).toBe('REFUND_PENDING');
      expect(refunded.failureReason).toContain('Refund window closed');
    });

    it('does not trust a success post that SSLCommerz does not confirm', async () => {
      const order = await newOrder(1500);
      sslRoutes({});
      const payment = (await checkout(order.id, 'SSLCOMMERZ')).body.data.payment;
      sslRoutes({ status: 'INVALID_TRANSACTION' });
      const back = await request(app).post(`${api}/payments/sslcommerz/success`).type('form').send({ tran_id: payment.txnId, val_id: 'FAKE', status: 'VALID' });
      expect(back.headers.location).toContain('status=failed');
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('FAILED');
    });

    it('rejects a validation for another transaction or a smaller amount', async () => {
      const order = await newOrder(1500);
      sslRoutes({});
      const payment = (await checkout(order.id, 'SSLCOMMERZ')).body.data.payment;
      sslRoutes({ status: 'VALID', tran_id: 'TPOTHER', amount: '1500.00', currency_type: 'BDT' });
      await request(app).post(`${api}/payments/sslcommerz/success`).type('form').send({ tran_id: payment.txnId, val_id: 'VAL2' });
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('FAILED');
      sslRoutes({ status: 'VALID', tran_id: payment.txnId, amount: '15.00', currency_type: 'BDT' });
      await request(app).post(`${api}/payments/sslcommerz/success`).type('form').send({ tran_id: payment.txnId, val_id: 'VAL3' });
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('FAILED');
    });

    it('a forged cancel post cannot hide a real payment that arrives by IPN', async () => {
      const order = await newOrder(1500);
      sslRoutes({});
      const payment = (await checkout(order.id, 'SSLCOMMERZ')).body.data.payment;
      const cancel = await request(app).post(`${api}/payments/sslcommerz/cancel`).type('form').send({ tran_id: payment.txnId });
      expect(cancel.headers.location).toContain('status=cancelled');
      sslRoutes({ status: 'VALIDATED', tran_id: payment.txnId, amount: '1500.00', currency_type: 'BDT', bank_tran_id: 'BANK8' });
      const ipn = await request(app).post(`${api}/payments/sslcommerz/ipn`).type('form').send({ tran_id: payment.txnId, val_id: 'VAL4' });
      expect(ipn.status).toBe(200);
      expect((await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } })).status).toBe('PAID');
    });

    it('marks the payment failed when the session cannot start', async () => {
      const order = await newOrder();
      routes = [['/gwprocess/v4/api.php', () => ({ status: 'FAILED', failedreason: 'Store Credential Error' })]];
      const res = await checkout(order.id, 'SSLCOMMERZ');
      expect(res.status).toBe(502);
      expect(res.body.errorCode).toBe('GATEWAY_ERROR');
      const stored = await prisma.payment.findFirstOrThrow({ where: { refId: order.id } });
      expect(stored.status).toBe('FAILED');
    });
  });

  it('refuses to pay the same order twice across gateways', async () => {
    const order = await newOrder();
    const demo = await checkout(order.id, 'DEMO');
    expect(demo.status).toBe(201);
    expect(demo.body.data.payment.status).toBe('PAID');
    const again = await checkout(order.id, 'BKASH');
    expect(again.status).toBe(409);
    expect(again.body.errorCode).toBe('ALREADY_PAID');
  });
});
