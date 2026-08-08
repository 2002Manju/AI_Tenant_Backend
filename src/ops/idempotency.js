/**
 * Phase 7: Webhook Idempotency Verification Engine
 * Prevents duplicate webhook dispatches or double-billing by verifying x-idempotency-key headers.
 */

const processedKeysMap = new Map();

export function verifyIdempotency(req, res, next) {
  const idempotencyKey = req.headers['x-idempotency-key'] || req.headers['idempotency-key'];

  if (!idempotencyKey) {
    return next(); // Proceed if no idempotency key provided
  }

  if (processedKeysMap.has(idempotencyKey)) {
    const cachedResponse = processedKeysMap.get(idempotencyKey);
    return res.status(200).json({
      idempotentCached: true,
      message: 'Duplicate webhook request detected. Returning cached response.',
      ...cachedResponse
    });
  }

  // Intercept res.json to cache response
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    processedKeysMap.set(idempotencyKey, body);
    return originalJson(body);
  };

  next();
}
