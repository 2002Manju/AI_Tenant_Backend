import express from 'express';
import { query } from '../db.js';

const router = express.Router();

// GET /api/v1/usage - Usage metering summary
router.get('/', async (req, res) => {
  try {
    const sql = `
      SELECT ue.id, ue.tenant_id as "tenantId", t.name as "tenantName",
             ue.agent, ue.event_type as "eventType", ue.billable_units as "billableUnits",
             ue.estimated_cost_usd as "estimatedCostUsd", ue.created_at as "createdAt"
      FROM usage_events ue
      JOIN tenants t ON t.id = ue.tenant_id
      ORDER BY ue.created_at DESC
      LIMIT 100;
    `;
    const dbResult = await query(sql);

    res.json({
      success: true,
      usageEvents: dbResult.rows,
      count: dbResult.rows.length
    });
  } catch (error) {
    console.error('Error fetching usage events:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/integrations - Integration health
router.get('/integrations', async (req, res) => {
  try {
    const sql = `
      SELECT i.id, i.tenant_id as "tenantId", t.name as "tenantName",
             i.integration_type as "type", i.status, i.last_sync_at as "lastSyncAt"
      FROM integrations i
      JOIN tenants t ON t.id = i.tenant_id
      ORDER BY i.updated_at DESC;
    `;
    const dbResult = await query(sql);

    res.json({
      success: true,
      integrations: dbResult.rows,
      count: dbResult.rows.length
    });
  } catch (error) {
    console.error('Error fetching integrations:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
