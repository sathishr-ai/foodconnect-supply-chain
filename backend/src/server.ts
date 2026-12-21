import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '../.env' });

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Supabase client (service role for server-side operations)
export const supabase = createClient(
  process.env.SUPABASE_URL ?? '',
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
);

// Simple health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// ---- Dynamic route imports ----
import authRouter from './routes/auth.js';
import userRouter from './routes/users.js';
import batchRouter from './routes/batches.js';
import shipmentRouter from './routes/shipments.js';
import qualityRouter from './routes/quality.js';
import notificationsRouter from './routes/notifications.js';
import qrRouter from './routes/qrCodes.js';
import deliveryRouter from './routes/delivery.js';
import activityRouter from './routes/activity.js';
import productsRouter from './routes/products.js';

app.use('/api/auth', authRouter);
app.use('/api/users', userRouter);
app.use('/api/batches', batchRouter);
app.use('/api/shipments', shipmentRouter);
app.use('/api/quality', qualityRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/qrcodes', qrRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/activity', activityRouter);
app.use('/api/products', productsRouter);

// ---- Stats endpoint (for dashboard cards) ----
app.get('/api/stats', async (req, res) => {
  try {
    const [
      { count: totalUsers },
      { count: totalBatches },
      { count: totalShipments },
      { count: deliveredShipments },
      { count: delayedShipments },
      { count: pendingQuality },
      { count: totalAlerts },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('food_batches').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('status', 'DELIVERED').then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('status', 'DELAYED').then(r => ({ count: r.count ?? 0 })),
      supabase.from('quality_reports').select('*', { count: 'exact', head: true }).eq('status', 'PENDING_INSPECTION').then(r => ({ count: r.count ?? 0 })),
      supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('is_read', false).then(r => ({ count: r.count ?? 0 })),
    ]);
    res.json({
      totalUsers,
      totalBatches,
      totalShipments,
      deliveredShipments,
      delayedShipments,
      pendingQuality,
      totalAlerts,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.listen(port, () => {
  console.log(`🚀 Server listening on http://localhost:${port}`);
});
