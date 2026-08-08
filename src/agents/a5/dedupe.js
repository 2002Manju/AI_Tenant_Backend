import crypto from 'crypto';

/**
 * Agent A5: Immutable Cross-Partner Deduplication Index
 * Generates submission signature hashes and prevents duplicate lead submissions
 * from multiple partner networks.
 */

const submissionIndexSet = new Set();

export function checkPartnerDedupe(submissionData) {
  const { partnerId = 'Partner_FinCorp', leadEmail = '', leadPhone = '' } = submissionData;

  const rawKey = `${(leadEmail || '').toLowerCase()}:${(leadPhone || '').replace(/[^\d]/g, '')}`;
  const signatureHash = crypto.createHash('sha256').update(rawKey).digest('hex');

  if (submissionIndexSet.has(signatureHash)) {
    return {
      isDuplicate: true,
      signatureHash,
      reason: 'DUPLICATE_SUBMISSION: Lead already submitted by another partner network.',
      status: 'REJECTED'
    };
  }

  submissionIndexSet.add(signatureHash);

  return {
    isDuplicate: false,
    signatureHash,
    partnerId,
    reason: 'UNIQUE_SUBMISSION: Lead indexed successfully in partner deduplication registry.',
    status: 'ACCEPTED',
    indexedAt: new Date().toISOString()
  };
}
