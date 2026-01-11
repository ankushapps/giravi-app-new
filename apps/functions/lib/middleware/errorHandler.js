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
exports.errorHandler = void 0;
const logger = __importStar(require("firebase-functions/logger"));
const types_1 = require("../types");
const response_1 = require("../utils/response");
const errorHandler = (error, req, res, _next) => {
    logger.error('Error occurred:', {
        error: error.message,
        stack: error.stack,
        path: req.path,
        method: req.method,
        body: req.body,
        headers: req.headers,
        timestamp: new Date().toISOString()
    });
    // Handle multer errors
    if (error.message && error.message.includes('Invalid file type')) {
        return (0, response_1.sendError)(res, 'FILE_TYPE_ERROR', error.message, 400);
    }
    if (error.message && error.message.includes('File too large')) {
        return (0, response_1.sendError)(res, 'FILE_SIZE_ERROR', 'File size exceeds the 5MB limit', 400);
    }
    // Handle custom validation errors
    if (error instanceof types_1.CustomValidationError) {
        return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400, { field: error.field });
    }
    // Handle not found errors
    if (error instanceof types_1.NotFoundError) {
        return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
    }
    // Handle Joi validation errors
    if (error.isJoi) {
        const validationErrors = error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message
        }));
        return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Request validation failed', 400, validationErrors);
    }
    // Handle Firebase errors
    if (error.code && error.code.startsWith('auth/')) {
        return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', error.message, 401);
    }
    if (error.code && error.code.startsWith('permission-denied')) {
        return (0, response_1.sendError)(res, 'PERMISSION_DENIED', 'Insufficient permissions', 403);
    }
    // Handle Firebase Admin SDK errors
    if (error.code && error.code.includes('not-found')) {
        return (0, response_1.sendError)(res, 'NOT_FOUND', 'Resource not found', 404);
    }
    // Default server error
    return (0, response_1.sendError)(res, 'INTERNAL_SERVER_ERROR', error, 500);
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map