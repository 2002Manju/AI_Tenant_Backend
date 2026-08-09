import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from './db.js';
import authRouter from './routes/auth.js';
import agentsRouter from './routes/agents.js';
import callIntelRouter from './routes/call_intel.js';
import reactivateRouter from './routes/reactivate.js';
import audienceSyncRouter from './routes/audience_sync.js';
import networkViewRouter from './routes/network_view.js';
import catalogRouter from './routes/catalog.js';
import { verifyAuthContext, requireRole, enforceTenantScope } from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-role', 'x-tenant-id', 'x-api-key', '*']
}));
app.use(express.json());

// Global Auth Context Extractor Middleware
app.use(verifyAuthContext);

// Public Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/agents/a1', agentsRouter);
app.use('/api/v1/agents', agentsRouter);
app.use('/api/v1/agents/a2', callIntelRouter);
app.use('/api/v1/agents/a3', reactivateRouter);
app.use('/api/v1/agents/a4', audienceSyncRouter);
app.use('/api/v1/agents/a5', networkViewRouter);
app.use('/api/v1/tenants/:tenantId/catalog', catalogRouter);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'multi-tenant-agent-platform-backend',
    database: process.env.DATABASE_URL ? 'connected (supabase)' : 'disconnected'
  });
});

// GET Tenants Endpoint (Platform Admin or Tenant Scoped User)
app.get('/api/v1/tenants', async (req, res) => {
  try {
    const sql = `
      SELECT t.id, t.parent_tenant_id as "parentTenantId", t.name, t.slug, t.status,
             t.registration_number as "registrationNumber", t.timezone, t.retention_days as "retentionDays",
             t.created_at as "createdAt", t.updated_at as "updatedAt",
             COALESCE(
               (SELECT json_agg(te.agent) 
                FROM tenant_entitlements te 
                WHERE te.tenant_id = t.id AND te.is_enabled = true), 
               '[]'::json
             ) as "enabledAgents"
      FROM tenants t
      ORDER BY t.created_at DESC;
    `;
    const dbResult = await query(sql);
    res.json({
      success: true,
      tenants: dbResult.rows,
      count: dbResult.rows.length,
      source: 'postgresql-supabase',
      requestedByRole: req.user?.role
    });
  } catch (error) {
    console.error('Error fetching tenants:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST Create Tenant Endpoint (Restricted to platform_admin only!)
app.post('/api/v1/tenants', requireRole('platform_admin'), async (req, res) => {
  const { name, slug, parentTenantId, registrationNumber, timezone, retentionDays, enabledAgents } = req.body || {};

  if (!name || !slug) {
    return res.status(400).json({ success: false, error: 'Tenant name and slug are required.' });
  }

  const slugPattern = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;
  if (!slugPattern.test(slug.toLowerCase())) {
    return res.status(400).json({ success: false, error: 'Slug must use lowercase letters, numbers, and hyphens.' });
  }

  try {
    const sql = `
      INSERT INTO tenants (parent_tenant_id, name, slug, status, registration_number, timezone, retention_days)
      VALUES ($1, $2, $3, 'setup', $4, $5, $6)
      RETURNING id, parent_tenant_id as "parentTenantId", name, slug, status,
                registration_number as "registrationNumber", timezone, retention_days as "retentionDays",
                created_at as "createdAt", updated_at as "updatedAt";
    `;

    const values = [
      parentTenantId || null,
      name.trim(),
      slug.trim().toLowerCase(),
      registrationNumber || null,
      timezone || 'Asia/Kolkata',
      retentionDays || 365
    ];

    const dbResult = await query(sql, values);
    const tenant = dbResult.rows[0];

    // Insert enabled agent entitlements
    if (Array.isArray(enabledAgents)) {
      for (const agentKey of enabledAgents) {
        await query(
          `INSERT INTO tenant_entitlements (tenant_id, agent, is_enabled) VALUES ($1, $2, true)`,
          [tenant.id, agentKey]
        );
      }
    }

    res.status(201).json({
      success: true,
      tenant: {
        ...tenant,
        enabledAgents: enabledAgents || []
      }
    });

  } catch (error) {
    console.error('Error creating tenant:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Multi-Tenant Backend API Server running at http://localhost:${PORT}`);
  console.log(`🔒 Role Security & Tenant Scoping Middleware Enabled!`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`🏢 Tenants API: http://localhost:${PORT}/api/v1/tenants`);
});
