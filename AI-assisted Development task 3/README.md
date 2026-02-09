# Orders Management API (Pagination + Filtering)

REST API for managing orders with pagination and filtering.  
Tech stack: **Node.js, Express, SQLite, Prisma, Jest, Supertest**.

## Features
- `POST /orders` — create an order
- `GET /orders` — list orders with:
  - pagination (`page`, `limit`)
  - filtering (`status`, `minAmount/maxAmount`, `startDate/endDate`)
- SQLite database via Prisma
- Seed 50 sample orders
- 12+ automated tests and coverage report

## Setup

### 1) Install
```bash
npm install
cp .env.example .env
npx prisma generate
npm run db:push
npm run db:seed
```

### 2) Run API
```bash
npm run dev
# http://localhost:3000
```

### 3) Run tests (with coverage)
> Initialize test DB once:
```bash
DATABASE_URL="file:./test.db" npx prisma db push
```

Run tests:
```bash
npm test
```

## API

### Health
GET `/health`
Response:
```json
{ "ok": true }
```

### Create Order
POST `/orders`
Body:
```json
{
  "customer": "John Doe",
  "status": "PAID",
  "amount": 199.99
}
```
Response: `201 Created` with created order.

### List Orders
GET `/orders?page=1&limit=10&status=PAID&minAmount=10&maxAmount=200&startDate=2026-01-01T00:00:00.000Z&endDate=2026-02-01T00:00:00.000Z`

Response:
```json
{
  "items": [ ... ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

## Notes on Security
- Validation uses **Zod** (reject invalid params)
- Pagination limit capped at **100**
- Filters are built as Prisma `where` conditions (no raw SQL)
