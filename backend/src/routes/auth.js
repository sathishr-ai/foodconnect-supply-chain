import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../supabase.js';

const router = express.Router();

// Register a new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, role, name } = req.body;
    if (!email || !password || !role) {
      return res.status(400).json({ error: 'email, password and role are required' });
    }
    const validRoles = ['ADMIN', 'SUPPLIER', 'DISTRIBUTOR', 'RETAILER'];
    const upperRole = role.toUpperCase();
    if (!validRoles.includes(upperRole)) {
      return res.status(400).json({ error: `role must be one of: ${validRoles.join(', ')}` });
    }

    // Check for existing email
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email.toLowerCase())
      .maybeSingle();
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        email: email.toLowerCase(),
        password_hash: hashed,
        role: upperRole,
        name: name || null,
      })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });

    // Also create the role-specific record
    if (upperRole === 'SUPPLIER') {
      await supabase.from('suppliers').insert({ id: data.id, farm_name: name || 'My Farm' });
    } else if (upperRole === 'DISTRIBUTOR') {
      await supabase.from('distributors').insert({ id: data.id, company_name: name || 'My Company' });
    } else if (upperRole === 'RETAILER') {
      await supabase.from('retailers').insert({ id: data.id, store_name: name || 'My Store' });
    }

    const token = jwt.sign(
      { id: data.id, role: data.role, email: data.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );
    // Don't send back the password hash
    const { password_hash: _, ...user } = data;
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();
    if (error || !data) return res.status(401).json({ error: 'Invalid credentials' });
    if (!data.is_active) return res.status(403).json({ error: 'Account deactivated' });

    const match = await bcrypt.compare(password, data.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: data.id, role: data.role, email: data.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );
    const { password_hash: _, ...user } = data;
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
