import express from 'express';
import { query } from '../db.js';

const router = express.Router();

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
  const { email, password, role } = req.body || {};

  if (!email) {
    return res.status(400).json({ success: false, error: 'Email is required.' });
  }

  // Demo user authentication logic
  const userRole = role || 'platform_admin';
  const name = email.split('@')[0].replace('.', ' ').replace(/\b\w/g, c => c.toUpperCase());

  const user = {
    id: 'user-' + Date.now(),
    email,
    name: name || 'Platform Admin',
    role: userRole,
    tenantId: userRole === 'platform_admin' ? null : 'demo-tenant-id',
    tenantName: userRole === 'platform_admin' ? 'Platform Administration' : 'Acme Sales Org',
    token: 'jwt-session-token-' + Date.now()
  };

  res.json({
    success: true,
    user,
    message: `Logged in successfully as ${userRole}`
  });
});

export default router;
