import { Request, Response, NextFunction } from 'express';
import * as logger from 'firebase-functions/logger';
import { CustomValidationError, NotFoundError } from '../types';
import { sendError } from '../utils/response';

export const errorHandler = (error: any, req: Request, res: Response, _next: NextFunction) => {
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
    return sendError(res, 'FILE_TYPE_ERROR', error.message, 400);
  }

  if (error.message && error.message.includes('File too large')) {
    return sendError(res, 'FILE_SIZE_ERROR', 'File size exceeds the 5MB limit', 400);
  }

  // Handle custom validation errors
  if (error instanceof CustomValidationError) {
    return sendError(res, 'VALIDATION_ERROR', error.message, 400, { field: error.field });
  }

  // Handle not found errors
  if (error instanceof NotFoundError) {
    return sendError(res, 'NOT_FOUND', error.message, 404);
  }

  // Handle Joi validation errors
  if (error.isJoi) {
    const validationErrors = error.details.map((detail: any) => ({
      field: detail.path.join('.'),
      message: detail.message
    }));
    return sendError(res, 'VALIDATION_ERROR', 'Request validation failed', 400, validationErrors);
  }

  // Handle Firebase errors
  if (error.code && error.code.startsWith('auth/')) {
    return sendError(res, 'AUTHENTICATION_ERROR', error.message, 401);
  }

  if (error.code && error.code.startsWith('permission-denied')) {
    return sendError(res, 'PERMISSION_DENIED', 'Insufficient permissions', 403);
  }

  // Handle Firebase Admin SDK errors
  if (error.code && error.code.includes('not-found')) {
    return sendError(res, 'NOT_FOUND', 'Resource not found', 404);
  }

  // Default server error
  return sendError(res, 'INTERNAL_SERVER_ERROR', error, 500);
};