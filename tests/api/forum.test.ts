import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/config/prisma';

const login = async (email: string, password: string) =>
  (await request(app).post('/api/v1/auth/login').send({ email, password })).body.data.accessToken as string;
const ymd = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe('forum', () => {
  let tourist = '';
  let arif = '';
  let sadia = '';
  let admin = '';
  let hotelier = '';
  const created: string[] = [];

  const post = (token: string, body: object) => request(app).post('/api/v1/forum-topics').set('authorization', `Bearer ${token}`).send(body);

  beforeAll(async () => {
    [tourist, arif, sadia, admin, hotelier] = await Promise.all([
      login('tourist@tourplan.bd', 'Tourist@123'),
      login('arif@tourplan.bd', 'Tourist@123'),
      login('sadia@tourplan.bd', 'Tourist@123'),
      login('admin@tourplan.bd', 'Admin@12345'),
      login('hotel@tourplan.bd', 'Vendor@123'),
    ]);
  });

  afterAll(async () => {
    await prisma.forumMember.deleteMany({ where: { topicId: { in: created } } });
    await prisma.forumReply.deleteMany({ where: { topicId: { in: created } } });
    await prisma.notification.deleteMany({ where: { href: { in: created.map((id) => `/forum/${id}`) } } });
    await prisma.forumTopic.deleteMany({ where: { id: { in: created } } });
  });

  it('lists topics publicly, pinned first', async () => {
    const res = await request(app).get('/api/v1/forum-topics');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].isPinned).toBe(true);
  });

  it('needs a login to ask', async () => {
    expect((await request(app).post('/api/v1/forum-topics').send({ title: 'Hello there', body: 'A question body' })).status).toBe(401);
  });

  it('validates a trip: start date and spots are required, end after start', async () => {
    const res = await post(tourist, { kind: 'TRIP', title: 'Trip without dates', body: 'Let us go somewhere nice.' });
    expect(res.status).toBe(400);
    const paths = (res.body.errors as { path: string }[]).map((e) => e.path);
    expect(paths.join(' ')).toMatch(/startDate/);
    const backwards = await post(tourist, { kind: 'TRIP', title: 'Backwards trip', body: 'Dates are the wrong way.', startDate: ymd(10), endDate: ymd(8), spots: 2 });
    expect(backwards.status).toBe(400);
  });

  it('asks a question, replies, and the topic counts the reply', async () => {
    const q = await post(tourist, { title: 'Is Kuakata good in July?', body: 'Thinking about the monsoon season.' });
    expect(q.status).toBe(201);
    created.push(q.body.data.id);
    const r = await request(app).post('/api/v1/forum-replies').set('authorization', `Bearer ${arif}`).send({ topicId: q.body.data.id, body: 'Rough sea, but very green.' });
    expect(r.status).toBe(201);
    const detail = await request(app).get(`/api/v1/forum-topics/${q.body.data.id}`);
    expect(detail.body.data.replyCount).toBe(1);
    expect(detail.body.data.replies).toHaveLength(1);
  });

  it('only the author or an admin can edit a topic', async () => {
    const id = created[0]!;
    const other = await request(app).patch(`/api/v1/forum-topics/${id}`).set('authorization', `Bearer ${arif}`).send({ title: 'Changed by someone else' });
    expect(other.status).toBe(403);
    const mine = await request(app).patch(`/api/v1/forum-topics/${id}`).set('authorization', `Bearer ${tourist}`).send({ title: 'Is Kuakata worth it in July?' });
    expect(mine.status).toBe(200);
    const pin = await request(app).patch(`/api/v1/forum-topics/${id}`).set('authorization', `Bearer ${tourist}`).send({ isPinned: true });
    expect(pin.status).toBe(403);
  });

  it('a closed topic takes no replies', async () => {
    const id = created[0]!;
    await request(app).patch(`/api/v1/forum-topics/${id}`).set('authorization', `Bearer ${tourist}`).send({ status: 'CLOSED' });
    const r = await request(app).post('/api/v1/forum-replies').set('authorization', `Bearer ${arif}`).send({ topicId: id, body: 'Too late?' });
    expect(r.status).toBe(422);
    expect(r.body.errorCode).toBe('TOPIC_CLOSED');
  });

  it('a trip fills up: two people race for the last spot, exactly one gets it', async () => {
    const trip = await post(tourist, { kind: 'TRIP', title: 'Bandarban hike next month', body: 'Nilgiri and Boga Lake, sharing a jeep.', startDate: ymd(20), endDate: ymd(22), spots: 1, budgetPerPerson: 7000 });
    expect(trip.status).toBe(201);
    const id = trip.body.data.id as string;
    created.push(id);

    const own = await request(app).post(`/api/v1/forum-topics/${id}/join`).set('authorization', `Bearer ${tourist}`);
    expect(own.body.errorCode).toBe('OWN_TRIP');

    const results = await Promise.all([arif, sadia, hotelier].map((t) => request(app).post(`/api/v1/forum-topics/${id}/join`).set('authorization', `Bearer ${t}`)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409).every((r) => r.body.errorCode === 'TRIP_FULL')).toBe(true);

    const detail = await request(app).get(`/api/v1/forum-topics/${id}`);
    expect(detail.body.data.memberCount).toBe(1);
    expect(detail.body.data.members).toHaveLength(1);
  });

  it('leaving frees the spot', async () => {
    const id = created[1]!;
    const detail = await request(app).get(`/api/v1/forum-topics/${id}`);
    const joinedEmail = detail.body.data.members[0].user.name as string;
    const token = joinedEmail.startsWith('Arif') ? arif : joinedEmail.startsWith('Sadia') ? sadia : hotelier;
    expect((await request(app).delete(`/api/v1/forum-topics/${id}/join`).set('authorization', `Bearer ${token}`)).status).toBe(200);
    expect((await request(app).delete(`/api/v1/forum-topics/${id}/join`).set('authorization', `Bearer ${token}`)).status).toBe(404);
    const after = await request(app).get(`/api/v1/forum-topics/${id}`);
    expect(after.body.data.memberCount).toBe(0);
  });

  it('shares a story; stories are listed by kind and cannot be joined', async () => {
    const story = await post(arif, { kind: 'STORY', title: 'A day at Ratargul', body: 'We rowed through the swamp forest at dawn.', startDate: ymd(1), spots: 3 });
    expect(story.status).toBe(201);
    created.push(story.body.data.id);
    expect(story.body.data.spots).toBeNull();
    const list = await request(app).get('/api/v1/forum-topics?kind=STORY&limit=100');
    expect((list.body.data as { kind: string }[]).every((t) => t.kind === 'STORY')).toBe(true);
    const join = await request(app).post(`/api/v1/forum-topics/${story.body.data.id}/join`).set('authorization', `Bearer ${tourist}`);
    expect(join.body.errorCode).toBe('NOT_A_TRIP');
  });

  it('admin hides a topic; the public no longer sees it, non-admins cannot hide', async () => {
    const id = created[1]!;
    expect((await request(app).patch(`/api/v1/forum-topics/${id}/status`).set('authorization', `Bearer ${arif}`).send({ status: 'HIDDEN' })).status).toBe(403);
    expect((await request(app).patch(`/api/v1/forum-topics/${id}/status`).set('authorization', `Bearer ${admin}`).send({ status: 'HIDDEN' })).status).toBe(200);
    expect((await request(app).get(`/api/v1/forum-topics/${id}`)).status).toBe(404);
    const list = await request(app).get('/api/v1/forum-topics?status=HIDDEN&limit=100');
    expect((list.body.data as { id: string }[]).some((t) => t.id === id)).toBe(false);
    const adminList = await request(app).get('/api/v1/forum-topics?scope=admin&status=HIDDEN').set('authorization', `Bearer ${admin}`);
    expect((adminList.body.data as { id: string }[]).some((t) => t.id === id)).toBe(true);
  });

  it('delete is soft and returns 404 afterwards', async () => {
    const id = created[0]!;
    expect((await request(app).delete(`/api/v1/forum-topics/${id}`).set('authorization', `Bearer ${tourist}`)).status).toBe(200);
    expect((await request(app).get(`/api/v1/forum-topics/${id}`)).status).toBe(404);
    expect(await prisma.forumTopic.count({ where: { id, deletedAt: { not: null } } })).toBe(1);
  });
});
