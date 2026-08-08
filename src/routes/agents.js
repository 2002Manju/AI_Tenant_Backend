import express from 'express';
import { resolveOperatorScope } from '../agents/a1/scope.js';
import { queryAgentA1 } from '../agents/a1/retrieval.js';

const router = express.Router();

// POST /api/v1/agents/a1/query - Grounded Q&A Assistant Endpoint
router.post('/a1/query', async (req, res) => {
  const { tenantId, query } = req.body || {};

  if (!query) {
    return res.status(400).json({ success: false, error: 'Query parameter is required.' });
  }

  try {
    // 1. Resolve Operator Scope & Tenant Identity
    const targetTenant = tenantId || req.user?.tenantId || 'test-sales-org';
    const tenantScope = await resolveOperatorScope(targetTenant);

    // 2. Run Grounded Agent A1 Retrieval Pipeline
    const agentResult = await queryAgentA1(tenantScope, query);

    res.json(agentResult);
  } catch (error) {
    console.error('Error executing Agent A1 pipeline:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
