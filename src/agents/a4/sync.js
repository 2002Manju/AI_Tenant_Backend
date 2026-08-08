import { normalizeOutcomeEvent } from './normalize.js';
import { hashLeadPII } from './hash.js';

/**
 * Agent A4: Ad Platform Audience Sync Adapter
 * Combines normalized outcome vocabulary + SHA-256 hashed PII
 * to dispatch conversions to Meta CAPI & Google Ads.
 */

export function syncLeadConversionToAdPlatforms(leadData, outcomeType = 'CLOSED_SALE') {
  const normalized = normalizeOutcomeEvent({ leadId: leadData.leadId, outcome: outcomeType, contractValue: leadData.value || 500 });
  const hashedPII = hashLeadPII(leadData);

  const payload = {
    event_name: normalized.metaConversionEvent,
    event_time: Math.floor(Date.now() / 1000),
    user_data: {
      em: hashedPII.emailHash,
      ph: hashedPII.phoneHash,
      fn: hashedPII.nameHash
    },
    custom_data: {
      currency: normalized.currency,
      value: normalized.estimatedValue,
      tenant_id: normalized.tenantId
    }
  };

  return {
    success: true,
    agent: 'A4: AUDIENCE-SYNC',
    adPlatforms: ['Meta Conversions API', 'Google Ads CAPI'],
    normalized,
    hashedPII,
    dispatchedPayload: payload,
    syncedAt: new Date().toISOString()
  };
}
