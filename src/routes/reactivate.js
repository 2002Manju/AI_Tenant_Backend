import express from 'express';
import { processLeadImport } from '../agents/a3/import.js';
import { checkPreSendSuppression } from '../agents/a3/suppression.js';
import { generateSequenceMessage } from '../agents/a3/templates.js';
import { handleIncomingLeadReply } from '../agents/a3/interrupt.js';

const router = express.Router();

// Mock Lead Database for Agent A3
let activeCampaignLeads = [
  { leadId: 'lead_101', tenantId: 'apex-financial', name: 'Vikram Mehta', phone: '+919876500001', email: 'vikram@example.com', stage: 'UNSOLD_COLD', status: 'QUEUED_FOR_SEQUENCE', sequenceDay: 1, createdAt: '2026-08-08T10:00:00Z' },
  { leadId: 'lead_102', tenantId: 'apex-financial', name: 'Ananya Roy', phone: '+919876500002', email: 'ananya@example.com', stage: 'UNSOLD_COLD', status: 'QUEUED_FOR_SEQUENCE', sequenceDay: 3, createdAt: '2026-08-07T10:00:00Z' },
  { leadId: 'lead_103', tenantId: 'apex-financial', name: 'Rahul Verma', phone: '+919876500003', email: 'rahul@example.com', stage: 'UNSOLD_COLD', status: 'HOT_REPLY_INTERRUPTED', sequenceDay: 1, sequencePaused: true, lastReplyText: 'Yes, please call me tomorrow morning', createdAt: '2026-08-06T10:00:00Z' }
];

// POST /api/v1/agents/a3/import - Import Lead Batch
router.post('/import', (req, res) => {
  const { tenantId = 'apex-financial', leadList = [] } = req.body || {};

  const importResult = processLeadImport(leadList, { tenantId, existingLeads: activeCampaignLeads });

  if (importResult.validLeads.length > 0) {
    activeCampaignLeads.push(...importResult.validLeads);
  }

  res.json({
    success: true,
    agent: 'A3: REACTIVATE',
    importSummary: {
      total: leadList.length,
      imported: importResult.importedCount,
      duplicates: importResult.duplicateCount,
      invalid: importResult.invalidCount
    },
    importedLeads: importResult.validLeads
  });
});

// GET /api/v1/agents/a3/leads - Fetch Active Campaign Leads
router.get('/leads', (req, res) => {
  res.json({
    success: true,
    agent: 'A3: REACTIVATE',
    count: activeCampaignLeads.length,
    leads: activeCampaignLeads
  });
});

// POST /api/v1/agents/a3/reply - Simulate Incoming Lead Reply (Triggers Interrupt Watch)
router.post('/reply', (req, res) => {
  const { leadId, phone, email, replyText = 'I want to speak with an advisor' } = req.body || {};

  const interruptResult = handleIncomingLeadReply(
    { leadId, phone, email, replyText },
    activeCampaignLeads
  );

  if (interruptResult.success && interruptResult.updatedLead) {
    // Update local lead record
    const idx = activeCampaignLeads.findIndex((l) => l.leadId === interruptResult.updatedLead.leadId);
    if (idx !== -1) {
      activeCampaignLeads[idx] = interruptResult.updatedLead;
    }
  }

  res.json(interruptResult);
});

// POST /api/v1/agents/a3/send-step - Generate & Dispatch Sequence Step
router.post('/send-step', (req, res) => {
  const { leadId } = req.body || {};

  const lead = activeCampaignLeads.find((l) => l.leadId === leadId) || activeCampaignLeads[0];

  if (!lead) {
    return res.status(404).json({ success: false, error: 'Lead not found' });
  }

  // 1. Suppression Check
  const suppression = checkPreSendSuppression(lead, {
    dncList: [],
    dailySentCount: 12,
    maxDailyLimit: 500,
    activeOperatorLeads: lead.sequencePaused ? [lead.leadId] : []
  });

  if (!suppression.canSend) {
    return res.json({
      success: false,
      suppressed: true,
      reason: suppression.reason,
      lead
    });
  }

  // 2. Generate Template Message
  const message = generateSequenceMessage(lead, lead.sequenceDay);

  res.json({
    success: true,
    agent: 'A3: REACTIVATE',
    status: 'DISPATCHED',
    messageDetails: message,
    lead
  });
});

export default router;
