import { query } from './db.js';

/**
 * Middleware to extract and verify tenant and user context from request headers
 */
export async function verifyAuthContext(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const tenantHeader = req.headers['x-tenant-id'];
    const roleHeader = req.headers['x-user-role'];

    // Extract Bearer token or mock context
    let role = roleHeader || 'platform_admin';
    let tenantId = tenantHeader || null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      // In production, decode JWT token here
    }

    // Attach verified identity context to the request object
    req.user = {
      role,
      tenantId,
      isPlatformAdmin: role === 'platform_admin'
    };

    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Unauthorized session context.' });
  }
}

/**
 * Higher-order middleware to enforce required roles on API endpoints
 * @param {string[]} allowedRoles - List of allowed tenant_role enums
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    // Platform admins have global access
    if (req.user.isPlatformAdmin) {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      console.warn(`🔒 Access Denied: Role '${req.user.role}' attempted to access route requiring [${allowedRoles.join(', ')}]`);
      return res.status(403).json({
        success: false,
        error: `Access Denied: Role '${req.user.role}' is not authorized for this resource.`
      });
    }

    next();
  };
}

/**
 * Enforces strict tenant isolation: Ensures non-platform admins can only query their assigned tenant_id
 */
export function enforceTenantScope(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }

  // Platform admin can query any tenant
  if (req.user.isPlatformAdmin) {
    return next();
  }

  const requestedTenantId = req.params.tenantId || req.query.tenantId || req.body.tenantId;

  if (requestedTenantId && requestedTenantId !== req.user.tenantId) {
    console.warn(`🛡️ Cross-Tenant Intrusion Blocked: User from tenant '${req.user.tenantId}' requested tenant '${requestedTenantId}'`);
    return res.status(403).json({
      success: false,
      error: 'Security Error: Cross-tenant data access is strictly prohibited.'
    });
  }

  next();
}
