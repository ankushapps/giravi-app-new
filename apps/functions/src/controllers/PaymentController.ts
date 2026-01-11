import { Response } from 'express';
import { LoanService } from '../services/LoanService';
import { PaymentScheduleService } from '../services/PaymentScheduleService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest, NotFoundError, LoanClosedError, InvalidTransactionError, CustomValidationError } from '../types';

export class PaymentController {
  private loanService: LoanService | null = null;
  private paymentScheduleService: PaymentScheduleService | null = null;

  constructor() {
    // Don't initialize services here to avoid Firebase initialization issues
  }

  private getLoanService(): LoanService {
    if (!this.loanService) {
      this.loanService = new LoanService();
    }
    return this.loanService;
  }

  private getPaymentScheduleService(): PaymentScheduleService {
    if (!this.paymentScheduleService) {
      this.paymentScheduleService = new PaymentScheduleService();
    }
    return this.paymentScheduleService;
  }

  /**
   * Get payment schedule for a loan
   * GET /v1/loans/:loanId/payment-schedule
   * Requirements: 10.4, 10.5, 12.4
   */
  async getPaymentSchedule(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Fetch payment schedule using PaymentScheduleService
      const schedule = await this.getPaymentScheduleService().getScheduleByLoanId(loanId, tenantId);

      if (!schedule) {
        return sendError(res, 'NOT_FOUND', `Payment schedule not found for loan ${loanId}`, 404);
      }

      // Return schedule with all installments
      sendSuccess(res, schedule);
    } catch (error) {
      console.error('Error retrieving payment schedule:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get next payment due for a loan
   * GET /v1/loans/:loanId/next-payment
   * Requirements: 2.8
   */
  async getNextPaymentDue(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Fetch payment schedule
      const schedule = await this.getPaymentScheduleService().getScheduleByLoanId(loanId, tenantId);

      if (!schedule) {
        return sendError(res, 'NOT_FOUND', `Payment schedule not found for loan ${loanId}`, 404);
      }

      // Get next unpaid installment
      const nextInstallment = this.getPaymentScheduleService().getNextUnpaidInstallment(schedule);

      // Return due date and amount or null
      if (nextInstallment) {
        sendSuccess(res, {
          installmentNumber: nextInstallment.installmentNumber,
          dueDate: nextInstallment.dueDate,
          principalAmount: nextInstallment.principalAmount,
          interestAmount: nextInstallment.interestAmount,
          totalAmount: nextInstallment.totalAmount,
          isOverdue: nextInstallment.isOverdue,
          daysOverdue: nextInstallment.daysOverdue
        });
      } else {
        sendSuccess(res, null);
      }
    } catch (error) {
      console.error('Error retrieving next payment due:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get overdue payments for a loan
   * GET /v1/loans/:loanId/overdue-payments
   * Requirements: 6.1, 6.2, 6.3, 6.7
   */
  async getOverduePayments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Fetch payment schedule
      const schedule = await this.getPaymentScheduleService().getScheduleByLoanId(loanId, tenantId);

      if (!schedule) {
        return sendError(res, 'NOT_FOUND', `Payment schedule not found for loan ${loanId}`, 404);
      }

      // Get overdue installments
      const overdueInstallments = this.getPaymentScheduleService().getOverdueInstallments(schedule);

      // Return list with overdue details
      sendSuccess(res, {
        loanId,
        overdueCount: overdueInstallments.length,
        overdueInstallments: overdueInstallments.map(installment => ({
          installmentNumber: installment.installmentNumber,
          dueDate: installment.dueDate,
          principalAmount: installment.principalAmount,
          interestAmount: installment.interestAmount,
          totalAmount: installment.totalAmount,
          paidAmount: installment.paidAmount,
          remainingAmount: installment.totalAmount - installment.paidAmount,
          daysOverdue: installment.daysOverdue
        }))
      });
    } catch (error) {
      console.error('Error retrieving overdue payments:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get loan closure details
   * GET /v1/loans/:loanId/closure-details
   * Requirements: 7.1, 7.2, 7.3
   */
  async getClosureDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Parse optional closureDate from query params
      const closureDateParam = req.query.closureDate as string | undefined;
      const closureDate = closureDateParam ? new Date(closureDateParam) : undefined;

      // Call LoanService.getLoanClosureDetails
      const closureDetails = await this.getLoanService().getLoanClosureDetails(
        loanId,
        tenantId,
        closureDate
      );

      // Return closure amount and breakdown
      sendSuccess(res, {
        loanId: closureDetails.loan.id,
        closureAmount: closureDetails.closureAmount,
        breakdown: closureDetails.breakdown
      });
    } catch (error) {
      console.error('Error retrieving closure details:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Close a loan
   * POST /v1/loans/:loanId/close
   * Requirements: 7.4, 7.5, 7.6, 7.7
   */
  async closeLoan(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId and validate
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId, uid } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Parse closure transaction input
      const { closureAmount, transactionInput } = req.body;

      if (!closureAmount || typeof closureAmount !== 'number' || closureAmount <= 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Closure amount is required and must be a positive number', 400);
      }

      if (!transactionInput || typeof transactionInput !== 'object') {
        return sendError(res, 'VALIDATION_ERROR', 'Transaction input is required', 400);
      }

      // Call LoanService.closeLoan
      const closedLoan = await this.getLoanService().closeLoan(
        loanId,
        tenantId,
        closureAmount,
        transactionInput,
        uid
      );

      // Return closed loan
      sendSuccess(res, closedLoan);
    } catch (error) {
      console.error('Error closing loan:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      if (error instanceof LoanClosedError) {
        return sendError(res, 'LOAN_CLOSED', error.message, 422);
      }

      if (error instanceof InvalidTransactionError) {
        return sendError(res, 'INVALID_TRANSACTION', error.message, 422);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Process a top-up for a loan
   * POST /v1/loans/:loanId/top-up
   * Requirements: 9.1, 9.2, 9.3
   */
  async processTopUp(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId and validate
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId, uid } = req.user;
      const { loanId } = req.params;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Parse top-up amount and transaction input
      const { topUpAmount, transactionInput } = req.body;

      if (!topUpAmount || typeof topUpAmount !== 'number' || topUpAmount <= 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Top-up amount is required and must be a positive number', 400);
      }

      if (!transactionInput || typeof transactionInput !== 'object') {
        return sendError(res, 'VALIDATION_ERROR', 'Transaction input is required', 400);
      }

      // Call LoanService.processTopUp
      const result = await this.getLoanService().processTopUp(
        loanId,
        tenantId,
        topUpAmount,
        transactionInput,
        uid
      );

      // Return updated loan and new schedule
      sendSuccess(res, {
        loan: result.loan,
        // newSchedule: result.newSchedule
      });
    } catch (error) {
      console.error('Error processing top-up:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      if (error instanceof LoanClosedError) {
        return sendError(res, 'LOAN_CLOSED', error.message, 422);
      }

      if (error instanceof InvalidTransactionError) {
        return sendError(res, 'INVALID_TRANSACTION', error.message, 422);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }
}
