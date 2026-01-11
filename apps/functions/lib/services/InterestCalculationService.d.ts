import { Loan, PerPeriodInterest, InterestAccrual, LoanSummaryWithPerPeriod, ValidationResult } from '../types';
export interface AccruedInterest {
    fromDate: Date;
    toDate: Date;
    daysElapsed: number;
    principalAmount: number;
    accruedInterest: number;
    dailyInterestRate: number;
}
export interface PaymentScheduleItem {
    dueDate: Date;
    principalAmount: number;
    interestAmount: number;
    totalAmount: number;
    isPaid: boolean;
    paidDate?: Date;
    paidAmount?: number;
}
export interface PaymentSchedule {
    loanId: string;
    tenantId: string;
    totalPrincipal: number;
    totalInterest: number;
    totalAmount: number;
    schedule: PaymentScheduleItem[];
    createdAt: Date;
}
export interface InterestCalculationResult {
    totalInterest: number;
    totalAmount: number;
    dailyInterest: number;
    monthlyInterest: number;
    effectiveRate: number;
}
export declare class InterestCalculationService {
    /**
     * Calculate interest based on loan parameters
     */
    calculateInterest(principal: number, interestRate: number, tenure: number, tenureType: 'days' | 'months', interestType: 'simple' | 'compound', calculationType: 'daywise' | '15-day wise' | 'monthly'): InterestCalculationResult;
    /**
     * Calculate simple interest
     */
    private calculateSimpleInterest;
    /**
     * Calculate compound interest
     */
    private calculateCompoundInterest;
    /**
     * Generate payment schedule for a loan
     */
    generatePaymentSchedule(loan: Loan): PaymentSchedule;
    /**
     * Generate daily payment schedule
     */
    private generateDailySchedule;
    /**
     * Generate bi-monthly (15-day) payment schedule
     */
    private generateBiMonthlySchedule;
    /**
     * Generate monthly payment schedule
     */
    private generateMonthlySchedule;
    /**
     * Mark payments as paid based on existing transactions
     */
    private markPaidPayments;
    /**
     * Calculate next payment due date and amount
     */
    getNextPaymentDue(loan: Loan): {
        dueDate: Date;
        amount: number;
    } | null;
    /**
     * Calculate outstanding balance
     */
    calculateOutstandingBalance(loan: Loan): {
        principalOutstanding: number;
        interestOutstanding: number;
        totalOutstanding: number;
        paidPrincipal: number;
        paidInterest: number;
        totalPaid: number;
    };
    /**
     * Calculate overdue payments
     */
    getOverduePayments(loan: Loan): PaymentScheduleItem[];
    /**
     * Validate interest calculation parameters
     */
    validateInterestParameters(principal: number, interestRate: number, tenure: number, tenureType: 'days' | 'months', interestType: 'simple' | 'compound', calculationType: 'daywise' | '15-day wise' | 'monthly'): {
        isValid: boolean;
        errors: string[];
    };
    /**
     * Calculate accrued interest from last payment to current date for ongoing loans
     * Handles different calculation types (daywise, 15-day wise, monthly)
     */
    calculateAccruedInterest(loan: Loan, lastPaymentDate: Date, currentDate: Date): AccruedInterest;
    /**
     * Calculate pro-rated interest for partial periods
     * Supports all calculation types and handles edge cases
     */
    calculateProRatedInterest(principal: number, interestRate: number, days: number, calculationType: 'daywise' | '15-day wise' | 'monthly'): number;
    /**
     * Calculate interest for specific date range
     * Supports both simple and compound interest with all calculation frequencies
     */
    calculateInterestForPeriod(principal: number, interestRate: number, startDate: Date, endDate: Date, interestType: 'simple' | 'compound', calculationType: 'daywise' | '15-day wise' | 'monthly'): number;
    /**
     * Recalculate schedule after top-up with new principal
     * Adjusts remaining installments while maintaining original interest rate and calculation type
     */
    recalculateScheduleWithNewPrincipal(originalLoan: Loan, newPrincipal: number, remainingTenure: number): PaymentSchedule;
    /**
     * Generate daily schedule for top-up (helper method)
     */
    private generateDailyScheduleForTopUp;
    /**
     * Generate bi-monthly schedule for top-up (helper method)
     */
    private generateBiMonthlyScheduleForTopUp;
    /**
     * Generate monthly schedule for top-up (helper method)
     */
    private generateMonthlyScheduleForTopUp;
    /**
     * Calculate per-period interest amount
     * Formula: (Principal × Rate) / 100
     * Subtask 2.1
     */
    calculatePerPeriodInterest(principal: number, interestRate: number, calculationType: 'daywise' | '15-day wise' | 'monthly'): PerPeriodInterest;
    /**
     * Calculate total interest for full tenure
     * Subtask 2.2
     */
    calculateTotalInterestForTenure(perPeriodInterest: PerPeriodInterest, tenure: number, tenureType: 'days' | 'months', calculationType: 'daywise' | '15-day wise' | 'monthly'): number;
    /**
     * Calculate periods elapsed based on calculation type
     * Subtask 2.4
     */
    calculatePeriodsElapsed(startDate: Date, endDate: Date, calculationType: 'daywise' | '15-day wise' | 'monthly'): number;
    /**
     * Calculate next due date based on calculation type
     * Subtask 2.7
     */
    calculateNextDueDate(lastDate: Date, calculationType: 'daywise' | '15-day wise' | 'monthly'): Date;
    /**
     * Add interest on due date
     * Called by scheduled job or when viewing loan
     * Subtask 2.3
     */
    addInterestOnDueDate(loan: Loan, currentDate: Date): InterestAccrual | null;
    /**
     * Recalculate per-period interest after principal change
     * Subtask 2.5
     */
    recalculatePerPeriodInterest(oldPrincipal: number, newPrincipal: number, interestRate: number, calculationType: 'daywise' | '15-day wise' | 'monthly'): {
        oldPerPeriod: PerPeriodInterest;
        newPerPeriod: PerPeriodInterest;
        changeAmount: number;
        changePercentage: number;
    };
    /**
     * Get loan summary with per-period interest
     * Subtask 2.6
     */
    getLoanSummaryWithPerPeriod(loan: Loan, currentDate: Date): LoanSummaryWithPerPeriod;
    /**
     * Validate per-period interest formula
     * Requirements: 9.1
     */
    validatePerPeriodInterestFormula(principal: number, interestRate: number, calculationType: 'daywise' | '15-day wise' | 'monthly', expectedAmount: number): ValidationResult;
    /**
     * Validate total interest calculation
     * Requirements: 9.2
     */
    validateTotalInterestCalculation(perPeriodInterest: number, numberOfPeriods: number, expectedTotal: number): ValidationResult;
    /**
     * Validate accrued interest against per-period rate
     * Requirements: 9.3
     */
    validateAccruedInterest(perPeriodInterest: number, periodsElapsed: number, accruedInterest: number): ValidationResult;
    /**
     * Validate principal change recalculations
     * Requirements: 9.4
     */
    validatePrincipalChangeRecalculation(oldPrincipal: number, newPrincipal: number, interestRate: number, oldPerPeriodInterest: number, newPerPeriodInterest: number, calculationType: 'daywise' | '15-day wise' | 'monthly'): ValidationResult;
    /**
     * Comprehensive validation for all interest calculation parameters
     * Requirements: 9.5, 9.6, 9.7
     */
    validateInterestCalculationParameters(principal: number, interestRate: number, tenure: number, tenureType: 'days' | 'months', calculationType: 'daywise' | '15-day wise' | 'monthly'): ValidationResult;
    /**
     * Validate complete loan interest calculation
     * Combines all validation checks for comprehensive validation
     * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7
     */
    validateLoanInterestCalculation(loan: Loan): ValidationResult;
}
//# sourceMappingURL=InterestCalculationService.d.ts.map