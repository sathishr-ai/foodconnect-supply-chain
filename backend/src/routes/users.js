import express from 'express';
import { supabase } from '../supabase.js';

const router = express.Router();

// Middleware to verify JWT and attach user
import jwt from 'jsonwebtoken';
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

// Get current user profile
router.get('/me', authenticate, async (req, res) => {
  const { id } = req.user;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', id).single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ user: data });
});

// Admin: list all users (role check)
router.get('/', authenticate, async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Forbidden' });
  const { data, error } = await supabase.from('profiles').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json({ users: data });
});

export default router;
