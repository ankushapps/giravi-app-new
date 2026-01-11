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
exports.requireAdminAccess = exports.requireTenantAccess = exports.validateTenantId = exports.extractTenantId = exports.authenticateUser = void 0;
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const response_1 = require("../utils/response");
/**
 * Authentication middleware to verify Firebase ID tokens and extract tenant information
 * This middleware will be applied to all protected routes
 */
const authenticateUser = async (req, res, next) => {
    try {
        // Extract Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            logger.warn('Missing Authorization header', {
                path: req.path,
                method: req.method,
                ip: req.ip
            });
            return (0, response_1.sendError)(res, 'MISSING_AUTH_HEADER', 'Authorization header is required', 401);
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
            return (0, response_1.sendError)(res, 'INVALID_AUTH_FORMAT', 'Authorization header must be in format: Bearer <token>', 401);
        }
        const idToken = tokenMatch[1];
        // Verify the Firebase ID token
        let decodedToken;
        try {
            decodedToken = await admin.auth().verifyIdToken(idToken);
        }
        catch (error) {
            logger.warn('Invalid Firebase ID token', {
                path: req.path,
                method: req.method,
                error: error instanceof Error ? error.message : 'Unknown error',
                ip: req.ip
            });
            if (error instanceof Error) {
                if (error.message.includes('expired')) {
                    return (0, response_1.sendError)(res, 'TOKEN_EXPIRED', 'Authentication token has expired', 401);
                }
                if (error.message.includes('invalid')) {
                    return (0, response_1.sendError)(res, 'INVALID_TOKEN', 'Invalid authentication token', 401);
                }
            }
            return (0, response_1.sendError)(res, 'AUTH_VERIFICATION_FAILED', 'Failed to verify authentication token', 401);
        }
        // Extract tenant ID using the user's UID as tenant ID
        // In the future, this could be enhanced to use custom claims for more complex tenant mapping
        const tenantId = (0, exports.extractTenantId)(decodedToken);
        if (!tenantId) {
            logger.error('Failed to extract tenant ID from token', {
                uid: decodedToken.uid,
                path: req.path,
                method: req.method
            });
            return (0, response_1.sendError)(res, 'TENANT_EXTRACTION_FAILED', 'Failed to determine tenant context', 403);
        }
        // Create authenticated user object
        const authenticatedUser = {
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
    }
    catch (error) {
        logger.error('Authentication middleware error', {
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
            path: req.path,
            method: req.method
        });
        return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'Internal authentication error', 500);
    }
};
exports.authenticateUser = authenticateUser;
/**
 * Extract tenant ID from decoded Firebase token
 * Strategy: Use user UID as tenant ID (each user is their own tenant)
 * Alternative strategies can be implemented here for different tenant models
 */
const extractTenantId = (decodedToken) => {
    var _a;
    // Strategy 1: Use UID as tenant ID (default - each user is their own tenant)
    if (decodedToken.uid) {
        return decodedToken.uid;
    }
    // Strategy 2: Use custom claims (if implemented in the future)
    if ((_a = decodedToken.customClaims) === null || _a === void 0 ? void 0 : _a.tenantId) {
        return decodedToken.customClaims.tenantId;
    }
    // Strategy 3: Extract from email domain (if needed for organization-based tenancy)
    // if (decodedToken.email) {
    //   const domain = decodedToken.email.split('@')[1];
    //   return domain;
    // }
    return null;
};
exports.extractTenantId = extractTenantId;
/**
 * Utility function to validate tenant ID format
 */
const validateTenantId = (tenantId) => {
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
exports.validateTenantId = validateTenantId;
/**
 * Middleware to check if user has access to a specific tenant's resources
 * This can be used for additional authorization checks beyond basic authentication
 */
const requireTenantAccess = (requiredTenantId) => {
    return (req, res, next) => {
        if (!req.user) {
            return (0, response_1.sendError)(res, 'UNAUTHENTICATED', 'User not authenticated', 401);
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
            return (0, response_1.sendError)(res, 'TENANT_ACCESS_DENIED', 'Access denied for this tenant', 403);
        }
        next();
    };
};
exports.requireTenantAccess = requireTenantAccess;
/**
 * Optional middleware for admin-only access
 * Checks for admin role in custom claims
 */
const requireAdminAccess = (req, res, next) => {
    var _a, _b, _c;
    if (!req.user) {
        return (0, response_1.sendError)(res, 'UNAUTHENTICATED', 'User not authenticated', 401);
    }
    const isAdmin = ((_a = req.user.customClaims) === null || _a === void 0 ? void 0 : _a.role) === 'admin' ||
        ((_c = (_b = req.user.customClaims) === null || _b === void 0 ? void 0 : _b.permissions) === null || _c === void 0 ? void 0 : _c.includes('admin'));
    if (!isAdmin) {
        logger.warn('Admin access denied', {
            uid: req.user.uid,
            tenantId: req.user.tenantId,
            customClaims: req.user.customClaims,
            path: req.path,
            method: req.method
        });
        return (0, response_1.sendError)(res, 'ADMIN_ACCESS_DENIED', 'Admin access required', 403);
    }
    next();
};
exports.requireAdminAccess = requireAdminAccess;
//# sourceMappingURL=auth.js.map