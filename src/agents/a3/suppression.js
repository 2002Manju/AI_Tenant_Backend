/**
 * Agent A3: Pre-Send Suppression Engine
 * Enforces DNC (Do Not Call/Contact) opt-outs, daily sending rate limits,
 * and active live operator conversation suppression before sending messages.
 */

export function checkPreSendSuppression(lead, options = {}) {
  const {
    dncList = [],
    dailySentCount = 0,
    maxDailyLimit = 500,
    activeOperatorLeads = []
  } = options;

  const phone = (lead.phone || '').replace(/[^\d+]/g, '');
  const email = (lead.email || '').toLowerCase();

  // 1. DNC Opt-Out Check
  const isDNC = dncList.some((dnc) => {
    const dncPhone = (dnc.phone || '').replace(/[^\d+]/g, '');
    const dncEmail = (dnc.email || '').toLowerCase();
    return (phone && dncPhone && phone === dncPhone) || (email && dncEmail && email === dncEmail);
  });

  if (isDNC) {
    return {
      canSend: false,
      suppressed: true,
      reason: 'SUPPRESSED: Lead is on Do Not Contact (DNC) opt-out list.',
      code: 'DNC_OPT_OUT'
    };
  }

  // 2. Active Live Operator Conversation Check
  const isActiveWithOperator = activeOperatorLeads.some((activeId) => activeId === lead.leadId || activeId === lead.phone);
  if (isActiveWithOperator) {
    return {
      canSend: false,
      suppressed: true,
      reason: 'SUPPRESSED: Live sales operator is currently in an active conversation with this lead.',
      code: 'ACTIVE_OPERATOR_CONVERSATION'
    };
  }

  // 3. Daily Rate Limit Cap Check
  if (dailySentCount >= maxDailyLimit) {
    return {
      canSend: false,
      suppressed: true,
      reason: `SUPPRESSED: Tenant reached maximum daily campaign limit (${maxDailyLimit} msgs/day).`,
      code: 'DAILY_LIMIT_EXCEEDED'
    };
  }

  return {
    canSend: true,
    suppressed: false,
    reason: 'APPROVED: Lead cleared all pre-send suppression checks.',
    code: 'APPROVED'
  };
}
