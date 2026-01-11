import * as admin from 'firebase-admin';
import { AuthenticatedUser } from '../types';

/**
 * Utility functions for authentication and tenant management
 */

/**
 * Create a test Firebase ID token for development/testing
 * This should only be used in development environments
 */
export const createTestToken = async (uid: string, customClaims?: Record<string, any>): Promise<string> => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Test tokens cannot be created in production environment');
  }

  try {
    // Set custom claims if provided
    if (customClaims) {
      await admin.auth().setCustomUserClaims(uid, customClaims);
    }

    // Create a custom token
    const customToken = await admin.auth().createCustomToken(uid, customClaims);
    return customToken;
  } catch (error) {
    throw new Error(`Failed to create test token: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Get user information from Firebase Auth
 */
export const getUserInfo = async (uid: string): Promise<admin.auth.UserRecord | null> => {
  try {
    const userRecord = await admin.auth().getUser(uid);
    return userRecord;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no user record')) {
      return null;
    }
    throw error;
  }
};

/**
 * Set custom claims for a user (for tenant assignment, roles, etc.)
 */
export const setUserClaims = async (uid: string, claims: Record<string, any>): Promise<void> => {
  try {
    await admin.auth().setCustomUserClaims(uid, claims);
  } catch (error) {
    throw new Error(`Failed to set custom claims: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Validate if a user exists and is active
 */
export const validateUserExists = async (uid: string): Promise<boolean> => {
  try {
    const userRecord = await admin.auth().getUser(uid);
    return !userRecord.disabled;
  } catch (error) {
    return false;
  }
};

/**
 * Extract tenant context from authenticated user
 * This is a helper function that can be used in services
 */
export const getTenantContext = (user: AuthenticatedUser): { tenantId: string; uid: string } => {
  return {
    tenantId: user.tenantId,
    uid: user.uid
  };
};

/**
 * Generate a tenant-specific document ID
 * Useful for creating unique IDs within a tenant's scope
 */
export const generateTenantDocumentId = (tenantId: string, prefix?: string): string => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const prefixPart = prefix ? `${prefix}-` : '';
  return `${prefixPart}${tenantId.substring(0, 8)}-${timestamp}-${random}`;
};

/**
 * Validate tenant access for a resource
 * This can be used in services to ensure data isolation
 */
export const validateTenantAccess = (userTenantId: string, resourceTenantId: string): boolean => {
  return userTenantId === resourceTenantId;
};

/**
 * Create authentication headers for API requests (for testing)
 */
export const createAuthHeaders = (idToken: string): Record<string, string> => {
  return {
    'Authorization': `Bearer ${idToken}`,
    'Content-Type': 'application/json'
  };
};

/**
 * Parse tenant ID from various sources (for flexibility)
 */
export const parseTenantId = (source: string | admin.auth.DecodedIdToken): string | null => {
  if (typeof source === 'string') {
    return source.trim() || null;
  }

  // If it's a decoded token, extract tenant ID
  if (source.uid) {
    return source.uid;
  }

  if (source.customClaims?.tenantId) {
    return source.customClaims.tenantId as string;
  }

  return null;
};

/**
 * Check if user has specific permissions
 */
export const hasPermission = (user: AuthenticatedUser, permission: string): boolean => {
  if (!user.customClaims) {
    return false;
  }

  // Check if user has admin role (admin has all permissions)
  if (user.customClaims.role === 'admin') {
    return true;
  }

  // Check specific permissions array
  if (Array.isArray(user.customClaims.permissions)) {
    return user.customClaims.permissions.includes(permission);
  }

  return false;
};

/**
 * Get user's role from custom claims
 */
export const getUserRole = (user: AuthenticatedUser): string | null => {
  return user.customClaims?.role as string || null;
};

/**
 * Check if user is admin
 */
export const isAdmin = (user: AuthenticatedUser): boolean => {
  return getUserRole(user) === 'admin';
};

/**
 * Check if user is business owner (tenant owner)
 */
export const isBusinessOwner = (user: AuthenticatedUser): boolean => {
  const role = getUserRole(user);
  return role === 'business_owner' || role === 'owner';
};

/**
 * Sanitize tenant ID for use in database paths and file names
 */
export const sanitizeTenantId = (tenantId: string): string => {
  return tenantId
    .replace(/[^a-zA-Z0-9-_]/g, '-') // Replace invalid characters with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
    .toLowerCase();
};