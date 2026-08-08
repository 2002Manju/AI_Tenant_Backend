/**
 * Agent A4: Outcome Vocabulary Normalization Engine
 * Maps internal call/lead outcomes (e.g. "HOT_LEAD", "CLOSED_SALE", "QUALIFIED_DEMO")
 * into standard Meta Conversions API & Google Ads conversion event schemas.
 */

export function normalizeOutcomeEvent(internalEvent, options = {}) {
  const { tenantId = 'apex-financial' } = options;

  const eventMapping = {
    CLOSED_SALE: { metaEvent: 'Purchase', googleEvent: 'conversion_purchase', valueMultiplier: 1.0 },
    QUALIFIED_DEMO: { metaEvent: 'Schedule', googleEvent: 'conversion_schedule', valueMultiplier: 0.5 },
    HOT_LEAD: { metaEvent: 'Lead', googleEvent: 'conversion_lead', valueMultiplier: 0.2 },
    CONTACT_OPT_OUT: { metaEvent: 'OptOut', googleEvent: 'conversion_optout', valueMultiplier: 0.0 }
  };

  const outcomeType = (internalEvent.outcome || 'HOT_LEAD').toUpperCase();
  const matched = eventMapping[outcomeType] || eventMapping.HOT_LEAD;

  return {
    tenantId,
    leadId: internalEvent.leadId || `lead_${Date.now()}`,
    originalOutcome: outcomeType,
    metaConversionEvent: matched.metaEvent,
    googleConversionEvent: matched.googleEvent,
    estimatedValue: (internalEvent.contractValue || 500) * matched.valueMultiplier,
    currency: 'USD',
    normalizedAt: new Date().toISOString()
  };
}
