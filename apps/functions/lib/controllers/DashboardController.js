"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardController = void 0;
const DashboardService_1 = require("../services/DashboardService");
class DashboardController {
    constructor() {
        /**
         * GET /v1/dashboard/interest-income
         * Get comprehensive interest income statistics
         */
        this.getInterestIncome = async (req, res) => {
            var _a;
            try {
                const tenantId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId;
                if (!tenantId) {
                    res.status(401).json({
                        success: false,
                        error: 'Unauthorized: No tenant ID found'
                    });
                    return;
                }
                const stats = await this.dashboardService.getInterestIncomeStats(tenantId);
                res.status(200).json({
                    success: true,
                    data: stats
                });
            }
            catch (error) {
                console.error('Error fetching interest income stats:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch interest income statistics'
                });
            }
        };
        /**
         * GET /v1/dashboard/daily-interest
         * Get total daily interest income
         */
        this.getDailyInterest = async (req, res) => {
            var _a;
            try {
                const tenantId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId;
                if (!tenantId) {
                    res.status(401).json({
                        success: false,
                        error: 'Unauthorized: No tenant ID found'
                    });
                    return;
                }
                const dailyInterest = await this.dashboardService.calculateDailyInterestIncome(tenantId);
                res.status(200).json({
                    success: true,
                    data: {
                        totalDailyInterestIncome: dailyInterest
                    }
                });
            }
            catch (error) {
                console.error('Error fetching daily interest:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch daily interest income'
                });
            }
        };
        /**
         * GET /v1/dashboard/monthly-interest
         * Get projected monthly interest income
         */
        this.getMonthlyInterest = async (req, res) => {
            var _a;
            try {
                const tenantId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId;
                if (!tenantId) {
                    res.status(401).json({
                        success: false,
                        error: 'Unauthorized: No tenant ID found'
                    });
                    return;
                }
                const monthlyInterest = await this.dashboardService.calculateMonthlyInterestIncome(tenantId);
                res.status(200).json({
                    success: true,
                    data: {
                        totalMonthlyInterestIncome: monthlyInterest
                    }
                });
            }
            catch (error) {
                console.error('Error fetching monthly interest:', error);
                res.status(500).json({
                    success: false,
                    error: 'Failed to fetch monthly interest income'
                });
            }
        };
        this.dashboardService = new DashboardService_1.DashboardService();
    }
}
exports.DashboardController = DashboardController;
//# sourceMappingURL=DashboardController.js.map