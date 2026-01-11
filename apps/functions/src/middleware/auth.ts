import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';
import { AuthenticatedRequest, AuthenticatedUser, AuthenticationError } from '../types';
import { sendError } from '../utils/response';

/**
 * Authentication middleware to verify Firebase ID tokens and extract tenant information
 * This middleware will be applied to all protected routes
 */
export const authenticateUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Extract Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      logger.warn('Missing Authorization header', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
      return sendError(res, 'MISSING_AUTH_HEADER', 'Authorization header is required', 401);
    }

    // Validate Bearer token format
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/);
    if (!tokenMatch) {
      logger.warn('Invalid Authorization header format', {
        path: req.path,
        method: req.method,
        authHeader: authHeader.substring(0, 20) + '...',
        ip: req.ip
      });
      return sendError(res, 'INVALID_AUTH_FORMAT', 'Authorization header must be in format: Bearer <token>', 401);
    }

    const idToken = tokenMatch[1];

    // Verify the Firebase ID token
    let decodedToken: admin.auth.DecodedIdToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      logger.warn('Invalid Firebase ID token', {
        path: req.path,
        method: req.method,
        error: error instanceof Error ? error.message : 'Unknown error',
        ip: req.ip
      });

      if (error instanceof Error) {
        if (error.message.includes('expired')) {
          return sendError(res, 'TOKEN_EXPIRED', 'Authentication token has expired', 401);
        }
        if (error.message.includes('invalid')) {
          return sendError(res, 'INVALID_TOKEN', 'Invalid authentication token', 401);
        }
      }

      return sendError(res, 'AUTH_VERIFICATION_FAILED', 'Failed to verify authentication token', 401);
    }

    // Extract tenant ID using the user's UID as tenant ID
    // In the future, this could be enhanced to use custom claims for more complex tenant mapping
    const tenantId = extractTenantId(decodedToken);

    if (!tenantId) {
      logger.error('Failed to extract tenant ID from token', {
        uid: decodedToken.uid,
        path: req.path,
        method: req.method
      });
      return sendError(res, 'TENANT_EXTRACTION_FAILED', 'Failed to determine tenant context', 403);
    }

    // Create authenticated user object
    const authenticatedUser: AuthenticatedUser = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      tenantId,
      customClaims: decodedToken.customClaims || {}
    };

    // Attach user information to request
    req.user = authenticatedUser;

    logger.info('User authenticated successfully', {
      uid: authenticatedUser.uid,
      email: authenticatedUser.email,
      tenantId: authenticatedUser.tenantId,
      path: req.path,
      method: req.method
    });

    next();
  } catch (error) {
    logger.error('Authentication middleware error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      path: req.path,
      method: req.method
    });

    return sendError(res, 'AUTHENTICATION_ERROR', 'Internal authentication error', 500);
  }
 };

/**
 * Extract tenant ID from decoded Firebase token
 * Strategy: Use user UID as tenant ID (each user is their own tenant)
 * Alternative strategies can be implemented here for different tenant models
 */
export const extractTenantId = (decodedToken: admin.auth.DecodedIdToken): string | null => {
  // Strategy 1: Use UID as tenant ID (default - each user is their own tenant)
  if (decodedToken.uid) {
    return decodedToken.uid;
  }

  // Strategy 2: Use custom claims (if implemented in the future)
  if (decodedToken.customClaims?.tenantId) {
    return decodedToken.customClaims.tenantId as string;
  }

  // Strategy 3: Extract from email domain (if needed for organization-based tenancy)
  // if (decodedToken.email) {
  //   const domain = decodedToken.email.split('@')[1];
  //   return domain;
  // }

  return null;
};

/**
 * Utility function to validate tenant ID format
 */
export const validateTenantId = (tenantId: string): boolean => {
  if (!tenantId || typeof tenantId !== 'string') {
    return false;
  }

  // Basic validation - tenant ID should be a non-empty string
  if (tenantId.trim().length === 0) {
    return false;
  }

  // Additional validation rules can be added here
  // For example: length limits, character restrictions, etc.
  if (tenantId.length > 128) {
    return false;
  }

  return true;
};

/**
 * Middleware to check if user has access to a specific tenant's resources
 * This can be used for additional authorization checks beyond basic authentication
 */
export const requireTenantAccess = (requiredTenantId?: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return sendError(res, 'UNAUTHENTICATED', 'User not authenticated', 401);
    }

    // If no specific tenant is required, user can access their own tenant
    if (!requiredTenantId) {
      return next();
    }

    // Check if user has access to the required tenant
    if (req.user.tenantId !== requiredTenantId) {
      logger.warn('Tenant access denied', {
        userTenantId: req.user.tenantId,
        requiredTenantId,
        uid: req.user.uid,
        path: req.path,
        method: req.method
      });
      return sendError(res, 'TENANT_ACCESS_DENIED', 'Access denied for this tenant', 403);
    }

    next();
  };
};

/**
 * Optional middleware for admin-only access
 * Checks for admin role in custom claims
 */
export const requireAdminAccess = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.user) {
    return sendError(res, 'UNAUTHENTICATED', 'User not authenticated', 401);
  }

  const isAdmin = req.user.customClaims?.role === 'admin' ||
    req.user.customClaims?.permissions?.includes('admin');

  if (!isAdmin) {
    logger.warn('Admin access denied', {
      uid: req.user.uid,
      tenantId: req.user.tenantId,
      customClaims: req.user.customClaims,
      path: req.path,
      method: req.method
    });
    return sendError(res, 'ADMIN_ACCESS_DENIED', 'Admin access required', 403);
  }

  next();
};