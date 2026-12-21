import express from 'express';
import { supabase } from '../supabase.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Auth middleware – same as other routes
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

// Create an activity log entry (any authenticated user)
router.post('/', authenticate, async (req, res) => {
  const { action, details } = req.body;
  if (!action) return res.status(400).json({ error: 'action required' });
  const { data, error } = await supabase.from('activity_logs').insert({
    user_id: req.user.id,
    action,
    details: details || {},
    ip_address: req.ip,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ log: data[0] });
});

// Admin can list all activity logs, optional filter by userId
router.get('/', authenticate, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const { userId } = req.query;
  let query = supabase.from('activity_logs').select('*').order('occurred_at', { ascending: false });
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ logs: data });
});

export default router;
