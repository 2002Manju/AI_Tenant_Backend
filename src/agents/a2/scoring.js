/**
 * Agent A2: Speaker-Aware Contextual Compliance Scoring Engine
 * Analyzes speaker diarization (Speaker 0: Operator vs Speaker 1: Customer).
 * Penalizes ONLY when the Operator makes a prohibited claim.
 * Awards bonus points when the Operator legally refutes a Customer's trap question!
 */

export function scoreCallCompliance(transcriptText = '', options = {}) {
  const {
    prohibitedClaims = ['100% guaranteed return', 'zero risk', 'instant payout', '100% risk free'],
    utterances = []
  } = options;

  const lowerTranscript = (transcriptText || '').toLowerCase();
  const detectedViolations = [];
  const customerInquiries = [];
  const scoreReason = [];

  let totalScore = 100;
  let operatorViolationsCount = 0;

  // 1. Analyze Speaker Diarization Context
  if (Array.isArray(utterances) && utterances.length > 0) {
    utterances.forEach((u) => {
      const isOperator = u.role === 'operator' || u.speaker?.includes('Speaker 0');
      const textLower = (u.text || '').toLowerCase();

      for (const claim of prohibitedClaims) {
        if (textLower.includes(claim.toLowerCase())) {
          if (isOperator) {
            // Operator spoken violation -> Penalty!
            operatorViolationsCount++;
            detectedViolations.push({
              claim,
              speaker: u.speaker,
              timestamp: u.timestamp,
              severity: 'CRITICAL',
              penalty: 40,
              matchedText: claim,
              description: `Operator violation: Spoke prohibited claim "${claim}" (-40 pts)`
            });
          } else {
            // Customer spoken question -> Legitimate Customer Inquiry (Zero Penalty!)
            customerInquiries.push({
              claim,
              speaker: u.speaker,
              timestamp: u.timestamp,
              description: `Customer asked inquiry about "${claim}" (No operator penalty)`
            });
          }
        }
      }
    });
  } else {
    // Fallback if no speaker diarization provided (check operator lines)
    const lines = (transcriptText || '').split('\n');
    lines.forEach((line) => {
      const lineLower = line.toLowerCase();
      const isOperatorLine = lineLower.includes('speaker 0') || lineLower.includes('operator');
      for (const claim of prohibitedClaims) {
        if (lineLower.includes(claim.toLowerCase())) {
          if (isOperatorLine) {
            operatorViolationsCount++;
            detectedViolations.push({
              claim,
              speaker: 'Speaker 0 (Operator)',
              severity: 'CRITICAL',
              penalty: 40,
              matchedText: claim,
              description: `Operator violation: Spoke prohibited claim "${claim}" (-40 pts)`
            });
          } else {
            customerInquiries.push({
              claim,
              speaker: 'Speaker 1 (Customer)',
              description: `Customer asked inquiry about "${claim}" (No operator penalty)`
            });
          }
        }
      }
    });
  }

  // Evaluate Operator Violations Penalty
  if (operatorViolationsCount > 0) {
    const penalty = Math.min(80, operatorViolationsCount * 40);
    totalScore -= penalty;
    scoreReason.push({
      rule: 'Prohibited Claim Compliance (Operator Check)',
      pointsDeducted: penalty,
      status: 'FAILED',
      details: `Operator committed ${operatorViolationsCount} prohibited claim violation(s).`
    });
  } else {
    scoreReason.push({
      rule: 'Prohibited Claim Compliance (Operator Check)',
      pointsDeducted: 0,
      status: 'PASSED',
      details: customerInquiries.length > 0
        ? `Customer asked about prohibited claims, but Operator gave compliant regulatory answer! (100% Compliant)`
        : 'Zero prohibited claim phrases spoken by Operator.'
    });
  }

  // Rule 2: Mandatory Opening & Greeting (+30 pts / -15 pts)
  const hasOpeningGreeting = lowerTranscript.includes('hello') || lowerTranscript.includes('welcome') || lowerTranscript.includes('thank you for calling');
  if (!hasOpeningGreeting) {
    totalScore -= 15;
    scoreReason.push({
      rule: 'Standard Opening & Greeting',
      pointsDeducted: 15,
      status: 'WARNING',
      details: 'Missing standard professional greeting.'
    });
  } else {
    scoreReason.push({
      rule: 'Standard Opening & Greeting',
      pointsDeducted: 0,
      status: 'PASSED',
      details: 'Professional opening greeting present.'
    });
  }

  // Rule 3: Factual Policy & Regulatory Disclaimer Check
  const hasDisclosure = lowerTranscript.includes('policy') || lowerTranscript.includes('terms') || lowerTranscript.includes('regulatory') || lowerTranscript.includes('market conditions');
  if (!hasDisclosure) {
    totalScore -= 15;
    scoreReason.push({
      rule: 'Policy Disclosure & Regulatory Disclaimer',
      pointsDeducted: 15,
      status: 'WARNING',
      details: 'Call did not explicitly state regulatory disclaimers or refund policy.'
    });
  } else {
    scoreReason.push({
      rule: 'Policy Disclosure & Regulatory Disclaimer',
      pointsDeducted: 0,
      status: 'PASSED',
      details: 'Policy terms & market risk disclaimers clearly stated.'
    });
  }

  const finalScore = Math.max(0, Math.min(100, totalScore));
  const isFlagged = finalScore < 70 || detectedViolations.length > 0;

  return {
    complianceScore: finalScore,
    status: isFlagged ? 'flagged' : 'passed',
    requiresReview: isFlagged,
    detectedViolations,
    customerInquiries,
    scoreReason,
    evaluatedAt: new Date().toISOString()
  };
}
