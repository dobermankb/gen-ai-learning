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
GET `/orders`

**Query parameters**

| Param      | Type   | Default | Description                                      |
|------------|--------|---------|--------------------------------------------------|
| `page`     | number | 1       | Page number (min 1, max offset 10000)           |
| `limit`    | number | 10      | Items per page (1–100)                           |
| `status`   | string | —       | Filter by status: `PENDING`, `PAID`, `SHIPPED`, `CANCELLED`. Comma-separated for multiple |
| `minAmount`| number | —       | Minimum order amount (inclusive)                |
| `maxAmount`| number | —       | Maximum order amount (inclusive); must be ≥ minAmount |
| `startDate`| string | —       | ISO 8601 date; filter orders created on or after |
| `endDate`  | string | —       | ISO 8601 date; filter orders created on or before; must be ≥ startDate |

**Request examples**
```http
GET /orders
GET /orders?page=2&limit=20
GET /orders?status=PAID,SHIPPED
GET /orders?minAmount=50&maxAmount=200&startDate=2026-01-01T00:00:00.000Z&endDate=2026-02-01T00:00:00.000Z
```

**Response 200 OK**
```json
{
  "items": [
    {
      "id": "clx123abc",
      "customer": "John Doe",
      "status": "PAID",
      "amount": 99.50,
      "createdAt": "2026-02-15T10:30:00.000Z"
    }
  ],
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

**Response 400 Bad Request** (validation failed)
```json
{
  "code": "VALIDATION_FAILED",
  "details": [
    { "path": "limit", "message": "Number must be less than or equal to 100" },
    { "path": "_root", "message": "minAmount must be <= maxAmount" }
  ]
}
```

**Response 400 Bad Request** (page offset exceeded)
```json
{
  "code": "PAGE_OUT_OF_RANGE",
  "error": "Page offset exceeds maximum allowed (10000). Use filters to narrow results."
}
```

## Notes on Security
- Validation uses **Zod** (reject invalid params)
- Pagination limit capped at **100**
- Filters are built as Prisma `where` conditions (no raw SQL)
