import express from 'express';
import { syncLeadConversionToAdPlatforms } from '../agents/a4/sync.js';

const router = express.Router();

// POST /api/v1/agents/a4/sync - Sync Conversion Event with SHA-256 Hashing
router.post('/sync', (req, res) => {
  const { leadId = 'lead_992', name = 'Vikram Mehta', email = 'vikram@example.com', phone = '+919876543210', outcome = 'CLOSED_SALE', value = 1200 } = req.body || {};

  const syncResult = syncLeadConversionToAdPlatforms(
    { leadId, name, email, phone, value },
    outcome
  );

  res.json(syncResult);
});

export default router;
