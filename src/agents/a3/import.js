/**
 * Agent A3: Lead Import & Deduplication Engine
 * Validates lead contacts (phone, email, name), cleans formats,
 * and deduplicates records against existing lead repository.
 */

export function processLeadImport(leadList = [], options = {}) {
  const { tenantId = 'apex-financial', existingLeads = [] } = options;

  const validLeads = [];
  const invalidLeads = [];
  const duplicateLeads = [];

  const existingPhoneSet = new Set(existingLeads.map((l) => normalizePhone(l.phone)));
  const existingEmailSet = new Set(existingLeads.map((l) => (l.email || '').toLowerCase()));

  leadList.forEach((rawLead, index) => {
    const name = (rawLead.name || '').trim();
    const email = (rawLead.email || '').trim().toLowerCase();
    const phone = normalizePhone(rawLead.phone);
    const leadId = rawLead.leadId || `lead_${Date.now()}_${index}`;

    // 1. Validation Check
    if (!name || (!email && !phone)) {
      invalidLeads.push({
        rawLead,
        reason: 'Missing name, email, or phone number'
      });
      return;
    }

    // 2. Deduplication Check
    if ((phone && existingPhoneSet.has(phone)) || (email && existingEmailSet.has(email))) {
      duplicateLeads.push({
        leadId,
        name,
        email,
        phone,
        reason: 'Duplicate contact record already exists in database'
      });
      return;
    }

    // Mark set for batch uniqueness
    if (phone) existingPhoneSet.add(phone);
    if (email) existingEmailSet.add(email);

    validLeads.push({
      leadId,
      tenantId,
      name,
      email,
      phone,
      stage: 'UNSOLD_COLD',
      status: 'QUEUED_FOR_SEQUENCE',
      sequenceDay: 1,
      createdAt: new Date().toISOString()
    });
  });

  return {
    success: true,
    importedCount: validLeads.length,
    duplicateCount: duplicateLeads.length,
    invalidCount: invalidLeads.length,
    validLeads,
    duplicateLeads,
    invalidLeads,
    importedAt: new Date().toISOString()
  };
}

function normalizePhone(phoneStr) {
  if (!phoneStr) return '';
  return phoneStr.replace(/[^\d+]/g, '');
}
