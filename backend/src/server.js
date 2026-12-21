import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { supabase } from './supabase.js';

import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

export { supabase };

// Health check
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

// Routes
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

// Temperature records endpoints
app.get('/api/temperature/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    let targetId = batchId;
    if (batchId.startsWith('FC-')) {
      const { data: b } = await supabase
        .from('food_batches')
        .select('id')
        .eq('batch_id', batchId)
        .single();
      if (b) targetId = b.id;
    }
    const { data, error } = await supabase
      .from('temperature_records')
      .select('*, profiles(name, role)')
      .eq('batch_id', targetId)
      .order('recorded_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ readings: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/temperature', async (req, res) => {
  try {
    const { batch_id, temperature, location, recorded_by } = req.body;
    let targetId = batch_id;
    if (batch_id?.startsWith('FC-')) {
      const { data: b } = await supabase
        .from('food_batches')
        .select('id')
        .eq('batch_id', batch_id)
        .single();
      if (b) targetId = b.id;
    }
    const { data, error } = await supabase.from('temperature_records').insert({
      batch_id: targetId,
      temperature: Number(temperature),
      location: location || 'Transit Checkpoint',
      recorded_by: recorded_by || 'c0000000-0000-0000-0000-000000000003',
    }).select();

    if (error) return res.status(500).json({ error: error.message });
    res.status(201).json({ reading: data?.[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Stats endpoint (for dashboard cards)
app.get('/api/stats', async (_req, res) => {
  try {
    const [
      { count: totalUsers },
      { count: totalBatches },
      { count: totalShipments },
      { count: deliveredShipments },
      { count: inTransitShipments },
      { count: delayedShipments },
      { count: pendingQuality },
      { count: totalAlerts },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('food_batches').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('status', 'DELIVERED').then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('status', 'IN_TRANSIT').then(r => ({ count: r.count ?? 0 })),
      supabase.from('shipments').select('*', { count: 'exact', head: true }).eq('status', 'DELAYED').then(r => ({ count: r.count ?? 0 })),
      supabase.from('quality_reports').select('*', { count: 'exact', head: true }).eq('status', 'NEEDS_INSPECTION').then(r => ({ count: r.count ?? 0 })),
      supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('is_read', false).then(r => ({ count: r.count ?? 0 })),
    ]);
    res.json({
      totalUsers,
      totalBatches,
      totalShipments,
      deliveredShipments,
      inTransitShipments,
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
