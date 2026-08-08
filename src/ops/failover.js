/**
 * Phase 7: Model Router Auto-Failover Engine
 * Automatically routes AI requests to Primary Provider (Gemini 1.5 Flash),
 * auto-switching to Secondary Provider (OpenAI GPT-4o-mini) or Deterministic Fallback on error/timeout.
 */

export async function executeWithModelFailover(requestFn, options = {}) {
  const { primaryProvider = 'Google Gemini 1.5 Flash', secondaryProvider = 'OpenAI GPT-4o-mini', fallbackProvider = 'Deterministic Grounded Catalog Engine' } = options;

  const startTime = Date.now();

  try {
    // Attempt Primary Provider
    const result = await requestFn('primary');
    return {
      providerUsed: primaryProvider,
      failedOver: false,
      latencyMs: Date.now() - startTime,
      result
    };
  } catch (primaryErr) {
    console.warn(`[FAILOVER WARN] Primary provider (${primaryProvider}) failed: ${primaryErr.message}. Auto-switching to ${secondaryProvider}...`);

    try {
      // Attempt Secondary Provider
      const result = await requestFn('secondary');
      return {
        providerUsed: secondaryProvider,
        failedOver: true,
        primaryError: primaryErr.message,
        latencyMs: Date.now() - startTime,
        result
      };
    } catch (secondaryErr) {
      console.error(`[FAILOVER ERROR] Secondary provider (${secondaryProvider}) failed. Engaging ${fallbackProvider}...`);

      // Engage Fallback Provider
      const result = await requestFn('fallback');
      return {
        providerUsed: fallbackProvider,
        failedOver: true,
        primaryError: primaryErr.message,
        secondaryError: secondaryErr.message,
        latencyMs: Date.now() - startTime,
        result
      };
    }
  }
}
