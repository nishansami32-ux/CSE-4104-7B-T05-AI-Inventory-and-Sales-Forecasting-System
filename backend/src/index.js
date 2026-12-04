import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config.js';
import { query } from './db.js';
import { ah } from './utils/async.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';

import authRoutes from './routes/auth.js';
import companyRoutes from './routes/company.js';
import productRoutes from './routes/products.js';
import salesRoutes from './routes/sales.js';
import supplierRoutes from './routes/suppliers.js';
import branchRoutes, { transferRouter } from './routes/branches.js';
import reportRoutes from './routes/reports.js';
import aiRoutes from './routes/ai.js';
import opsRoutes from './routes/ops.js';
import integrationRoutes, { webhookRouter } from './routes/integrations.js';
import jobRoutes from './routes/jobs.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.clientUrls.includes('*') || config.clientUrls.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '2mb' }));
app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));

app.get('/api/health', ah(async (_req, res) => {
  await query('select 1');
  res.json({
    ok: true,
    service: 'veltory-api',
    ai: config.openaiKey ? 'openai' : 'rules-fallback',
    forecastService: config.forecastUrl,
    time: new Date().toISOString(),
  });
}));

app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/transfers', transferRouter);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/ops', opsRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/webhooks', webhookRouter);
app.use('/api/jobs', jobRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`\n  Veltory API  →  http://localhost:${config.port}/api/health`);
  console.log(`  Environment  →  ${config.env}`);
  console.log(`  AI mode      →  ${config.openaiKey ? 'OpenAI connected' : 'rule-based fallback'}\n`);
});
