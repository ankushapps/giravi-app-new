import { Loan, LoanInput, Item, Transaction, TransactionInput, LoanSummaryWithPerPeriod } from '../types';
import { PaymentSchedule } from './InterestCalculationService';
import { TransactionService } from './TransactionService';
/**
 * LoanService - Manages loan lifecycle with dynamic interest calculation
 *
 * Interest Calculation Approach:
 * - Interest is calculated on the outstanding principal amount
 * - Interest accrues per period (daily, 15-day, or monthly) based on interestCalculationType
 * - outstandingInterest field tracks accumulated interest not yet paid
 * - When principal is paid, per-period interest is recalculated based on new principal
 * - Payment scheduling is NOT used - interest is calculated dynamically based on time elapsed
 */
export declare class LoanService {
    private db;
    private fileUploadService;
    private interestCalculationService;
    transactionService: TransactionService;
    constructor();
    private getDb;
    /**
     * Creates a new loan with item processing and image uploads (tenant-aware)
     */
    createLoan(loanData: LoanInput, tenantId: string, userId: string, itemImages?: Express.Multer.File[]): Promise<Loan>;
    /**
     * Retrieves a loan by ID with complete data (tenant-aware)
     */
    getLoanById(id: string, tenantId: string): Promise<Loan | null>;
    /**
     * Retrieves a loan by ID with per-period interest and summary details
     */
    getLoanByIdWithPerPeriodDetails(id: string, tenantId: string): Promise<(Loan & {
        summary: LoanSummaryWithPerPeriod;
    }) | null>;
    /**
     * Calculates total worth of all items (for reference purposes)
     */
    calculateTotalItemWorth(items: Item[]): number;
    /**
     * Creates initial transaction for loan creation
     */
    createInitialTransaction(amount: number, loanDate: string, tenantId: string, loanId: string, userId: string): Transaction;
    /**
     * Processes loan items with image uploads (tenant-aware)
     */
    private processLoanItems;
    /**
     * Gets customer data and validates tenant access
     */
    private getCustomerData;
    /**
     * Generate payment schedule for a loan
     */
    generatePaymentSchedule(loan: Loan): PaymentSchedule;
    /**
     * Get next payment due for a loan
     */
    getNextPaymentDue(loan: Loan): {
        dueDate: Date;
        amount: number;
    } | null;
    /**
     * Calculate outstanding balance for a loan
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
     * Get overdue payments for a loan
     */
    getOverduePayments(loan: Loan): any[];
    /**
     * Calculate interest for loan parameters
     */
    calculateInterest(principal: number, interestRate: number, tenure: number, tenureType: 'days' | 'months', interestType: 'simple' | 'compound', calculationType: 'daywise' | '15-day wise' | 'monthly'): import("./InterestCalculationService").InterestCalculationResult;
    /**
     * Get all loans for a tenant with pagination and search (tenant-aware)
     */
    getAllLoans(tenantId: string, page?: number, limit?: number, search?: string): Promise<{
        loans: Loan[];
        pagination: {
            currentPage: number;
            totalPages: number;
            totalItems: number;
            itemsPerPage: number;
            hasNextPage: boolean;
            hasPrevPage: boolean;
        };
    }>;
    /**
     * Get loan with calculated interest information
     */
    getLoanWithInterestInfo(id: string, tenantId: string): Promise<(Loan & {
        paymentSchedule: PaymentSchedule;
        nextPaymentDue: {
            dueDate: Date;
            amount: number;
        } | null;
        outstandingBalance: any;
        overduePayments: any[];
    }) | null>;
    /**
     * Record payment transaction
     * Requirements: 3.1, 3.7, 4.6
     *
     * Note: Payment allocation is now simplified - interest is paid first from outstandingInterest,
     * then remaining amount goes to principal. No payment schedule needed.
     */
    recordPayment(loanId: string, tenantId: string, transactionInput: TransactionInput, userId: string): Promise<{
        loan: Loan;
        allocation: any;
        interestChange?: any;
    }>;
    /**
     * Process top-up
     * Requirements: 9.1, 9.3
     *
     * Note: Top-up increases the principal and recalculates per-period interest.
     * No payment schedule regeneration needed.
     */
    processTopUp(loanId: string, tenantId: string, topUpAmount: number, transactionInput: TransactionInput, userId: string): Promise<{
        loan: Loan;
        interestChange?: any;
    }>;
    /**
     * Get loan closure details
     * Requirements: 7.1, 7.2, 7.3
     *
     * Note: Closure amount is calculated based on:
     * - Outstanding principal (loanAmount - principalPaid)
     * - Outstanding interest (accumulated in outstandingInterest field)
     * - Any additional accrued interest up to closure date
     */
    getLoanClosureDetails(loanId: string, tenantId: string, closureDate?: Date): Promise<{
        loan: Loan;
        closureAmount: number;
        breakdown: {
            principalOutstanding: number;
            interestOutstanding: number;
            accruedInterest: number;
        };
    }>;
    /**
     * Close loan
     * Requirements: 7.4, 7.5, 7.6
     *
     * Note: Loan closure pays off all outstanding principal and interest.
     * No payment schedule updates needed.
     */
    closeLoan(loanId: string, tenantId: string, closureAmount: number, transactionInput: TransactionInput, userId: string): Promise<Loan>;
    /**
     * Get loan with complete payment information
     * Requirements: 5.1, 5.2, 5.3, 5.7, 6.7
     *
     * Note: Payment info is calculated dynamically based on:
     * - Current outstanding principal
     * - Outstanding interest accumulated in outstandingInterest field
     * - Next interest due date from nextInterestDueDate field
     */
    getLoanWithPaymentInfo(loanId: string, tenantId: string): Promise<any>;
    /**
     * Get all loans for a specific customer (tenant-aware)
     */
    getLoansByCustomer(customerId: string, tenantId: string): Promise<Loan[]>;
}
//# sourceMappingURL=LoanService.d.ts.map