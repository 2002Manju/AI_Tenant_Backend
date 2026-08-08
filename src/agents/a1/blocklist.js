/**
 * Prohibited Claim Blocklist Filter for Agent A1.
 * Code-enforced security check to suppress non-compliant sales promises.
 */
const DEFAULT_PROHIBITED_KEYWORDS = [
  '100% return',
  '100% guaranteed',
  'zero risk',
  'instant payout',
  'risk-free investment',
  'no loss guaranteed',
  'double your money'
];

export function checkProhibitedClaims(text, customBlocklist = []) {
  if (!text) return { isCompliant: true, violations: [] };

  const lowerText = text.toLowerCase();
  const activeBlocklist = [...DEFAULT_PROHIBITED_KEYWORDS, ...customBlocklist];

  const foundViolations = activeBlocklist.filter((keyword) =>
    lowerText.includes(keyword.toLowerCase())
  );

  return {
    isCompliant: foundViolations.length === 0,
    violations: foundViolations
  };
}
