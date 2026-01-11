import { Response } from 'express';
import { DashboardService } from '../services/DashboardService';
import { AuthenticatedRequest } from '../types';

export class DashboardController {
  private dashboardService: DashboardService;

  constructor() {
    this.dashboardService = new DashboardService();
  }

  /**
   * GET /v1/dashboard/interest-income
   * Get comprehensive interest income statistics
   */
  getInterestIncome = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const tenantId = req.user?.tenantId;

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
    } catch (error) {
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
  getDailyInterest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const tenantId = req.user?.tenantId;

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
    } catch (error) {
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
  getMonthlyInterest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const tenantId = req.user?.tenantId;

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
    } catch (error) {
      console.error('Error fetching monthly interest:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch monthly interest income'
      });
    }
  };
}
