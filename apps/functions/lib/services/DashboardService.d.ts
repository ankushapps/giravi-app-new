export interface InterestIncomeStats {
    totalDailyInterestIncome: number;
    totalMonthlyInterestIncome: number;
    breakdown: {
        daywise: {
            count: number;
            totalDailyInterest: number;
        };
        fifteenDayWise: {
            count: number;
            totalDailyInterest: number;
        };
        monthly: {
            count: number;
            totalDailyInterest: number;
        };
    };
}
export declare class DashboardService {
    private interestCalculationService;
    constructor();
    /**
     * Calculate total daily interest income across all active loans
     * Subtask 11.1: Sum per-period interest for all daywise loans
     * Convert monthly and 15-day wise loans to daily equivalent
     */
    calculateDailyInterestIncome(tenantId: string): Promise<number>;
    /**
     * Calculate projected monthly interest income across all active loans
     * Subtask 11.2: Sum per-period interest for all monthly loans
     * Convert daywise loans to monthly equivalent (× 30)
     * Convert 15-day wise loans to monthly equivalent (× 2)
     */
    calculateMonthlyInterestIncome(tenantId: string): Promise<number>;
    /**
     * Get comprehensive interest income statistics
     * Includes both daily and monthly projections with breakdown by calculation type
     */
    getInterestIncomeStats(tenantId: string): Promise<InterestIncomeStats>;
    /**
     * Get all active loans for a tenant
     */
    private getActiveLoans;
}
//# sourceMappingURL=DashboardService.d.ts.map