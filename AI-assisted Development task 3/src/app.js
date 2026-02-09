require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const ordersRouter = require('./routes/orders');

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(cors());
app.use(helmet());
app.use(morgan(process.env.NODE_ENV === 'test' ? 'tiny' : 'dev'));

app.get('/health', (req, res) => res.json({ ok: true }));

app.use('/orders', ordersRouter);

// Centralized error handler
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(status).json({ error: message });
});

module.exports = app;
