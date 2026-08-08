import express from 'express';
import { broadcastCatalogTruth } from '../agents/a5/broadcast.js';
import { checkPartnerDedupe } from '../agents/a5/dedupe.js';

const router = express.Router();

// POST /api/v1/agents/a5/broadcast - Broadcast Catalog Truth
router.post('/broadcast', (req, res) => {
  const { tenantId = 'apex-financial', catalog = {} } = req.body || {};

  const result = broadcastCatalogTruth(catalog, { tenantId });
  res.json(result);
});

// POST /api/v1/agents/a5/dedupe - Check Cross-Partner Deduplication
router.post('/dedupe', (req, res) => {
  const { partnerId = 'Partner_FinCorp', email = 'test@example.com', phone = '+919876543210' } = req.body || {};

  const result = checkPartnerDedupe({ partnerId, leadEmail: email, leadPhone: phone });
  res.json(result);
});

export default router;
