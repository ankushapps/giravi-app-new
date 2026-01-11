"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeTenantId = exports.isBusinessOwner = exports.isAdmin = exports.getUserRole = exports.hasPermission = exports.parseTenantId = exports.createAuthHeaders = exports.validateTenantAccess = exports.generateTenantDocumentId = exports.getTenantContext = exports.validateUserExists = exports.setUserClaims = exports.getUserInfo = exports.createTestToken = void 0;
const admin = __importStar(require("firebase-admin"));
/**
 * Utility functions for authentication and tenant management
 */
/**
 * Create a test Firebase ID token for development/testing
 * This should only be used in development environments
 */
const createTestToken = async (uid, customClaims) => {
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
    }
    catch (error) {
        throw new Error(`Failed to create test token: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};
exports.createTestToken = createTestToken;
/**
 * Get user information from Firebase Auth
 */
const getUserInfo = async (uid) => {
    try {
        const userRecord = await admin.auth().getUser(uid);
        return userRecord;
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('no user record')) {
            return null;
        }
        throw error;
    }
};
exports.getUserInfo = getUserInfo;
/**
 * Set custom claims for a user (for tenant assignment, roles, etc.)
 */
const setUserClaims = async (uid, claims) => {
    try {
        await admin.auth().setCustomUserClaims(uid, claims);
    }
    catch (error) {
        throw new Error(`Failed to set custom claims: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};
exports.setUserClaims = setUserClaims;
/**
 * Validate if a user exists and is active
 */
const validateUserExists = async (uid) => {
    try {
        const userRecord = await admin.auth().getUser(uid);
        return !userRecord.disabled;
    }
    catch (error) {
        return false;
    }
};
exports.validateUserExists = validateUserExists;
/**
 * Extract tenant context from authenticated user
 * This is a helper function that can be used in services
 */
const getTenantContext = (user) => {
    return {
        tenantId: user.tenantId,
        uid: user.uid
    };
};
exports.getTenantContext = getTenantContext;
/**
 * Generate a tenant-specific document ID
 * Useful for creating unique IDs within a tenant's scope
 */
const generateTenantDocumentId = (tenantId, prefix) => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const prefixPart = prefix ? `${prefix}-` : '';
    return `${prefixPart}${tenantId.substring(0, 8)}-${timestamp}-${random}`;
};
exports.generateTenantDocumentId = generateTenantDocumentId;
/**
 * Validate tenant access for a resource
 * This can be used in services to ensure data isolation
 */
const validateTenantAccess = (userTenantId, resourceTenantId) => {
    return userTenantId === resourceTenantId;
};
exports.validateTenantAccess = validateTenantAccess;
/**
 * Create authentication headers for API requests (for testing)
 */
const createAuthHeaders = (idToken) => {
    return {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json'
    };
};
exports.createAuthHeaders = createAuthHeaders;
/**
 * Parse tenant ID from various sources (for flexibility)
 */
const parseTenantId = (source) => {
    var _a;
    if (typeof source === 'string') {
        return source.trim() || null;
    }
    // If it's a decoded token, extract tenant ID
    if (source.uid) {
        return source.uid;
    }
    if ((_a = source.customClaims) === null || _a === void 0 ? void 0 : _a.tenantId) {
        return source.customClaims.tenantId;
    }
    return null;
};
exports.parseTenantId = parseTenantId;
/**
 * Check if user has specific permissions
 */
const hasPermission = (user, permission) => {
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
exports.hasPermission = hasPermission;
/**
 * Get user's role from custom claims
 */
const getUserRole = (user) => {
    var _a;
    return ((_a = user.customClaims) === null || _a === void 0 ? void 0 : _a.role) || null;
};
exports.getUserRole = getUserRole;
/**
 * Check if user is admin
 */
const isAdmin = (user) => {
    return (0, exports.getUserRole)(user) === 'admin';
};
exports.isAdmin = isAdmin;
/**
 * Check if user is business owner (tenant owner)
 */
const isBusinessOwner = (user) => {
    const role = (0, exports.getUserRole)(user);
    return role === 'business_owner' || role === 'owner';
};
exports.isBusinessOwner = isBusinessOwner;
/**
 * Sanitize tenant ID for use in database paths and file names
 */
const sanitizeTenantId = (tenantId) => {
    return tenantId
        .replace(/[^a-zA-Z0-9-_]/g, '-') // Replace invalid characters with hyphens
        .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
        .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
        .toLowerCase();
};
exports.sanitizeTenantId = sanitizeTenantId;
//# sourceMappingURL=auth.js.map