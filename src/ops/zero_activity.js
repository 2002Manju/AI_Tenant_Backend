/**
 * Phase 7: Zero-Activity Detection Worker
 * Scans active tenant event streams. If a tenant has zero call or lead activity
 * for more than 24 hours, automatically triggers an operational alert.
 */

export function checkTenantActivity(tenantEvents = [], thresholdHours = 24) {
  const now = Date.now();
  const thresholdMs = thresholdHours * 60 * 60 * 1000;

  if (!tenantEvents || tenantEvents.length === 0) {
    return {
      alertRaised: true,
      status: 'CRITICAL_ZERO_ACTIVITY',
      message: `ALERT: Zero tenant activity detected for over ${thresholdHours} hours!`,
      idleHours: '>24'
    };
  }

  const lastEventTime = new Date(tenantEvents[tenantEvents.length - 1].timestamp || Date.now()).getTime();
  const idleMs = now - lastEventTime;
  const idleHours = (idleMs / (1000 * 60 * 60)).toFixed(1);

  if (idleMs > thresholdMs) {
    return {
      alertRaised: true,
      status: 'WARNING_IDLE_TENANT',
      message: `ALERT: Tenant idle for ${idleHours} hours (threshold: ${thresholdHours}h). Check integration Webhook health!`,
      idleHours
    };
  }

  return {
    alertRaised: false,
    status: 'ACTIVE_HEALTHY',
    message: `HEALTHY: Last tenant event recorded ${idleHours} hours ago.`,
    idleHours
  };
}
