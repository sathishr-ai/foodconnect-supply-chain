import express from 'express';
import { supabase } from '../supabase.js';
import QRCode from 'qrcode';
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

// Generate QR for a batch
router.post('/', authenticate, async (req, res) => {
  const { batch_id } = req.body;
  if (!batch_id) return res.status(400).json({ error: 'batch_id required' });

  // Resolve internal UUID
  const { data: batch, error: batchErr } = await supabase
    .from('food_batches')
    .select('id, batch_id')
    .eq('batch_id', batch_id)
    .single();
  if (batchErr || !batch) return res.status(404).json({ error: 'Batch not found' });

  const publicUrl = `http://localhost:8443/?batch=${batch.batch_id}`;
  const qrDataUrl = await QRCode.toDataURL(publicUrl);

  const { data, error } = await supabase.from('qr_codes').upsert(
    {
      batch_id: batch.id,
      qr_image_url: qrDataUrl,
    },
    { onConflict: 'batch_id' }
  ).select();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ qr: data?.[0], image: qrDataUrl });
});

// Retrieve QR info for a batch (public or auth)
router.get('/:batchId', async (req, res) => {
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
    .from('qr_codes')
    .select('*')
    .eq('batch_id', targetId)
    .single();

  if (error || !data) {
    // Generate dynamically if missing
    const qrDataUrl = await QRCode.toDataURL(`http://localhost:8443/?batch=${batchId}`);
    return res.json({ qr: { qr_image_url: qrDataUrl } });
  }

  res.json({ qr: data, image: data.qr_image_url });
});

export default router;
