import * as admin from 'firebase-admin';
import { AuthenticatedUser } from '../types';
/**
 * Utility functions for authentication and tenant management
 */
/**
 * Create a test Firebase ID token for development/testing
 * This should only be used in development environments
 */
export declare const createTestToken: (uid: string, customClaims?: Record<string, any>) => Promise<string>;
/**
 * Get user information from Firebase Auth
 */
export declare const getUserInfo: (uid: string) => Promise<admin.auth.UserRecord | null>;
/**
 * Set custom claims for a user (for tenant assignment, roles, etc.)
 */
export declare const setUserClaims: (uid: string, claims: Record<string, any>) => Promise<void>;
/**
 * Validate if a user exists and is active
 */
export declare const validateUserExists: (uid: string) => Promise<boolean>;
/**
 * Extract tenant context from authenticated user
 * This is a helper function that can be used in services
 */
export declare const getTenantContext: (user: AuthenticatedUser) => {
    tenantId: string;
    uid: string;
};
/**
 * Generate a tenant-specific document ID
 * Useful for creating unique IDs within a tenant's scope
 */
export declare const generateTenantDocumentId: (tenantId: string, prefix?: string) => string;
/**
 * Validate tenant access for a resource
 * This can be used in services to ensure data isolation
 */
export declare const validateTenantAccess: (userTenantId: string, resourceTenantId: string) => boolean;
/**
 * Create authentication headers for API requests (for testing)
 */
export declare const createAuthHeaders: (idToken: string) => Record<string, string>;
/**
 * Parse tenant ID from various sources (for flexibility)
 */
export declare const parseTenantId: (source: string | admin.auth.DecodedIdToken) => string | null;
/**
 * Check if user has specific permissions
 */
export declare const hasPermission: (user: AuthenticatedUser, permission: string) => boolean;
/**
 * Get user's role from custom claims
 */
export declare const getUserRole: (user: AuthenticatedUser) => string | null;
/**
 * Check if user is admin
 */
export declare const isAdmin: (user: AuthenticatedUser) => boolean;
/**
 * Check if user is business owner (tenant owner)
 */
export declare const isBusinessOwner: (user: AuthenticatedUser) => boolean;
/**
 * Sanitize tenant ID for use in database paths and file names
 */
export declare const sanitizeTenantId: (tenantId: string) => string;
//# sourceMappingURL=auth.d.ts.map