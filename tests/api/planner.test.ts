import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/config/prisma';

const api = '/api/v1';
const login = async (email: string, password: string) =>
  (await request(app).post(`${api}/auth/login`).send({ email, password })).body.data.accessToken as string;
const day = (n: number) => {
  const d = new Date(Date.now() + 6 * 3_600_000 + n * 86_400_000);
  return d.toISOString().slice(0, 10);
};
const body = { origin: 'dhaka', destination: 'coxs-bazar', startDate: day(3), endDate: day(6), travellers: 2, budget: 30000, preferences: ['beach'] };

describe('trip planner, payments, reviews, travel map and notifications', () => {
  let tourist = '';
  let hotelier = '';
  let admin = '';
  let planId = '';
  let ticketId = '';
  let paymentId = '';
  let reviewId = '';
  let bandarbanDistrict = '';

  beforeAll(async () => {
    [tourist, hotelier, admin] = await Promise.all([
      login('tourist@tourplan.bd', 'Tourist@123'),
      login('hotel@tourplan.bd', 'Vendor@123'),
      login('admin@tourplan.bd', 'Admin@12345'),
    ]);
    bandarbanDistrict = (await prisma.destination.findUniqueOrThrow({ where: { slug: 'bandarban' } })).districtId;
  });

  afterAll(async () => {
    const tourist = await prisma.user.findUniqueOrThrow({ where: { email: 'tourist@tourplan.bd' } });
    if (reviewId) await prisma.review.deleteMany({ where: { id: reviewId } });
    await prisma.destination.update({ where: { slug: 'bandarban' }, data: { avgRating: 0, reviewCount: 0 } });
    await prisma.travelMark.deleteMany({ where: { userId: tourist.id, districtId: bandarbanDistrict } });
    if (paymentId) await prisma.payment.deleteMany({ where: { id: paymentId } });
    if (ticketId) {
      await prisma.busTicketSeat.deleteMany({ where: { ticketId } });
      await prisma.busTicket.deleteMany({ where: { id: ticketId } });
    }
    if (planId) await prisma.tourPlan.deleteMany({ where: { id: planId } });
    await prisma.notification.deleteMany({ where: { userId: tourist.id, type: { in: ['PLAN', 'PAYMENT', 'REFUND', 'BOOKING'] }, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  });

  describe('planner', () => {
    it('suggests buses, value-ranked hotels, an itinerary and a budget without login', async () => {
      const res = await request(app).post(`${api}/tour-plans/suggest`).send(body);
      expect(res.status).toBe(200);
      const s = res.body.data;
      expect(s.nights).toBe(3);
      expect(s.itinerary).toHaveLength(4);
      expect(s.outbound.length).toBeGreaterThan(0);
      expect(s.hotels.length).toBeGreaterThan(0);
      expect(s.hotels[0].withinBudget).toBe(true);
      expect(s.breakdown.total).toBe(s.breakdown.transport + s.breakdown.stay + s.breakdown.food + s.breakdown.activities + s.breakdown.buffer);
    });

    it('rejects bad input', async () => {
      expect((await request(app).post(`${api}/tour-plans/suggest`).send({ ...body, travellers: 0 })).status).toBe(400);
      const same = await request(app).post(`${api}/tour-plans/suggest`).send({ ...body, origin: 'coxs-bazar' });
      expect(same.body.errorCode).toBe('SAME_PLACE');
      const backwards = await request(app).post(`${api}/tour-plans/suggest`).send({ ...body, startDate: day(6), endDate: day(3) });
      expect(backwards.body.errorCode).toBe('INVALID_DATES');
      const past = await request(app).post(`${api}/tour-plans/suggest`).send({ ...body, startDate: day(-2) });
      expect(past.body.errorCode).toBe('INVALID_DATES');
    });

    it('needs a login to save', async () => {
      expect((await request(app).post(`${api}/tour-plans`).send(body)).status).toBe(401);
    });

    it('saves a plan and marks the district as planned', async () => {
      const res = await request(app).post(`${api}/tour-plans`).set('authorization', `Bearer ${tourist}`).send(body);
      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('DRAFT');
      planId = res.body.data.id;
      const map = await request(app).get(`${api}/travel-map/my`).set('authorization', `Bearer ${tourist}`);
      const cox = map.body.data.marks.find((m: { district: { slug: string } }) => m.district.slug === 'coxs-bazar');
      expect(['PLANNED', 'VISITED']).toContain(cox.status);
    });

    it('hides the plan from other users', async () => {
      expect((await request(app).get(`${api}/tour-plans/${planId}`).set('authorization', `Bearer ${hotelier}`)).status).toBe(404);
    });

    it('links a bus ticket to the plan and marks it booked', async () => {
      const plan = (await request(app).get(`${api}/tour-plans/${planId}`).set('authorization', `Bearer ${tourist}`)).body.data;
      const seats = (await request(app).get(`${api}/bus-trips/${plan.outboundTripId}/seats`)).body.data.layout.flat().filter((s: { booked: boolean }) => !s.booked);
      const res = await request(app)
        .post(`${api}/bus-tickets`)
        .set('authorization', `Bearer ${tourist}`)
        .send({ tripId: plan.outboundTripId, seats: [seats[0].seatNo], passengerName: 'Nusrat Jahan', phone: '01711000001', tourPlanId: planId });
      expect(res.status).toBe(201);
      ticketId = res.body.data.id;
      const after = (await request(app).get(`${api}/tour-plans/${planId}`).set('authorization', `Bearer ${tourist}`)).body.data;
      expect(after.status).toBe('BOOKED');
      expect(after.busTickets).toHaveLength(1);
    });

    it("refuses to link a booking to someone else's plan", async () => {
      const res = await request(app)
        .post(`${api}/bus-tickets`)
        .set('authorization', `Bearer ${hotelier}`)
        .send({ tripId: 'x', seats: ['A1'], passengerName: 'Kamal', phone: '01711000002', tourPlanId: planId });
      expect(res.status).toBe(404);
    });

    it('cannot complete a trip that has not started', async () => {
      const res = await request(app).patch(`${api}/tour-plans/${planId}/complete`).set('authorization', `Bearer ${tourist}`);
      expect(res.status).toBe(422);
      expect(res.body.errorCode).toBe('TRIP_NOT_STARTED');
    });
  });

  describe('payments', () => {
    it('pays once per key, replays the same key and refuses paying twice', async () => {
      const pay = (key: string, token = tourist) =>
        request(app).post(`${api}/payments`).set('authorization', `Bearer ${token}`).set('Idempotency-Key', key).send({ purpose: 'BUS_TICKET', refId: ticketId, method: 'BKASH' });
      const key = `test-${Date.now()}`;
      const first = await pay(key);
      expect(first.status).toBe(201);
      expect(first.body.data.status).toBe('PAID');
      paymentId = first.body.data.id;
      const replay = await pay(key);
      expect(replay.status).toBe(200);
      expect(replay.body.data.id).toBe(paymentId);
      expect((await pay(`${key}-2`)).body.errorCode).toBe('ALREADY_PAID');
      expect((await pay(`${key}-3`, hotelier)).status).toBe(404);
    });

    it('refunds automatically when the ticket is cancelled', async () => {
      await request(app).patch(`${api}/bus-tickets/${ticketId}/cancel`).set('authorization', `Bearer ${tourist}`).expect(200);
      const mine = await request(app).get(`${api}/payments/my`).set('authorization', `Bearer ${tourist}`);
      expect(mine.body.data.find((p: { id: string }) => p.id === paymentId).status).toBe('REFUNDED');
    });
  });

  describe('reviews', () => {
    it('only lets travellers who went there review', async () => {
      const q = `targetType=DESTINATION&targetId=${(await prisma.destination.findUniqueOrThrow({ where: { slug: 'bandarban' } })).id}`;
      const before = await request(app).get(`${api}/reviews/eligibility?${q}`).set('authorization', `Bearer ${tourist}`);
      expect(before.body.data).toMatchObject({ eligible: false, reason: 'NO_COMPLETED_VISIT' });
      const targetId = q.split('targetId=')[1]!;
      const denied = await request(app).post(`${api}/reviews`).set('authorization', `Bearer ${tourist}`).send({ targetType: 'DESTINATION', targetId, rating: 5, comment: 'Lovely hills' });
      expect(denied.status).toBe(422);

      await request(app).put(`${api}/travel-map/marks/${bandarbanDistrict}`).set('authorization', `Bearer ${tourist}`).send({ status: 'VISITED' }).expect(200);
      const created = await request(app).post(`${api}/reviews`).set('authorization', `Bearer ${tourist}`).send({ targetType: 'DESTINATION', targetId, rating: 4, comment: 'Lovely hills and clouds' });
      expect(created.status).toBe(201);
      reviewId = created.body.data.id;
      const again = await request(app).post(`${api}/reviews`).set('authorization', `Bearer ${tourist}`).send({ targetType: 'DESTINATION', targetId, rating: 5, comment: 'Again' });
      expect(again.status).toBe(409);

      const list = await request(app).get(`${api}/reviews?${q}`);
      expect(list.body.meta.summary).toMatchObject({ average: 4, count: 1 });
      expect((await prisma.destination.findUniqueOrThrow({ where: { slug: 'bandarban' } })).reviewCount).toBe(1);
    });

    it('lets an admin hide a review, which drops it from the rating', async () => {
      expect((await request(app).patch(`${api}/reviews/${reviewId}/status`).set('authorization', `Bearer ${tourist}`).send({ status: 'HIDDEN' })).status).toBe(403);
      await request(app).patch(`${api}/reviews/${reviewId}/status`).set('authorization', `Bearer ${admin}`).send({ status: 'HIDDEN' }).expect(200);
      expect((await prisma.destination.findUniqueOrThrow({ where: { slug: 'bandarban' } })).reviewCount).toBe(0);
    });
  });

  describe('travel map', () => {
    it('validates marks', async () => {
      expect((await request(app).put(`${api}/travel-map/marks/dhaka`).set('authorization', `Bearer ${tourist}`).send({ status: 'GONE' })).status).toBe(400);
      expect((await request(app).put(`${api}/travel-map/marks/atlantis`).set('authorization', `Bearer ${tourist}`).send({ status: 'VISITED' })).status).toBe(404);
      expect((await request(app).get(`${api}/travel-map/my`)).status).toBe(401);
    });

    it('counts visited districts per division', async () => {
      const res = await request(app).get(`${api}/travel-map/my`).set('authorization', `Bearer ${tourist}`);
      expect(res.body.data.stats.totalDistricts).toBe(64);
      expect(res.body.data.stats.byDivision.reduce((s: number, d: { total: number }) => s + d.total, 0)).toBe(64);
    });
  });

  describe('notifications', () => {
    it('collects booking and payment updates and marks them read', async () => {
      // notifications are written in the background
      await new Promise((r) => setTimeout(r, 300));
      const res = await request(app).get(`${api}/notifications/my`).set('authorization', `Bearer ${tourist}`);
      expect(res.body.meta.unread).toBeGreaterThan(0);
      await request(app).patch(`${api}/notifications/read-all`).set('authorization', `Bearer ${tourist}`).expect(200);
      expect((await request(app).get(`${api}/notifications/my`).set('authorization', `Bearer ${tourist}`)).body.meta.unread).toBe(0);
    });
  });

  it('keeps admin lists away from non-admins', async () => {
    for (const path of ['/tour-plans', '/payments', '/notifications', '/travel-map']) {
      expect((await request(app).get(`${api}${path}`).set('authorization', `Bearer ${tourist}`)).status).toBe(403);
    }
    expect((await request(app).post(`${api}/notifications`).set('authorization', `Bearer ${tourist}`).send({})).status).toBe(403);
    expect((await request(app).get(`${api}/tour-plans?scope=admin`).set('authorization', `Bearer ${admin}`)).status).toBe(200);
  });
});
