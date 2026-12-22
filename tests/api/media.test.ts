import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import { app } from '../../src/app';
import { env } from '../../src/config/env';

const api = '/api/v1';
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6300010000050001a5f645400000000049454e44ae426082', 'hex');

describe('uploads and the internal key', () => {
  let token = '';
  beforeAll(async () => {
    token = (await request(app).post(`${api}/auth/login`).send({ email: 'hotel@tourplan.bd', password: 'Vendor@123' })).body.data.accessToken;
  });

  it('saves with an extension from the file type, never the user name', async () => {
    const res = await request(app).post(`${api}/media/upload`).set('Authorization', `Bearer ${token}`).attach('files', png, { filename: 'evil.html', contentType: 'image/png' });
    expect(res.status).toBe(201);
    const name: string = res.body.data[0].name;
    expect(name.endsWith('.png')).toBe(true);
    fs.rmSync(path.resolve(process.cwd(), 'uploads', name), { force: true });
  });

  it('rejects other file types', async () => {
    const res = await request(app).post(`${api}/media/upload`).set('Authorization', `Bearer ${token}`).attach('files', Buffer.from('<script>1</script>'), { filename: 'a.html', contentType: 'text/html' });
    expect(res.status).toBe(400);
  });

  it('rejects images over 5 MB and keeps nothing', async () => {
    const before = fs.readdirSync(path.resolve(process.cwd(), 'uploads')).length;
    const big = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024 + 10)]);
    const res = await request(app).post(`${api}/media/upload`).set('Authorization', `Bearer ${token}`).attach('files', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('FILE_TOO_LARGE');
    expect(fs.readdirSync(path.resolve(process.cwd(), 'uploads')).length).toBe(before);
  });

  it('needs login to upload', async () => {
    expect((await request(app).post(`${api}/media/upload`).attach('files', png, { filename: 'a.png', contentType: 'image/png' })).status).toBe(401);
  });

  it('internal routes need the exact key', async () => {
    const r1 = await request(app).post(`${api}/chat-actions/propose`).set('x-internal-key', `${env.INTERNAL_API_KEY}x`).send({});
    const r2 = await request(app).post(`${api}/chat-actions/propose`).send({});
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
  });
});
