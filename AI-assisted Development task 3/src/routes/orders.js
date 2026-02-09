const express = require('express');
const { CreateOrderSchema, GetOrdersQuerySchema } = require('../validators/orderValidators');
const orderService = require('../services/orderService');

const router = express.Router();

// POST /orders - create new order
router.post('/', async (req, res, next) => {
  try {
    const parsed = CreateOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues.map(i => i.message).join(', ') });
    }

    const created = await orderService.createOrder(parsed.data);
    return res.status(201).json(created);
  } catch (e) {
    return next(e);
  }
});

// GET /orders?page=1&limit=10&status=PAID&minAmount=10&maxAmount=100&startDate=...&endDate=...
router.get('/', async (req, res, next) => {
  try {
    const parsed = GetOrdersQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues.map(i => i.message).join(', ') });
    }

    const result = await orderService.listOrders(parsed.data);
    return res.json(result);
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
