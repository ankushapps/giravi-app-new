import { Response } from 'express';
import { TransactionService } from '../services/TransactionService';
import { LoanService } from '../services/LoanService';
import { sendSuccess, sendError } from '../utils/response';
import { transactionCreateSchema } from '../utils/validation';
import { CustomValidationError, NotFoundError, TransactionInput, AuthenticatedRequest, LoanClosedError, InvalidTransactionError } from '../types';

export class TransactionController {
  private transactionService: TransactionService | null = null;
  private loanService: LoanService | null = null;

  constructor() {
    // Don't initialize services here to avoid Firebase initialization issues
  }

  private getTransactionService(): TransactionService {
    if (!this.transactionService) {
      this.transactionService = new TransactionService();
    }
    return this.transactionService;
  }

  private getLoanService(): LoanService {
    if (!this.loanService) {
      this.loanService = new LoanService();
    }
    return this.loanService;
  }

  /**
   * Add a transaction to an existing loan with tenant validation
   * POST /v1/loans/:loanId/transactions
   * Requirements: 3.1, 3.4, 3.5
   */
  async addTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId } = req.params;
      const transactionData: TransactionInput = req.body;

      // Validate loan ID parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Validate transaction input data using Joi schema
      const { error } = transactionCreateSchema.validate(transactionData, { abortEarly: false });
      if (error) {
        const errorMessages = error.details.map(detail => detail.message).join(', ');
        return sendError(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
      }

      // Add transaction to the loan with tenant validation
      const updatedLoan = await this.getTransactionService().addTransaction(loanId, transactionData, tenantId);

      sendSuccess(res, updatedLoan, 201);
    } catch (error) {
      console.error('Error adding transaction:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid,
        transactionType: req.body?.transactionType
      });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Record a payment transaction with allocation details
   * POST /v1/loans/:loanId/transactions
   * Requirements: 3.1, 3.7, 12.1
   */
  async recordTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId, uid } = req.user;
      const { loanId } = req.params;
      const transactionInput: TransactionInput = req.body;

      // Validate loanId parameter
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      // Parse and validate transaction input
      const { error } = transactionCreateSchema.validate(transactionInput, { abortEarly: false });
      if (error) {
        const errorMessages = error.details.map(detail => detail.message).join(', ');
        return sendError(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
      }

      // Call LoanService.recordPayment
      const result = await this.getLoanService().recordPayment(loanId, tenantId, transactionInput, uid);

      // Return success response with loan, allocation, schedule, and interest change details
      const response: any = {
        loan: result.loan,
        // allocation: result.allocation,
        // schedule: result.updatedSchedule
      };

      // Include interest change details if available
      if (result.interestChange) {
        response.interestChange = result.interestChange;
      }

      sendSuccess(res, response, 201);
    } catch (error) {
      console.error('Error recording transaction:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid,
        transactionType: req.body?.transactionType
      });

      // Handle errors appropriately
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
   * Get all transactions for a loan
   * GET /v1/loans/:loanId/transactions
   * Requirements: 3.8, 12.3
   */
  async getTransactions(req: AuthenticatedRequest, res: Response): Promise<void> {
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

      // Fetch loan with tenant validation
      const loan = await this.getLoanService().getLoanById(loanId, tenantId);

      if (!loan) {
        return sendError(res, 'NOT_FOUND', `Loan with id ${loanId} not found`, 404);
      }

      // Return loan.transactions array
      // Support pagination if needed (future enhancement)
      sendSuccess(res, {
        loanId: loan.id,
        transactions: loan.transactions || []
      });
    } catch (error) {
      console.error('Error retrieving transactions:', {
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
   * Get a specific transaction by ID
   * GET /v1/loans/:loanId/transactions/:transactionId
   * Requirements: 3.8, 12.3
   */
  async getTransactionById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenantId from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId, transactionId } = req.params;

      // Validate parameters
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
      }

      // Fetch loan with tenant validation
      const loan = await this.getLoanService().getLoanById(loanId, tenantId);

      if (!loan) {
        return sendError(res, 'NOT_FOUND', `Loan with id ${loanId} not found`, 404);
      }

      // Find transaction by ID in transactions array
      const transaction = loan.transactions?.find(t => t.id === transactionId);

      // Return transaction or 404
      if (!transaction) {
        return sendError(res, 'NOT_FOUND', `Transaction with id ${transactionId} not found`, 404);
      }

      sendSuccess(res, transaction);
    } catch (error) {
      console.error('Error retrieving transaction:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        transactionId: req.params.transactionId,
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
   * Update an existing transaction
   * PUT /v1/loans/:loanId/transactions/:transactionId
   */
  async updateTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId, uid } = req.user;
      const { loanId, transactionId } = req.params;
      const transactionInput: TransactionInput = req.body;

      // Validate parameters
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
      }

      // Parse and validate transaction input
      const { error } = transactionCreateSchema.validate(transactionInput, { abortEarly: false });
      if (error) {
        const errorMessages = error.details.map(detail => detail.message).join(', ');
        return sendError(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
      }

      // Call TransactionService.updateTransaction
      const result = await this.getLoanService().transactionService.updateTransaction(
        loanId,
        transactionId,
        tenantId,
        transactionInput,
        uid
      );

      sendSuccess(res, {
        loan: result.loan,
        transaction: result.transaction,
        message: 'Transaction updated successfully'
      }, 200);
    } catch (error) {
      console.error('Error updating transaction:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        transactionId: req.params.transactionId,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      // Handle errors appropriately
      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Delete a transaction
   * DELETE /v1/loans/:loanId/transactions/:transactionId
   */
  async deleteTransaction(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { loanId, transactionId } = req.params;

      // Validate parameters
      if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
      }

      if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
      }

      // Call TransactionService.deleteTransaction
      const loan = await this.getLoanService().transactionService.deleteTransaction(
        loanId,
        transactionId,
        tenantId
      );

      sendSuccess(res, {
        loan,
        message: 'Transaction deleted successfully'
      }, 200);
    } catch (error) {
      console.error('Error deleting transaction:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        loanId: req.params.loanId,
        transactionId: req.params.transactionId,
        tenantId: req.user?.tenantId
      });

      // Handle errors appropriately
      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      if (error instanceof NotFoundError) {
        return sendError(res, 'NOT_FOUND', error.message, 404);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }
}