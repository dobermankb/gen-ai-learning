const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/** Max offset to prevent expensive OFFSET queries on large datasets */
const MAX_SKIP = 10000;

function buildWhere(filters) {
  const where = {};
  if (filters.status?.length) {
    where.status = { in: filters.status };
  }

  if (filters.minAmount != null || filters.maxAmount != null) {
    where.amount = {};
    if (filters.minAmount != null) where.amount.gte = filters.minAmount;
    if (filters.maxAmount != null) where.amount.lte = filters.maxAmount;
  }

  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) where.createdAt.gte = new Date(filters.startDate);
    if (filters.endDate) where.createdAt.lte = new Date(filters.endDate);
  }

  return where;
}

async function createOrder(data) {
  return prisma.order.create({ data });
}

async function listOrders(query) {
  const page = query.page;
  const limit = query.limit;
  const skip = (page - 1) * limit;

  if (skip > MAX_SKIP) {
    const err = new Error('Page offset exceeds maximum allowed (10000). Use filters to narrow results.');
    err.code = 'PAGE_OUT_OF_RANGE';
    err.statusCode = 400;
    throw err;
  }

  const where = buildWhere(query);

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.order.count({ where })
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  };
}

module.exports = { createOrder, listOrders };
