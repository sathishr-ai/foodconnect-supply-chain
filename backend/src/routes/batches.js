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

const requireRole = (roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};

// Public traceability lookup (no auth required)
router.get('/trace/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const { data: batch, error } = await supabase
      .from('food_batches')
      .select('*, products(*), qr_codes(*), shipments(*, shipment_checkpoints(*)), quality_reports(*)')
      .eq('batch_id', batchId)
      .single();

    if (error || !batch) return res.status(404).json({ error: 'Batch not found' });
    res.json({ batch });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new food batch (Supplier or Admin)
router.post('/', authenticate, requireRole(['SUPPLIER', 'ADMIN']), async (req, res) => {
  const { product_id, quantity, unit, harvest_date, expiry_date, source_farm, source_location } = req.body;
  if (!product_id || !quantity || !unit) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const prefix = 'FC-' + (source_farm ? source_farm.slice(0, 3).toUpperCase() : 'PRD') + '-2026-';
  const batchId = `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;

  const { data, error } = await supabase.from('food_batches').insert({
    batch_id: batchId,
    product_id,
    supplier_id: req.user.id,
    quantity,
    unit,
    harvest_date: harvest_date || new Date().toISOString().split('T')[0],
    expiry_date: expiry_date || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    source_farm: source_farm || 'Green Valley Farm',
    source_location: source_location || 'Coimbatore, Tamil Nadu',
  }).select();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ batch: data[0] });
});

// Get batch details
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('food_batches')
    .select('*, products(*), qr_codes(*), shipments(*, shipment_checkpoints(*)), quality_reports(*)')
    .eq('batch_id', id)
    .single();

  if (error) {
    // try by internal uuid
    const { data: dataUuid, error: errUuid } = await supabase
      .from('food_batches')
      .select('*, products(*), qr_codes(*), shipments(*, shipment_checkpoints(*)), quality_reports(*)')
      .eq('id', id)
      .single();
    if (errUuid) return res.status(404).json({ error: 'Batch not found' });
    return res.json({ batch: dataUuid });
  }

  res.json({ batch: data });
});

// List batches for authenticated users
router.get('/', authenticate, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('food_batches')
      .select('*, products(*), qr_codes(*), shipments(*, shipment_checkpoints(*)), quality_reports(*)')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ batches: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
