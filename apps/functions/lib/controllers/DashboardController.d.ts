import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class DashboardController {
    private dashboardService;
    constructor();
    /**
     * GET /v1/dashboard/interest-income
     * Get comprehensive interest income statistics
     */
    getInterestIncome: (req: AuthenticatedRequest, res: Response) => Promise<void>;
    /**
     * GET /v1/dashboard/daily-interest
     * Get total daily interest income
     */
    getDailyInterest: (req: AuthenticatedRequest, res: Response) => Promise<void>;
    /**
     * GET /v1/dashboard/monthly-interest
     * Get projected monthly interest income
     */
    getMonthlyInterest: (req: AuthenticatedRequest, res: Response) => Promise<void>;
}
//# sourceMappingURL=DashboardController.d.ts.map