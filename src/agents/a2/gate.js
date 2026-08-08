/**
 * Agent A2: Duration Gate Engine
 * Checks call duration against tenant threshold min_duration_seconds (default: 15s).
 * Skips paid Speech-to-Text transcription for calls under threshold to save operational costs.
 */

export function evaluateDurationGate(callDurationSeconds, minDurationThreshold = 15) {
  const duration = Number(callDurationSeconds) || 0;
  const threshold = Number(minDurationThreshold) || 15;

  if (duration < threshold) {
    return {
      passed: false,
      skipped: true,
      duration,
      threshold,
      reason: `Call duration of ${duration}s is below the minimum ${threshold}s threshold. Skipped paid STT transcription.`
    };
  }

  return {
    passed: true,
    skipped: false,
    duration,
    threshold,
    reason: `Call duration of ${duration}s meets the minimum ${threshold}s threshold.`
  };
}
