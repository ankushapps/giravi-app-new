import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class TransactionController {
    private transactionService;
    private loanService;
    constructor();
    private getTransactionService;
    private getLoanService;
    /**
     * Add a transaction to an existing loan with tenant validation
     * POST /v1/loans/:loanId/transactions
     * Requirements: 3.1, 3.4, 3.5
     */
    addTransaction(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Record a payment transaction with allocation details
     * POST /v1/loans/:loanId/transactions
     * Requirements: 3.1, 3.7, 12.1
     */
    recordTransaction(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get all transactions for a loan
     * GET /v1/loans/:loanId/transactions
     * Requirements: 3.8, 12.3
     */
    getTransactions(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get a specific transaction by ID
     * GET /v1/loans/:loanId/transactions/:transactionId
     * Requirements: 3.8, 12.3
     */
    getTransactionById(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Update an existing transaction
     * PUT /v1/loans/:loanId/transactions/:transactionId
     */
    updateTransaction(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Delete a transaction
     * DELETE /v1/loans/:loanId/transactions/:transactionId
     */
    deleteTransaction(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=TransactionController.d.ts.map