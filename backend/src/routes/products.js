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

const requireRole = (roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};

// Create a product – Admin only
router.post('/', authenticate, requireRole(['ADMIN']), async (req, res) => {
  const { name, category, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const { data, error } = await supabase.from('products').insert({
    name,
    category: category || null,
    description: description || null,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ product: data[0] });
});

// List all products – open to any authenticated user
router.get('/', authenticate, async (req, res) => {
  const { data, error } = await supabase.from('products').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json({ products: data });
});

// Get product by id (UUID)
router.get('/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
  if (error) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: data });
});

// Update product – Admin only
router.patch('/:id', authenticate, requireRole(['ADMIN']), async (req, res) => {
  const { id } = req.params;
  const { name, category, description } = req.body;
  const updates = {};
  if (name) updates.name = name;
  if (category) updates.category = category;
  if (description) updates.description = description;
  const { data, error } = await supabase.from('products').update(updates).eq('id', id).select();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ product: data[0] });
});

export default router;
