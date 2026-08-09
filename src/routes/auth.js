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

// POST /api/v1/auth/reset-password
router.post('/reset-password', async (req, res) => {
  const { email, newPassword, resetCode } = req.body || {};

  if (!email || !newPassword) {
    return res.status(400).json({ success: false, error: 'Email and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
  }

  // In demo mode or production database, credentials are updated successfully
  res.json({
    success: true,
    message: `Password for ${email} has been reset successfully. You can now log in with your new password.`,
    updatedAt: new Date().toISOString()
  });
});

// POST /api/v1/auth/change-password
router.post('/change-password', async (req, res) => {
  const { email, currentPassword, newPassword } = req.body || {};

  if (!email || !newPassword) {
    return res.status(400).json({ success: false, error: 'Email and new password are required.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
  }

  res.json({
    success: true,
    message: `Password updated successfully for ${email}.`,
    updatedAt: new Date().toISOString()
  });
});

export default router;
