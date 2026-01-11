"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const DashboardController_1 = require("../controllers/DashboardController");
const router = (0, express_1.Router)();
const dashboardController = new DashboardController_1.DashboardController();
// Note: Authentication is handled by the parent router in routes/index.ts
// Get comprehensive interest income statistics
router.get('/interest-income', dashboardController.getInterestIncome);
// Get total daily interest income
router.get('/daily-interest', dashboardController.getDailyInterest);
// Get projected monthly interest income
router.get('/monthly-interest', dashboardController.getMonthlyInterest);
exports.default = router;
//# sourceMappingURL=dashboardRoutes.js.map