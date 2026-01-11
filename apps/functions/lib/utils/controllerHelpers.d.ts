import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
/**
 * Utility functions for controllers to handle common tenant-aware operations
 */
/**
 * Extract and validate tenant ID from authenticated request
 * Returns tenant ID if valid, or sends error response and returns null
 */
export declare const extractTenantId: (req: AuthenticatedRequest, res: Response) => string | null;
/**
 * Validate required string parameter
 */
export declare const validateRequiredParam: (param: string | undefined, paramName: string, res: Response) => string | null;
/**
 * Validate and parse pagination parameters
 */
export declare const validatePagination: (page: string | undefined, limit: string | undefined, res: Response) => {
    page: number;
    limit: number;
} | null;
/**
 * Create structured log context for tenant-aware operations
 */
export declare const createLogContext: (req: AuthenticatedRequest, additionalContext?: Record<string, any>) => Record<string, any>;
/**
 * Enhanced error logging with tenant context
 */
export declare const logError: (message: string, error: unknown, req: AuthenticatedRequest, additionalContext?: Record<string, any>) => void;
/**
 * Success logging with tenant context
 */
export declare const logSuccess: (message: string, req: AuthenticatedRequest, additionalContext?: Record<string, any>) => void;
//# sourceMappingURL=controllerHelpers.d.ts.map