import * as admin from 'firebase-admin';
import { Loan } from '../types';
import { InterestCalculationService } from './InterestCalculationService';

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

export class DashboardService {
  private interestCalculationService: InterestCalculationService;

  constructor() {
    this.interestCalculationService = new InterestCalculationService();
  }

  /**
   * Calculate total daily interest income across all active loans
   * Subtask 11.1: Sum per-period interest for all daywise loans
   * Convert monthly and 15-day wise loans to daily equivalent
   */
  async calculateDailyInterestIncome(tenantId: string): Promise<number> {
    const loans = await this.getActiveLoans(tenantId);
    
    let totalDailyInterest = 0;

    for (const loan of loans) {
      const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
      
      // Calculate per-period interest
      const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(
        currentPrincipal,
        loan.interestRate,
        loan.interestCalculationType
      );

      // Convert to daily equivalent
      let dailyInterest: number;
      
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
  async calculateMonthlyInterestIncome(tenantId: string): Promise<number> {
    const loans = await this.getActiveLoans(tenantId);
    
    let totalMonthlyInterest = 0;

    for (const loan of loans) {
      const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
      
      // Calculate per-period interest
      const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(
        currentPrincipal,
        loan.interestRate,
        loan.interestCalculationType
      );

      // Convert to monthly equivalent
      let monthlyInterest: number;
      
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
  async getInterestIncomeStats(tenantId: string): Promise<InterestIncomeStats> {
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
      const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(
        currentPrincipal,
        loan.interestRate,
        loan.interestCalculationType
      );

      // Convert to daily equivalent and update breakdown
      let dailyInterest: number;
      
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
  private async getActiveLoans(tenantId: string): Promise<Loan[]> {
    const db = admin.firestore();
    const loansSnapshot = await db
      .collection('loans')
      .where('tenantId', '==', tenantId)
      .where('status', '==', 'active')
      .get();

    return loansSnapshot.docs.map((doc: admin.firestore.QueryDocumentSnapshot) => ({
      id: doc.id,
      ...doc.data()
    })) as Loan[];
  }
}
