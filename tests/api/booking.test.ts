import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { dhakaToday } from '../../src/utils/date';

const api = '/api/v1';
const login = async (email: string, password: string) =>
  (await request(app).post(`${api}/auth/login`).send({ email, password })).body.data.accessToken as string;
const day = (n: number) => new Date(Date.now() + 6 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const as = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('booking edge cases', () => {
  let tourist = '';
  let userId = '';
  const bookings: string[] = [];
  const tickets: string[] = [];
  const orders: string[] = [];
  const dishes: string[] = [];

  beforeAll(async () => {
    tourist = await login('tourist@tourplan.bd', 'Tourist@123');
    userId = (await prisma.user.findUniqueOrThrow({ where: { email: 'tourist@tourplan.bd' } })).id;
  });

  afterAll(async () => {
    await prisma.hotelBooking.deleteMany({ where: { id: { in: bookings } } });
    await prisma.busTicketSeat.deleteMany({ where: { ticketId: { in: tickets } } });
    await prisma.busTicket.deleteMany({ where: { id: { in: tickets } } });
    await prisma.foodOrder.deleteMany({ where: { id: { in: orders } } });
    await prisma.dish.deleteMany({ where: { id: { in: dishes } } });
    await prisma.notification.deleteMany({ where: { userId, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  });

  describe('hotel', () => {
    let roomId = '';
    let capacity = 0;
    beforeAll(async () => {
      // a room with a single unit so a second booking must overlap
      const room = await prisma.room.findFirstOrThrow({ where: { deletedAt: null, totalUnits: 1, hotel: { status: 'APPROVED' } } }).catch(async () => {
        const r = await prisma.room.findFirstOrThrow({ where: { deletedAt: null, hotel: { status: 'APPROVED' } } });
        return r;
      });
      roomId = room.id;
      capacity = room.capacity;
    });

    it('rejects check-out on or before check-in (400)', async () => {
      const res = await request(app).post(`${api}/hotel-bookings`).set(as(tourist)).send({ roomId, checkIn: day(40), checkOut: day(40), guests: 1 });
      expect(res.status).toBe(400);
    });

    it('rejects more guests than the room fits (422)', async () => {
      const res = await request(app).post(`${api}/hotel-bookings`).set(as(tourist)).send({ roomId, checkIn: day(40), checkOut: day(41), units: 1, guests: capacity + 1 });
      expect(res.status).toBe(422);
    });

    it('books, then refuses an overlapping stay once every unit is taken (409)', async () => {
      const room = await prisma.room.findUniqueOrThrow({ where: { id: roomId } });
      const first = await request(app).post(`${api}/hotel-bookings`).set(as(tourist)).send({ roomId, checkIn: day(42), checkOut: day(44), units: room.totalUnits, guests: 1 });
      expect(first.status).toBe(201);
      bookings.push(first.body.data.id);
      const clash = await request(app).post(`${api}/hotel-bookings`).set(as(tourist)).send({ roomId, checkIn: day(43), checkOut: day(45), units: 1, guests: 1 });
      expect(clash.status).toBe(409);
    });

    it('needs a login (401)', async () => {
      expect((await request(app).post(`${api}/hotel-bookings`).send({ roomId, checkIn: day(50), checkOut: day(51), guests: 1 })).status).toBe(401);
    });
  });

  describe('bus', () => {
    it('two parallel bookings of one seat: exactly one wins', async () => {
      const trip = await prisma.busTrip.findFirstOrThrow({ where: { deletedAt: null, status: 'SCHEDULED', departureAt: { gt: new Date(Date.now() + 3 * 86_400_000) } }, orderBy: { departureAt: 'asc' } });
      const layout = (await request(app).get(`${api}/bus-trips/${trip.id}/seats`)).body.data.layout.flat() as { seatNo: string; booked: boolean }[];
      const seat = layout.find((s) => !s.booked)!.seatNo;
      const body = { tripId: trip.id, seats: [seat], passengerName: 'Test Rider', phone: '01711000002' };
      const [a, b] = await Promise.all([
        request(app).post(`${api}/bus-tickets`).set(as(tourist)).send(body),
        request(app).post(`${api}/bus-tickets`).set(as(tourist)).send(body),
      ]);
      const codes = [a.status, b.status].sort();
      expect(codes).toEqual([201, 409]);
      tickets.push((a.status === 201 ? a : b).body.data.id);
    });
  });

  describe('home food', () => {
    let kitchenId = '';
    beforeAll(async () => {
      const kitchen = await prisma.homeKitchen.findFirstOrThrow({ where: { deletedAt: null, status: 'APPROVED' } });
      kitchenId = kitchen.id;
      const today = dhakaToday();
      const yesterday = new Date(today.getTime() - 86_400_000);
      const mk = (name: string, date: Date, maxPortions: number, soldPortions: number) =>
        prisma.dish.create({ data: { kitchenId, ownerId: kitchen.ownerId, name: { en: name, bn: name }, price: 150, date, maxPortions, soldPortions } });
      const [todayDish, oldDish, soldOut] = await Promise.all([mk('Test khichuri', today, 5, 0), mk('Test old curry', yesterday, 5, 0), mk('Test sold out', today, 2, 2)]);
      dishes.push(todayDish.id, oldDish.id, soldOut.id);
    });
    const order = (items: { itemId: string; qty: number }[]) =>
      request(app).post(`${api}/food-orders`).set(as(tourist)).send({ vendorType: 'HOME_KITCHEN', vendorId: kitchenId, items, deliveryAddress: 'Kolatoli Road, Cox\'s Bazar', phone: '01711000003' });

    it("refuses a dish that is not cooked today (422)", async () => {
      const res = await order([{ itemId: dishes[1]!, qty: 1 }]);
      expect(res.status).toBe(422);
      expect(res.body.errorCode).toBe('NOT_ON_TODAYS_MENU');
    });

    it('refuses a sold out dish (409)', async () => {
      const res = await order([{ itemId: dishes[2]!, qty: 1 }]);
      expect(res.status).toBe(409);
      expect(res.body.errorCode).toBe('SOLD_OUT');
    });

    it('refuses a cart from two kitchens (400)', async () => {
      const other = await prisma.dish.findFirst({ where: { kitchenId: { not: kitchenId }, deletedAt: null } });
      if (!other) return;
      const res = await order([{ itemId: dishes[0]!, qty: 1 }, { itemId: other.id, qty: 1 }]);
      expect(res.status).toBe(400);
    });

    it('orders a dish cooked today and counts the portions', async () => {
      const res = await order([{ itemId: dishes[0]!, qty: 2 }]);
      expect(res.status).toBe(201);
      orders.push(res.body.data.id);
      expect((await prisma.dish.findUniqueOrThrow({ where: { id: dishes[0]! } })).soldPortions).toBe(2);
    });
  });
});
