import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { sendError } from './response';

/**
 * Utility functions for controllers to handle common tenant-aware operations
 */

/**
 * Extract and validate tenant ID from authenticated request
 * Returns tenant ID if valid, or sends error response and returns null
 */
export const extractTenantId = (req: AuthenticatedRequest, res: Response): string | null => {
  if (!req.user) {
    sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
    return null;
  }

  if (!req.user.tenantId) {
    sendError(res, 'TENANT_ERROR', 'Tenant context not found', 403);
    return null;
  }

  return req.user.tenantId;
};

/**
 * Validate required string parameter
 */
export const validateRequiredParam = (
  param: string | undefined, 
  paramName: string, 
  res: Response
): string | null => {
  if (!param || typeof param !== 'string' || param.trim().length === 0) {
    sendError(res, 'VALIDATION_ERROR', `${paramName} is required`, 400);
    return null;
  }
  return param.trim();
};

/**
 * Validate and parse pagination parameters
 */
export const validatePagination = (
  page: string | undefined, 
  limit: string | undefined, 
  res: Response
): { page: number; limit: number } | null => {
  const pageNum = parseInt(page || '1', 10);
  const limitNum = parseInt(limit || '10', 10);

  if (isNaN(pageNum) || pageNum < 1) {
    sendError(res, 'VALIDATION_ERROR', 'Page must be a positive integer', 400);
    return null;
  }

  if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
    sendError(res, 'VALIDATION_ERROR', 'Limit must be between 1 and 100', 400);
    return null;
  }

  return { page: pageNum, limit: limitNum };
};

/**
 * Create structured log context for tenant-aware operations
 */
export const createLogContext = (
  req: AuthenticatedRequest, 
  additionalContext?: Record<string, any>
): Record<string, any> => {
  return {
    tenantId: req.user?.tenantId,
    userId: req.user?.uid,
    userEmail: req.user?.email,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
    ...additionalContext
  };
};

/**
 * Enhanced error logging with tenant context
 */
export const logError = (
  message: string, 
  error: unknown, 
  req: AuthenticatedRequest, 
  additionalContext?: Record<string, any>
): void => {
  console.error(message, {
    error: error instanceof Error ? error.message : 'Unknown error',
    stack: error instanceof Error ? error.stack : undefined,
    ...createLogContext(req, additionalContext)
  });
};

/**
 * Success logging with tenant context
 */
export const logSuccess = (
  message: string, 
  req: AuthenticatedRequest, 
  additionalContext?: Record<string, any>
): void => {
  console.log(message, createLogContext(req, additionalContext));
};