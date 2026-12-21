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

// Retailer confirms delivery
router.post('/', authenticate, async (req, res) => {
  const { shipment_id, batch_id, remarks } = req.body;

  let targetShipmentId = shipment_id;

  // If batch_id passed instead of shipment_id, find the shipment
  if (!targetShipmentId && batch_id) {
    const { data: b } = await supabase
      .from('food_batches')
      .select('id')
      .eq('batch_id', batch_id)
      .single();
    if (b) {
      const { data: s } = await supabase
        .from('shipments')
        .select('id')
        .eq('batch_id', b.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (s) targetShipmentId = s.id;
    }
  }

  if (!targetShipmentId) return res.status(400).json({ error: 'shipment_id or valid batch_id required' });

  // Update shipment status to DELIVERED and set actual_delivery timestamp
  const { data: upd, error: updErr } = await supabase
    .from('shipments')
    .update({ status: 'DELIVERED', actual_delivery: new Date().toISOString() })
    .eq('id', targetShipmentId)
    .select();
  if (updErr) return res.status(500).json({ error: updErr.message });

  // Insert delivery confirmation record
  const { data: confirm, error: confErr } = await supabase
    .from('delivery_confirmations')
    .upsert({
      shipment_id: targetShipmentId,
      retailer_id: req.user.id,
      confirmed_at: new Date().toISOString(),
      remarks: remarks || 'Confirmed delivery and received inventory in good condition.',
    }, { onConflict: 'shipment_id' })
    .select();

  if (confErr) return res.status(500).json({ error: confErr.message });

  // Add final checkpoint
  await supabase.from('shipment_checkpoints').insert({
    shipment_id: targetShipmentId,
    location: 'Chennai Fresh Mart',
    status_update: 'Delivered',
    notes: remarks || 'Received at store by retailer.',
  });

  res.status(201).json({ shipment: upd?.[0], confirmation: confirm?.[0] });
});

// List delivery confirmations
router.get('/', authenticate, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('delivery_confirmations')
      .select('*, shipments(*, food_batches(*, products(*)))')
      .order('confirmed_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ confirmations: data || [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
