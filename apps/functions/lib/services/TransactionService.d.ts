import { Transaction, TransactionInput, Loan, ValidationResult } from '../types';
export declare class TransactionService {
    private db;
    private interestCalculationService;
    constructor();
    private getDb;
    /**
     * Adds a transaction to an existing loan (tenant-aware)
     * Requirements: 3.1, 3.4, 3.5
     */
    addTransaction(loanId: string, transactionData: TransactionInput, tenantId: string): Promise<Loan>;
    /**
     * Validates transaction data using Joi schema and custom business rules
     * Requirements: 3.1, 7.8
     */
    validateTransaction(transactionData: TransactionInput, loan?: Loan): ValidationResult;
    /**
     * Allocate payment (interest first, then principal)
     * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 8.1, 8.2, 8.3
     *
     * Simplified allocation without payment schedule:
     * 1. Pay outstanding interest first (from loan.outstandingInterest)
     * 2. Then pay principal (reducing loan.loanAmount - loan.principalPaid)
     */
    allocatePayment(paymentAmount: number, loan: Loan): {
        principalAllocated: number;
        interestAllocated: number;
        excessAmount: number;
    };
    /**
     * Validates that a loan exists and belongs to the tenant
     * Helper method for transaction operations
     */
    validateLoanExists(loanId: string, tenantId: string): Promise<boolean>;
    /**
     * Gets all transactions for a specific loan (tenant-aware)
     * Helper method for transaction analysis
     */
    getLoanTransactions(loanId: string, tenantId: string): Promise<Transaction[]>;
    /**
     * Record a new transaction with payment allocation
     * Requirements: 3.1, 3.2, 3.3, 3.7, 3.8, 4.6, 4.7, 12.2
     *
     * Simplified without payment schedule - allocates to interest first, then principal
     */
    recordTransaction(loanId: string, tenantId: string, transactionInput: TransactionInput, userId: string, interestCalculationService?: any): Promise<{
        loan: Loan;
        allocation: any;
        interestChange?: any;
    }>;
    /**
     * Process top-up transaction
     * Requirements: 9.1, 9.2, 9.4, 9.5, 9.6, 9.8
     *
     * Simplified without payment schedule - just updates principal and recalculates interest
     */
    processTopUp(loanId: string, tenantId: string, topUpAmount: number, transactionInput: TransactionInput, userId: string, interestCalculationService?: any): Promise<{
        loan: Loan;
        interestChange?: any;
    }>;
    /**
     * Calculate loan closure amount
     * Requirements: 7.1, 7.2, 7.3, 11.7
     *
     * Simplified without payment schedule:
     * - Principal outstanding = loanAmount - principalPaid
     * - Interest outstanding = current outstandingInterest
     * - Accrued interest = any additional interest from last accrual to closure date
     */
    calculateClosureAmount(loan: Loan, closureDate: Date, interestCalculationService: any): {
        principalOutstanding: number;
        interestOutstanding: number;
        accruedInterest: number;
        totalClosureAmount: number;
    };
    /**
     * Process loan closure
     * Requirements: 7.4, 7.5, 7.6, 7.7, 7.8
     *
     * Simplified without payment schedule - just marks loan as closed and updates totals
     */
    processLoanClosure(loanId: string, tenantId: string, closureAmount: number, transactionInput: TransactionInput, userId: string, interestCalculationService: any): Promise<Loan>;
    /**
     * Recalculate loan outstanding amounts based on all transactions
     * Helper method used after update/delete operations
     */
    private recalculateLoanOutstandings;
    /**
     * Update an existing transaction
     * Requirements: Transaction modification with outstanding recalculation
     */
    updateTransaction(loanId: string, transactionId: string, tenantId: string, transactionInput: TransactionInput, userId: string): Promise<{
        loan: Loan;
        transaction: Transaction;
    }>;
    /**
     * Delete a transaction
     * Requirements: Transaction deletion with outstanding recalculation
     */
    deleteTransaction(loanId: string, transactionId: string, tenantId: string): Promise<Loan>;
}
//# sourceMappingURL=TransactionService.d.ts.map