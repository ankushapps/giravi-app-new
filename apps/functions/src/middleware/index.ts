// Middleware exports for easy importing
export { errorHandler } from './errorHandler';
export { 
  authenticateUser, 
  extractTenantId, 
  validateTenantId, 
  requireTenantAccess, 
  requireAdminAccess 
} from './auth';