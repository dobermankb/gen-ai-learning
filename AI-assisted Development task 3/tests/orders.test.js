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

describe('GET /orders pagination + filtering', () => {
  // --- Defaults ---
  test('1. defaults: page=1, limit=10 when no params provided', async () => {
    const res = await request(app).get('/orders');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBe(10);
    expect(res.body.items.length).toBeLessThanOrEqual(10);
    expect(res.body.meta).toMatchObject({ total: expect.any(Number), totalPages: expect.any(Number) });
  });

  // --- Custom page/limit ---
  test('2. custom page and limit', async () => {
    const res = await request(app).get('/orders?page=2&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(2);
    expect(res.body.meta.limit).toBe(5);
    expect(res.body.items.length).toBe(5);
  });

  // --- Limit capped at 100 ---
  test('3. limit=100 is accepted (max boundary)', async () => {
    const res = await request(app).get('/orders?limit=100');
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(100);
    expect(res.body.items.length).toBeLessThanOrEqual(100);
  });

  test('4. limit > 100 is rejected', async () => {
    const res = await request(app).get('/orders?limit=101');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  // --- Filter by status ---
  test('5. filter by single status', async () => {
    const res = await request(app).get('/orders?status=SHIPPED&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every((o) => o.status === 'SHIPPED')).toBe(true);
  });

  test('6. filter by comma-separated status list', async () => {
    const res = await request(app).get('/orders?status=PAID,SHIPPED&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every((o) => ['PAID', 'SHIPPED'].includes(o.status))).toBe(true);
  });

  // --- Filter by amount range ---
  test('7. filter by amount range (minAmount and maxAmount)', async () => {
    const res = await request(app).get('/orders?minAmount=40&maxAmount=60&limit=50');
    expect(res.status).toBe(200);
    expect(res.body.items.every((o) => o.amount >= 40 && o.amount <= 60)).toBe(true);
  });

  // --- Filter by date range ---
  test('8. filter by date range', async () => {
    const start = dayjs().subtract(2, 'day').toDate().toISOString();
    const end = dayjs().add(1, 'day').toDate().toISOString();
    const res = await request(app).get(
      `/orders?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}&limit=50`
    );
    expect(res.status).toBe(200);
    expect(
      res.body.items.every(
        (o) => new Date(o.createdAt) >= new Date(start) && new Date(o.createdAt) <= new Date(end)
      )
    ).toBe(true);
  });

  // --- Combined filters + pagination ---
  test('9. combined filters with pagination', async () => {
    const res = await request(app).get('/orders?status=PAID&minAmount=30&page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBe(5);
    expect(res.body.items.every((o) => o.status === 'PAID' && o.amount >= 30)).toBe(true);
    expect(res.body.items.length).toBeLessThanOrEqual(5);
  });

  // --- Invalid inputs ---
  test('10. invalid status returns 400 VALIDATION_FAILED', async () => {
    const res = await request(app).get('/orders?status=UNKNOWN');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.details.some((d) => d.message.toLowerCase().includes('status'))).toBe(true);
  });

  test('11. invalid amount (reversed min/max) returns 400 VALIDATION_FAILED', async () => {
    const res = await request(app).get('/orders?minAmount=100&maxAmount=10');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.details.some((d) => d.message.includes('minAmount'))).toBe(true);
  });

  test('11b. invalid amount (non-numeric) returns 400 VALIDATION_FAILED', async () => {
    const res = await request(app).get('/orders?minAmount=abc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
  });

  test('12. invalid date (reversed start/end) returns 400 VALIDATION_FAILED', async () => {
    const start = dayjs().add(2, 'day').toDate().toISOString();
    const end = dayjs().subtract(2, 'day').toDate().toISOString();
    const res = await request(app).get(
      `/orders?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`
    );
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.details.some((d) => /startDate|start.*end/i.test(d.message))).toBe(true);
  });

  test('13. invalid page=0 returns 400', async () => {
    const res = await request(app).get('/orders?page=0&limit=10');
    expect(res.status).toBe(400);
  });

  test('14. page offset exceeding max returns 400 PAGE_OUT_OF_RANGE', async () => {
    const res = await request(app).get('/orders?page=1001&limit=10');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('PAGE_OUT_OF_RANGE');
  });

  test('15. page out of bounds returns 200 with empty items and correct metadata', async () => {
    const res = await request(app).get('/orders?page=100&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.meta).toMatchObject({
      page: 100,
      limit: 10,
      total: expect.any(Number),
      totalPages: expect.any(Number),
      hasNext: false,
      hasPrev: true
    });
  });

  test('16. invalid query type: status as number returns 400 VALIDATION_FAILED', async () => {
    const res = await request(app).get('/orders?status=123');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.details).toBeDefined();
  });

  test('17. filters matching no results return 200 with empty items and metadata', async () => {
    const res = await request(app).get('/orders?status=SHIPPED&minAmount=500&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.meta).toMatchObject({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false
    });
  });
});
