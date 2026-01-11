import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';

const router = Router();
const dashboardController = new DashboardController();

// Note: Authentication is handled by the parent router in routes/index.ts

// Get comprehensive interest income statistics
router.get('/interest-income', dashboardController.getInterestIncome);

// Get total daily interest income
router.get('/daily-interest', dashboardController.getDailyInterest);

// Get projected monthly interest income
router.get('/monthly-interest', dashboardController.getMonthlyInterest);

export default router;
