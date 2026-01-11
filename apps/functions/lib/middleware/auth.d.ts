import { Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import { AuthenticatedRequest } from '../types';
/**
 * Authentication middleware to verify Firebase ID tokens and extract tenant information
 * This middleware will be applied to all protected routes
 */
export declare const authenticateUser: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
/**
 * Extract tenant ID from decoded Firebase token
 * Strategy: Use user UID as tenant ID (each user is their own tenant)
 * Alternative strategies can be implemented here for different tenant models
 */
export declare const extractTenantId: (decodedToken: admin.auth.DecodedIdToken) => string | null;
/**
 * Utility function to validate tenant ID format
 */
export declare const validateTenantId: (tenantId: string) => boolean;
/**
 * Middleware to check if user has access to a specific tenant's resources
 * This can be used for additional authorization checks beyond basic authentication
 */
export declare const requireTenantAccess: (requiredTenantId?: string) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Optional middleware for admin-only access
 * Checks for admin role in custom claims
 */
export declare const requireAdminAccess: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map