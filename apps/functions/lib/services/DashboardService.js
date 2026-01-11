"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardService = void 0;
const admin = __importStar(require("firebase-admin"));
const InterestCalculationService_1 = require("./InterestCalculationService");
class DashboardService {
    constructor() {
        this.interestCalculationService = new InterestCalculationService_1.InterestCalculationService();
    }
    /**
     * Calculate total daily interest income across all active loans
     * Subtask 11.1: Sum per-period interest for all daywise loans
     * Convert monthly and 15-day wise loans to daily equivalent
     */
    async calculateDailyInterestIncome(tenantId) {
        const loans = await this.getActiveLoans(tenantId);
        let totalDailyInterest = 0;
        for (const loan of loans) {
            const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
            // Calculate per-period interest
            const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(currentPrincipal, loan.interestRate, loan.interestCalculationType);
            // Convert to daily equivalent
            let dailyInterest;
            switch (loan.interestCalculationType) {
                case 'daywise':
                    // Already daily
                    dailyInterest = perPeriodInterest.amount;
                    break;
                case '15-day wise':
                    // Convert 15-day to daily: divide by 15
                    dailyInterest = perPeriodInterest.amount / 15;
                    break;
                case 'monthly':
                    // Convert monthly to daily: divide by 30
                    dailyInterest = perPeriodInterest.amount / 30;
                    break;
                default:
                    dailyInterest = 0;
            }
            totalDailyInterest += dailyInterest;
        }
        return totalDailyInterest;
    }
    /**
     * Calculate projected monthly interest income across all active loans
     * Subtask 11.2: Sum per-period interest for all monthly loans
     * Convert daywise loans to monthly equivalent (× 30)
     * Convert 15-day wise loans to monthly equivalent (× 2)
     */
    async calculateMonthlyInterestIncome(tenantId) {
        const loans = await this.getActiveLoans(tenantId);
        let totalMonthlyInterest = 0;
        for (const loan of loans) {
            const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
            // Calculate per-period interest
            const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(currentPrincipal, loan.interestRate, loan.interestCalculationType);
            // Convert to monthly equivalent
            let monthlyInterest;
            switch (loan.interestCalculationType) {
                case 'daywise':
                    // Convert daily to monthly: multiply by 30
                    monthlyInterest = perPeriodInterest.amount * 30;
                    break;
                case '15-day wise':
                    // Convert 15-day to monthly: multiply by 2
                    monthlyInterest = perPeriodInterest.amount * 2;
                    break;
                case 'monthly':
                    // Already monthly
                    monthlyInterest = perPeriodInterest.amount;
                    break;
                default:
                    monthlyInterest = 0;
            }
            totalMonthlyInterest += monthlyInterest;
        }
        return totalMonthlyInterest;
    }
    /**
     * Get comprehensive interest income statistics
     * Includes both daily and monthly projections with breakdown by calculation type
     */
    async getInterestIncomeStats(tenantId) {
        const loans = await this.getActiveLoans(tenantId);
        const breakdown = {
            daywise: { count: 0, totalDailyInterest: 0 },
            fifteenDayWise: { count: 0, totalDailyInterest: 0 },
            monthly: { count: 0, totalDailyInterest: 0 }
        };
        let totalDailyInterest = 0;
        for (const loan of loans) {
            const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
            // Calculate per-period interest
            const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(currentPrincipal, loan.interestRate, loan.interestCalculationType);
            // Convert to daily equivalent and update breakdown
            let dailyInterest;
            switch (loan.interestCalculationType) {
                case 'daywise':
                    dailyInterest = perPeriodInterest.amount;
                    breakdown.daywise.count++;
                    breakdown.daywise.totalDailyInterest += dailyInterest;
                    break;
                case '15-day wise':
                    dailyInterest = perPeriodInterest.amount / 15;
                    breakdown.fifteenDayWise.count++;
                    breakdown.fifteenDayWise.totalDailyInterest += dailyInterest;
                    break;
                case 'monthly':
                    dailyInterest = perPeriodInterest.amount / 30;
                    breakdown.monthly.count++;
                    breakdown.monthly.totalDailyInterest += dailyInterest;
                    break;
                default:
                    dailyInterest = 0;
            }
            totalDailyInterest += dailyInterest;
        }
        // Calculate monthly projection (daily × 30)
        const totalMonthlyInterest = totalDailyInterest * 30;
        return {
            totalDailyInterestIncome: totalDailyInterest,
            totalMonthlyInterestIncome: totalMonthlyInterest,
            breakdown
        };
    }
    /**
     * Get all active loans for a tenant
     */
    async getActiveLoans(tenantId) {
        const db = admin.firestore();
        const loansSnapshot = await db
            .collection('loans')
            .where('tenantId', '==', tenantId)
            .where('status', '==', 'active')
            .get();
        return loansSnapshot.docs.map((doc) => (Object.assign({ id: doc.id }, doc.data())));
    }
}
exports.DashboardService = DashboardService;
//# sourceMappingURL=DashboardService.js.map