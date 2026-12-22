import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { env } from '../../src/config/env';

const api = '/api/v1';
const login = async (email: string, password: string) =>
  (await request(app).post(`${api}/auth/login`).send({ email, password })).body.data.accessToken as string;
const day = (n: number) => new Date(Date.now() + 6 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
const propose = (body: object, key = env.INTERNAL_API_KEY) => request(app).post(`${api}/chat-actions/propose`).set('x-internal-key', key).send(body);

describe('assistant bookings need the traveller to confirm', () => {
  let tourist = '';
  let other = '';
  let admin = '';
  let userId = '';
  let tripId = '';
  let freeSeats: string[] = [];
  let roomId = '';
  const actionIds: string[] = [];
  const ticketIds: string[] = [];
  const bookingIds: string[] = [];

  beforeAll(async () => {
    [tourist, other, admin] = await Promise.all([login('tourist@tourplan.bd', 'Tourist@123'), login('hotel@tourplan.bd', 'Vendor@123'), login('admin@tourplan.bd', 'Admin@12345')]);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'tourist@tourplan.bd' } });
    userId = user.id;
    const trip = await prisma.busTrip.findFirstOrThrow({ where: { deletedAt: null, status: 'SCHEDULED', departureAt: { gt: new Date(Date.now() + 2 * 86_400_000) } }, orderBy: { departureAt: 'desc' } });
    tripId = trip.id;
    const seats = (await request(app).get(`${api}/bus-trips/${tripId}/seats`)).body.data.layout.flat() as { seatNo: string; booked: boolean }[];
    freeSeats = seats.filter((s) => !s.booked).map((s) => s.seatNo).slice(-2);
    roomId = (await prisma.room.findFirstOrThrow({ where: { deletedAt: null, totalUnits: { gte: 5 }, hotel: { status: 'APPROVED' } } })).id;
  });

  afterAll(async () => {
    for (const id of ticketIds) {
      await prisma.busTicketSeat.deleteMany({ where: { ticketId: id } });
      await prisma.busTicket.deleteMany({ where: { id } });
    }
    await prisma.hotelBooking.deleteMany({ where: { id: { in: bookingIds } } });
    await prisma.chatAction.deleteMany({ where: { id: { in: actionIds } } });
    await prisma.notification.deleteMany({ where: { userId, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } } });
  });

  it('rejects a proposal without the internal key', async () => {
    const res = await propose({ kind: 'BUS_TICKET', userId, tripId, seats: freeSeats }, 'wrong-key-wrong-key');
    expect(res.status).toBe(401);
  });

  it('a bus proposal books nothing until confirmed', async () => {
    const before = await prisma.busTicketSeat.count({ where: { tripId } });
    const res = await propose({ kind: 'BUS_TICKET', userId, tripId, seats: freeSeats, phone: '01711000001' });
    expect(res.status).toBe(201);
    const card = res.body.data;
    actionIds.push(card.id);
    expect(card).toMatchObject({ type: 'action', kind: 'BUS_TICKET', status: 'PENDING' });
    expect(card.total).toBeGreaterThan(0);
    expect(await prisma.busTicketSeat.count({ where: { tripId } })).toBe(before);

    // someone else cannot confirm it
    expect((await request(app).patch(`${api}/chat-actions/${card.id}/confirm`).set('Authorization', `Bearer ${other}`)).status).toBe(404);
    expect((await request(app).patch(`${api}/chat-actions/${card.id}/confirm`)).status).toBe(401);

    const ok = await request(app).patch(`${api}/chat-actions/${card.id}/confirm`).set('Authorization', `Bearer ${tourist}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe('CONFIRMED');
    expect(ok.body.data.href).toBe('/account');
    const action = await prisma.chatAction.findUniqueOrThrow({ where: { id: card.id } });
    ticketIds.push(action.resultId!);
    expect(await prisma.busTicketSeat.count({ where: { tripId } })).toBe(before + freeSeats.length);

    // a second click does not book twice
    expect((await request(app).patch(`${api}/chat-actions/${card.id}/confirm`).set('Authorization', `Bearer ${tourist}`)).status).toBe(409);
  });

  it('refuses seats that are already taken', async () => {
    const res = await propose({ kind: 'BUS_TICKET', userId, tripId, seats: freeSeats, phone: '01711000001' });
    expect(res.status).toBe(409);
    expect(res.body.errorCode).toBe('SEAT_TAKEN');
  });

  it('a hotel proposal can be cancelled and then not confirmed', async () => {
    const res = await propose({ kind: 'HOTEL_BOOKING', userId, roomId, checkIn: day(20), checkOut: day(22), units: 1, guests: 2 });
    expect(res.status).toBe(201);
    actionIds.push(res.body.data.id);
    expect(res.body.data.summary.nights).toBe(2);
    const cancel = await request(app).patch(`${api}/chat-actions/${res.body.data.id}/cancel`).set('Authorization', `Bearer ${tourist}`);
    expect(cancel.body.data.status).toBe('CANCELLED');
    expect((await request(app).patch(`${api}/chat-actions/${res.body.data.id}/confirm`).set('Authorization', `Bearer ${tourist}`)).status).toBe(409);
    expect(await prisma.hotelBooking.count({ where: { roomId, checkIn: new Date(`${day(20)}T00:00:00.000Z`), userId } })).toBe(0);
  });

  it('a hotel proposal books the room after confirmation', async () => {
    const res = await propose({ kind: 'HOTEL_BOOKING', userId, roomId, checkIn: day(24), checkOut: day(25), units: 1, guests: 2 });
    actionIds.push(res.body.data.id);
    const ok = await request(app).patch(`${api}/chat-actions/${res.body.data.id}/confirm`).set('Authorization', `Bearer ${tourist}`);
    expect(ok.status).toBe(200);
    bookingIds.push((await prisma.chatAction.findUniqueOrThrow({ where: { id: res.body.data.id } })).resultId!);
  });

  it('expired proposals cannot be confirmed', async () => {
    const res = await propose({ kind: 'HOTEL_BOOKING', userId, roomId, checkIn: day(26), checkOut: day(27), units: 1, guests: 1 });
    actionIds.push(res.body.data.id);
    await prisma.chatAction.update({ where: { id: res.body.data.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const late = await request(app).patch(`${api}/chat-actions/${res.body.data.id}/confirm`).set('Authorization', `Bearer ${tourist}`);
    expect(late.status).toBe(409);
    expect(late.body.errorCode).toBe('ACTION_EXPIRED');
  });

  it('validates proposals and needs a real user', async () => {
    expect((await propose({ kind: 'HOTEL_BOOKING', userId, roomId, checkIn: 'soon' })).status).toBe(400);
    expect((await propose({ kind: 'HOTEL_BOOKING', userId: 'nobody', roomId, checkIn: day(30), checkOut: day(31), guests: 1 })).status).toBe(401);
  });

  it('admin can list, non-admin cannot', async () => {
    expect((await request(app).get(`${api}/chat-actions`).set('Authorization', `Bearer ${tourist}`)).status).toBe(403);
    const res = await request(app).get(`${api}/chat-actions?limit=5`).set('Authorization', `Bearer ${admin}`);
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBeGreaterThan(0);
  });
});
