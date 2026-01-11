import { Response } from 'express';
import { SuccessResponse, ErrorResponse } from '../types';

export const sendSuccess = <T>(res: Response, data: T, statusCode: number = 200): void => {
  const response: SuccessResponse<T> = {
    success: true,
    data,
    timestamp: new Date().toISOString()
  };
  res.status(statusCode).json(response);
};

export const sendError = (
  res: Response, 
  code: string, 
  message: string, 
  statusCode: number = 400,
  details?: any
): void => {
  const response: ErrorResponse = {
    success: false,
    error: {
      code,
      message,
      details
    },
    timestamp: new Date().toISOString()
  };
  res.status(statusCode).json(response);
};