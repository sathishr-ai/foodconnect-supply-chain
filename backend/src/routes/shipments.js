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

// Create a shipment – Distributor or Admin
router.post('/', authenticate, requireRole(['DISTRIBUTOR', 'ADMIN']), async (req, res) => {
  const { batch_id, retailer_id, expected_delivery } = req.body;
  if (!batch_id) {
    return res.status(400).json({ error: 'batch_id required' });
  }
  // Find the internal UUID of the batch
  const { data: batch, error: batchErr } = await supabase
    .from('food_batches')
    .select('id')
    .eq('batch_id', batch_id)
    .single();
  if (batchErr || !batch) return res.status(404).json({ error: 'Batch not found' });

  const { data, error } = await supabase.from('shipments').insert({
    batch_id: batch.id,
    distributor_id: req.user.id,
    retailer_id: retailer_id || 'd0000000-0000-0000-0000-000000000004',
    status: 'IN_TRANSIT',
    expected_delivery: expected_delivery || new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
  }).select();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ shipment: data[0] });
});

// Update shipment status – Distributor, Retailer, or Admin
router.patch('/:id/status', authenticate, async (req, res) => {
  const { id } = req.params;
  const { status, location, notes } = req.body;
  if (!status) return res.status(400).json({ error: 'status required' });

  // Update shipment record
  const { data, error } = await supabase
    .from('shipments')
    .update({ status: status.toUpperCase().replace(/\s+/g, '_') })
    .eq('id', id)
    .select();
  if (error) return res.status(500).json({ error: error.message });

  // Add a checkpoint entry if location provided
  if (location) {
    await supabase.from('shipment_checkpoints').insert({
      shipment_id: id,
      location,
      status_update: status,
      notes: notes || '',
    });
  }

  res.json({ shipment: data?.[0] });
});

// Add a checkpoint
router.post('/:id/checkpoint', authenticate, async (req, res) => {
  const { id } = req.params;
  const { location, status_update, notes } = req.body;
  if (!location || !status_update) {
    return res.status(400).json({ error: 'location and status_update required' });
  }
  const { data, error } = await supabase.from('shipment_checkpoints').insert({
    shipment_id: id,
    location,
    status_update,
    notes: notes || '',
  }).select();

  if (error) return res.status(500).json({ error: error.message });

  // Also update shipment status
  await supabase
    .from('shipments')
    .update({ status: status_update.toUpperCase().replace(/\s+/g, '_') })
    .eq('id', id);

  res.status(201).json({ checkpoint: data?.[0] });
});

// Get shipment details
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('shipments')
    .select('*, food_batches(*, products(*)), shipment_checkpoints(*), delivery_confirmations(*)')
    .eq('id', id)
    .single();

  if (error) return res.status(404).json({ error: 'Shipment not found' });
  res.json({ shipment: data });
});

// List shipments
router.get('/', authenticate, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('shipments')
      .select('*, food_batches(*, products(*)), shipment_checkpoints(*), delivery_confirmations(*)')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ shipments: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
