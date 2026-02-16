const { z } = require('zod');

const CreateOrderSchema = z.object({
  customer: z.string().min(2).max(100),
  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']),
  amount: z.number().positive().max(100000)
});

const ALLOWED_STATUSES = ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'];

const GetOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),

  status: z.string().optional().transform((s) => {
    if (!s) return undefined;
    const arr = s.split(',').map((x) => x.trim()).filter(Boolean);
    return arr.length ? arr : undefined;
  }).refine(
    (arr) => !arr || arr.every((v) => ALLOWED_STATUSES.includes(v)),
    { message: `status must be one or more of: ${ALLOWED_STATUSES.join(', ')}` }
  ),

  minAmount: z.coerce.number().optional().refine(
    (n) => n === undefined || (!isNaN(n) && n >= 0),
    { message: 'minAmount must be a valid non-negative number' }
  ),
  maxAmount: z.coerce.number().optional().refine(
    (n) => n === undefined || (!isNaN(n) && n >= 0),
    { message: 'maxAmount must be a valid non-negative number' }
  ),

  startDate: z.string().optional().refine(
    (s) => !s || !isNaN(new Date(s).getTime()),
    { message: 'startDate must be a valid date' }
  ),
  endDate: z.string().optional().refine(
    (s) => !s || !isNaN(new Date(s).getTime()),
    { message: 'endDate must be a valid date' }
  )
}).refine(
  (q) => q.minAmount == null || q.maxAmount == null || q.minAmount <= q.maxAmount,
  { message: 'minAmount must be <= maxAmount' }
).refine(
  (q) => !q.startDate || !q.endDate || new Date(q.startDate) <= new Date(q.endDate),
  { message: 'startDate must be <= endDate' }
);

module.exports = { CreateOrderSchema, GetOrdersQuerySchema };
