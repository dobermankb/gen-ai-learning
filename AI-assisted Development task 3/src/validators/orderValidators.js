const { z } = require('zod');

const CreateOrderSchema = z.object({
  customer: z.string().min(2).max(100),
  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']),
  amount: z.number().positive().max(100000)
});

const GetOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),

  status: z.enum(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']).optional(),

  minAmount: z.coerce.number().nonnegative().optional(),
  maxAmount: z.coerce.number().nonnegative().optional(),

  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional()
}).refine((q) => {
  if (q.minAmount != null && q.maxAmount != null) return q.minAmount <= q.maxAmount;
  return true;
}, { message: 'minAmount must be <= maxAmount' })
  .refine((q) => {
    if (q.startDate && q.endDate) return new Date(q.startDate) <= new Date(q.endDate);
    return true;
  }, { message: 'startDate must be <= endDate' });

module.exports = { CreateOrderSchema, GetOrdersQuerySchema };
