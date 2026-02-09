process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = "file:./test.db";

const request = require('supertest');
const { PrismaClient } = require('@prisma/client');
const dayjs = require('dayjs');
const app = require('../src/app');

const prisma = new PrismaClient();

async function seedTestData() {
  await prisma.order.deleteMany();
  const data = [
    { customer: 'A', status: 'PENDING', amount: 50, createdAt: dayjs().subtract(1, 'day').toDate() },
    { customer: 'B', status: 'PAID', amount: 100, createdAt: dayjs().subtract(2, 'day').toDate() },
    { customer: 'C', status: 'SHIPPED', amount: 200, createdAt: dayjs().subtract(3, 'day').toDate() },
    { customer: 'D', status: 'CANCELLED', amount: 10, createdAt: dayjs().subtract(10, 'day').toDate() },
  ];

  for (let i = 0; i < 30; i++) {
    data.push({
      customer: `User${i}`,
      status: i % 2 === 0 ? 'PAID' : 'PENDING',
      amount: 20 + i,
      createdAt: dayjs().subtract(i, 'hour').toDate()
    });
  }

  await prisma.order.createMany({ data });
}

beforeEach(async () => {
  await seedTestData();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Health', () => {
  test('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe('POST /orders', () => {
  test('creates order with valid payload', async () => {
    const res = await request(app).post('/orders').send({
      customer: 'New Customer',
      status: 'PAID',
      amount: 123.45
    });
    expect(res.status).toBe(201);
    expect(res.body.customer).toBe('New Customer');
    expect(res.body.status).toBe('PAID');
  });

  test('rejects invalid status', async () => {
    const res = await request(app).post('/orders').send({
      customer: 'X',
      status: 'UNKNOWN',
      amount: 10
    });
    expect(res.status).toBe(400);
  });

  test('rejects negative amount (edge case)', async () => {
    const res = await request(app).post('/orders').send({
      customer: 'X',
      status: 'PAID',
      amount: -1
    });
    expect(res.status).toBe(400);
  });

  test('rejects missing required fields', async () => {
    const res = await request(app).post('/orders').send({ status: 'PAID' });
    expect(res.status).toBe(400);
  });
});

describe('GET /orders pagination', () => {
  test('default returns page=1 limit=10', async () => {
    const res = await request(app).get('/orders');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBe(10);
    expect(res.body.items.length).toBeLessThanOrEqual(10);
  });

  test('returns requested page/limit', async () => {
    const res = await request(app).get('/orders?page=2&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(2);
    expect(res.body.meta.limit).toBe(5);
    expect(res.body.items.length).toBe(5);
  });

  test('rejects invalid page=0', async () => {
    const res = await request(app).get('/orders?page=0&limit=10');
    expect(res.status).toBe(400);
  });

  test('limit max 100 enforced', async () => {
    const res = await request(app).get('/orders?limit=1000');
    expect(res.status).toBe(400);
  });
});

describe('GET /orders filtering', () => {
  test('filters by status', async () => {
    const res = await request(app).get('/orders?status=SHIPPED&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every(o => o.status === 'SHIPPED')).toBe(true);
  });

  test('filters by amount range', async () => {
    const res = await request(app).get('/orders?minAmount=40&maxAmount=60&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every(o => o.amount >= 40 && o.amount <= 60)).toBe(true);
  });

  test('rejects minAmount > maxAmount (edge case)', async () => {
    const res = await request(app).get('/orders?minAmount=100&maxAmount=10');
    expect(res.status).toBe(400);
  });

  test('filters by date range', async () => {
    const start = dayjs().subtract(2, 'day').toDate().toISOString();
    const end = dayjs().add(1, 'day').toDate().toISOString();
    const res = await request(app).get(`/orders?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}&limit=50`);
    expect(res.status).toBe(200);
    expect(res.body.items.every(o => new Date(o.createdAt) >= new Date(start) && new Date(o.createdAt) <= new Date(end))).toBe(true);
  });

  test('rejects startDate > endDate', async () => {
    const start = dayjs().add(2, 'day').toDate().toISOString();
    const end = dayjs().subtract(2, 'day').toDate().toISOString();
    const res = await request(app).get(`/orders?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`);
    expect(res.status).toBe(400);
  });

  test('combined filters: status + minAmount', async () => {
    const res = await request(app).get('/orders?status=PAID&minAmount=30&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every(o => o.status === 'PAID' && o.amount >= 30)).toBe(true);
  });
});
