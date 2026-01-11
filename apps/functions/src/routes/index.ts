import { Router } from 'express';
import { authenticateUser } from '../middleware/auth';
import customerRoutes from './customerRoutes';
import loanRoutes from './loanRoutes';
import uploadFileRoutes from './uploadFileRoutes';
import dashboardRoutes from './dashboardRoutes';
import invoiceRoutes from './invoiceRoutes';

const router = Router();

// Apply authentication middleware to all routes
// This ensures all API endpoints require valid Firebase authentication
router.use(authenticateUser);

// File upload routes (protected)
// router.use('/files', uploadFileRoutes);

// Customer routes (protected)
router.use('/customers', customerRoutes);

// Loan routes (protected)
router.use('/loans', loanRoutes);

// Dashboard routes (protected)
router.use('/dashboard', dashboardRoutes);

// Invoice routes (protected)
router.use('/invoices', invoiceRoutes);

export default router;