import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class PaymentController {
    private loanService;
    private paymentScheduleService;
    constructor();
    private getLoanService;
    private getPaymentScheduleService;
    /**
     * Get payment schedule for a loan
     * GET /v1/loans/:loanId/payment-schedule
     * Requirements: 10.4, 10.5, 12.4
     */
    getPaymentSchedule(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get next payment due for a loan
     * GET /v1/loans/:loanId/next-payment
     * Requirements: 2.8
     */
    getNextPaymentDue(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get overdue payments for a loan
     * GET /v1/loans/:loanId/overdue-payments
     * Requirements: 6.1, 6.2, 6.3, 6.7
     */
    getOverduePayments(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get loan closure details
     * GET /v1/loans/:loanId/closure-details
     * Requirements: 7.1, 7.2, 7.3
     */
    getClosureDetails(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Close a loan
     * POST /v1/loans/:loanId/close
     * Requirements: 7.4, 7.5, 7.6, 7.7
     */
    closeLoan(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Process a top-up for a loan
     * POST /v1/loans/:loanId/top-up
     * Requirements: 9.1, 9.2, 9.3
     */
    processTopUp(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=PaymentController.d.ts.map