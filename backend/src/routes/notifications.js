import express from 'express';
import { supabase } from '../supabase.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Auth middleware (reuse)
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Create a notification for a user
router.post('/', authenticate, async (req, res) => {
  const { userId, type, payload } = req.body;
  if (!userId || !type) return res.status(400).json({ error: 'userId and type required' });
  const { data, error } = await supabase.from('notifications').insert({
    user_id: userId,
    type,
    payload: payload || {},
  });
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ notification: data[0] });
});

// List notifications for the logged‑in user (optionally filter by unread)
router.get('/', authenticate, async (req, res) => {
  const { unread } = req.query;
  let query = supabase.from('notifications').select('*').eq('user_id', req.user.id);
  if (unread === 'true') query = query.eq('is_read', false);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ notifications: data });
});

// Mark a notification as read
router.patch('/:id/read', authenticate, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', req.user.id)
    .select();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ notification: data[0] });
});

export default router;
