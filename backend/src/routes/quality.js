import express from 'express';
import { supabase } from '../supabase.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Create a quality report
router.post('/', authenticate, async (req, res) => {
  const { batch_id, temperature, notes, status } = req.body;
  if (!batch_id) return res.status(400).json({ error: 'batch_id required' });

  // Resolve internal batch UUID
  let internalBatchId = batch_id;
  if (!batch_id.includes('-') || batch_id.startsWith('FC-')) {
    const { data: batch } = await supabase
      .from('food_batches')
      .select('id')
      .eq('batch_id', batch_id)
      .single();
    if (batch) internalBatchId = batch.id;
  }

  const { data, error } = await supabase.from('quality_reports').insert({
    batch_id: internalBatchId,
    inspector_id: req.user.id,
    status: status ? status.toUpperCase().replace(/\s+/g, '_') : 'APPROVED',
    temperature: Number(temperature) || 8.0,
    notes: notes || 'Meets recorded quality criteria.',
  }).select();

  if (error) return res.status(500).json({ error: error.message });

  // Also insert into temperature_records if temperature provided
  if (temperature) {
    await supabase.from('temperature_records').insert({
      batch_id: internalBatchId,
      temperature: Number(temperature),
      recorded_by: req.user.id,
      location: 'Inspection Station',
    });
  }

  res.status(201).json({ report: data?.[0] });
});

// List all quality reports
router.get('/', authenticate, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('quality_reports')
      .select('*, food_batches(*, products(*))')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ reports: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List quality reports for a batch
router.get('/batch/:batchId', authenticate, async (req, res) => {
  const { batchId } = req.params;
  const { data: batch } = await supabase
    .from('food_batches')
    .select('id')
    .eq('batch_id', batchId)
    .single();

  const targetId = batch ? batch.id : batchId;
  const { data, error } = await supabase
    .from('quality_reports')
    .select('*')
    .eq('batch_id', targetId)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ reports: data || [] });
});

export default router;
