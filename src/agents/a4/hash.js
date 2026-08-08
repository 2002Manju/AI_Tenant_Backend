import crypto from 'crypto';

/**
 * Agent A4: SHA-256 Privacy Hashing Engine
 * Formats and hashes user PII (Email, Phone, Name) into SHA-256 hex strings
 * strictly adhering to Meta Conversions API & Google Ads privacy standards.
 */

export function hashLeadPII(leadData = {}) {
  const email = (leadData.email || '').trim().toLowerCase();
  const phone = (leadData.phone || '').replace(/[^\d]/g, ''); // Digits only with country code
  const name = (leadData.name || '').trim().toLowerCase();

  return {
    emailHash: email ? sha256(email) : null,
    phoneHash: phone ? sha256(phone) : null,
    nameHash: name ? sha256(name) : null,
    hashedAt: new Date().toISOString()
  };
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}
