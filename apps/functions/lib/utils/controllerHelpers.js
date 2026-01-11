"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logSuccess = exports.logError = exports.createLogContext = exports.validatePagination = exports.validateRequiredParam = exports.extractTenantId = void 0;
const response_1 = require("./response");
/**
 * Utility functions for controllers to handle common tenant-aware operations
 */
/**
 * Extract and validate tenant ID from authenticated request
 * Returns tenant ID if valid, or sends error response and returns null
 */
const extractTenantId = (req, res) => {
    if (!req.user) {
        (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
        return null;
    }
    if (!req.user.tenantId) {
        (0, response_1.sendError)(res, 'TENANT_ERROR', 'Tenant context not found', 403);
        return null;
    }
    return req.user.tenantId;
};
exports.extractTenantId = extractTenantId;
/**
 * Validate required string parameter
 */
const validateRequiredParam = (param, paramName, res) => {
    if (!param || typeof param !== 'string' || param.trim().length === 0) {
        (0, response_1.sendError)(res, 'VALIDATION_ERROR', `${paramName} is required`, 400);
        return null;
    }
    return param.trim();
};
exports.validateRequiredParam = validateRequiredParam;
/**
 * Validate and parse pagination parameters
 */
const validatePagination = (page, limit, res) => {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '10', 10);
    if (isNaN(pageNum) || pageNum < 1) {
        (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Page must be a positive integer', 400);
        return null;
    }
    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
        (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Limit must be between 1 and 100', 400);
        return null;
    }
    return { page: pageNum, limit: limitNum };
};
exports.validatePagination = validatePagination;
/**
 * Create structured log context for tenant-aware operations
 */
const createLogContext = (req, additionalContext) => {
    var _a, _b, _c;
    return Object.assign({ tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId, userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid, userEmail: (_c = req.user) === null || _c === void 0 ? void 0 : _c.email, path: req.path, method: req.method, timestamp: new Date().toISOString() }, additionalContext);
};
exports.createLogContext = createLogContext;
/**
 * Enhanced error logging with tenant context
 */
const logError = (message, error, req, additionalContext) => {
    console.error(message, Object.assign({ error: error instanceof Error ? error.message : 'Unknown error', stack: error instanceof Error ? error.stack : undefined }, (0, exports.createLogContext)(req, additionalContext)));
};
exports.logError = logError;
/**
 * Success logging with tenant context
 */
const logSuccess = (message, req, additionalContext) => {
    console.log(message, (0, exports.createLogContext)(req, additionalContext));
};
exports.logSuccess = logSuccess;
//# sourceMappingURL=controllerHelpers.js.map