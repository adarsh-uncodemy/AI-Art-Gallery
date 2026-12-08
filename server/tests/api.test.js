process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.AI_PROVIDER = 'mock'; // automated tests use the clearly labelled mock adapter
process.env.UPLOAD_DIR = require('path').join(require('os').tmpdir(), 'ai-art-tests');

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod, app, User;
const H = { 'X-Requested-With': 'jest' };
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)]);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  await mongoose.connect(mongod.getUri());
  app = require('../src/app');
  User = require('../src/models/User');
});
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });

async function signup(name) {
  const agent = request.agent(app).set(H);
  const res = await agent.post('/api/auth/register').send({ name, email: `${name}@example.com`, password: 'Password@123' });
  expect(res.status).toBe(201);
  return agent;
}
async function makeArt(agent) {
  const res = await agent.post('/api/generations').send({ prompt: 'a calm blue forest' });
  expect(res.status).toBe(201);
  const pub = await agent.post(`/api/artworks/${res.body.data.artwork.id}/publish`).send({ title: 'Blue forest' });
  expect(pub.status).toBe(200);
  return pub.body.data.artwork.id;
}

describe('authentication', () => {
  test('register, me, logout, protected route', async () => {
    const a = await signup('amy');
    expect((await a.get('/api/auth/me')).body.data.user.email).toBe('amy@example.com');
    expect((await a.post('/api/auth/logout')).status).toBe(200);
    expect((await a.get('/api/auth/me')).status).toBe(401);
  });
  test('duplicate email and wrong password are rejected', async () => {
    await signup('dup');
    const agent = request.agent(app).set(H);
    expect((await agent.post('/api/auth/register').send({ name: 'dup', email: 'dup@example.com', password: 'Password@123' })).status).toBe(409);
    expect((await agent.post('/api/auth/login').send({ email: 'dup@example.com', password: 'wrongpass' })).status).toBe(401);
  });
  test('passwords are stored hashed', async () => {
    const u = await User.findOne({ email: 'dup@example.com' }).select('+passwordHash');
    expect(u.passwordHash).not.toBe('Password@123');
    expect(await bcrypt.compare('Password@123', u.passwordHash)).toBe(true);
  });
  test('requests without the CSRF header are blocked', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
    expect(res.status).toBe(403);
  });
});

describe('generation', () => {
  test('blank and too-long prompts are rejected', async () => {
    const a = await signup('gen1');
    expect((await a.post('/api/generations').send({ prompt: '  ' })).status).toBe(400);
    expect((await a.post('/api/generations').send({ prompt: 'x'.repeat(501) })).status).toBe(400);
  });
  test('valid prompt creates a private draft and history entry', async () => {
    const a = await signup('gen2');
    const res = await a.post('/api/generations').send({ prompt: 'a red dragon', style: 'Anime' });
    expect(res.body.data.generation.status).toBe('succeeded');
    expect(res.body.data.artwork.visibility).toBe('private');
    expect((await a.get('/api/generations')).body.data.items).toHaveLength(1);
  });
  test('guests cannot generate', async () => {
    expect((await request(app).post('/api/generations').set(H).send({ prompt: 'hello' })).status).toBe(401);
  });
});

describe('gallery, social and authorization', () => {
  let owner, other, artId;
  beforeAll(async () => { owner = await signup('owner'); other = await signup('other'); artId = await makeArt(owner); });

  test('private drafts are hidden, published work is public', async () => {
    const draft = await owner.post('/api/generations').send({ prompt: 'secret draft' });
    const list = await request(app).get('/api/artworks');
    expect(list.body.data.items.map((i) => i.id)).toContain(artId);
    expect((await request(app).get(`/api/artworks/${draft.body.data.artwork.id}`)).status).toBe(404);
  });
  test('search, filters and pagination work; bad sort rejected', async () => {
    expect((await request(app).get('/api/artworks?q=blue')).body.data.total).toBeGreaterThan(0);
    expect((await request(app).get('/api/artworks?q=zzzz')).body.data.items).toHaveLength(0);
    expect((await request(app).get('/api/artworks?sort=password')).status).toBe(400);
    expect((await request(app).get('/api/artworks?limit=1&page=1')).body.data.items.length).toBeLessThanOrEqual(1);
  });
  test('user B cannot edit or delete user A artwork', async () => {
    expect((await other.patch(`/api/artworks/${artId}`).send({ title: 'Hacked' })).status).toBe(403);
    expect((await other.delete(`/api/artworks/${artId}`)).status).toBe(403);
  });
  test('like is idempotent', async () => {
    await other.post(`/api/artworks/${artId}/like`).send({ liked: true });
    const again = await other.post(`/api/artworks/${artId}/like`).send({ liked: true });
    expect(again.body.data.likeCount).toBe(1);
    expect((await other.post(`/api/artworks/${artId}/like`).send({ liked: false })).body.data.likeCount).toBe(0);
  });
  test('comments validate and guests cannot comment', async () => {
    expect((await other.post(`/api/artworks/${artId}/comments`).send({ text: '' })).status).toBe(400);
    expect((await other.post(`/api/artworks/${artId}/comments`).send({ text: 'Lovely colours' })).status).toBe(201);
    expect((await request(app).post(`/api/artworks/${artId}/comments`).set(H).send({ text: 'hi' })).status).toBe(401);
  });
  test('upload rejects fake images and accepts real ones', async () => {
    const bad = await other.post('/api/artworks/upload').field('title', 'Fake').attach('image', Buffer.from('not an image at all'), { filename: 'a.png', contentType: 'image/png' });
    expect(bad.status).toBe(400);
    const good = await other.post('/api/artworks/upload').field('title', 'Real pic').attach('image', png, { filename: 'a.png', contentType: 'image/png' });
    expect(good.status).toBe(201);
  });
});

describe('moderation', () => {
  test('non-admin cannot use admin APIs; report reaches queue and admin can hide', async () => {
    const owner = await signup('mod_owner');
    const reporter = await signup('mod_reporter');
    const artId = await makeArt(owner);
    expect((await reporter.get('/api/admin/overview')).status).toBe(403);
    expect((await reporter.post(`/api/artworks/${artId}/report`).send({ reason: 'spam' })).status).toBe(201);
    expect((await reporter.post(`/api/artworks/${artId}/report`).send({ reason: 'spam' })).status).toBe(409);

    await User.create({ name: 'Boss', email: 'boss@example.com', passwordHash: await bcrypt.hash('Admin@12345', 4), role: 'admin' });
    const admin = request.agent(app).set(H);
    await admin.post('/api/auth/login').send({ email: 'boss@example.com', password: 'Admin@12345' });
    const queue = await admin.get('/api/admin/reports?status=open');
    expect(queue.body.data.items.length).toBeGreaterThan(0);
    const reportId = queue.body.data.items[0].id;
    expect((await admin.patch(`/api/admin/reports/${reportId}`).send({ action: 'hide', reason: 'spam' })).status).toBe(200);
    expect((await request(app).get(`/api/artworks/${artId}`)).status).toBe(404);
    expect((await admin.get('/api/admin/overview')).body.data.recentActions.length).toBeGreaterThan(0);
  });
});
