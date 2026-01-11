import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class LoanController {
    private loanService;
    constructor();
    private getLoanService;
    /**
     * Create a new loan with items and image uploads (tenant-aware)
     * POST /v1/loans
     */
    createLoan(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get a loan by ID with complete data and tenant validation
     * GET /v1/loans/:id
     */
    getLoanById(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get all loans for the authenticated tenant with pagination and search
     * GET /v1/loans
     */
    getAllLoans(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get all loans for a specific customer (tenant-aware)
     * GET /v1/loans/customer/:customerId
     */
    getLoansByCustomer(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get loan with detailed payment information including schedule, next payment, and overdue payments
     * GET /v1/loans/:id/details
     */
    getLoanDetails(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get payment schedule for a loan
     * GET /v1/loans/:id/schedule
     */
    getPaymentSchedule(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Calculate interest for given parameters (utility endpoint)
     * POST /v1/loans/calculate-interest
     */
    calculateInterest(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get interest history for a loan (tenant-aware)
     * GET /v1/loans/:loanId/interest-history
     */
    getInterestHistory(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=LoanController.d.ts.map