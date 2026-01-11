"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionController = void 0;
const TransactionService_1 = require("../services/TransactionService");
const LoanService_1 = require("../services/LoanService");
const response_1 = require("../utils/response");
const validation_1 = require("../utils/validation");
const types_1 = require("../types");
class TransactionController {
    constructor() {
        this.transactionService = null;
        this.loanService = null;
        // Don't initialize services here to avoid Firebase initialization issues
    }
    getTransactionService() {
        if (!this.transactionService) {
            this.transactionService = new TransactionService_1.TransactionService();
        }
        return this.transactionService;
    }
    getLoanService() {
        if (!this.loanService) {
            this.loanService = new LoanService_1.LoanService();
        }
        return this.loanService;
    }
    /**
     * Add a transaction to an existing loan with tenant validation
     * POST /v1/loans/:loanId/transactions
     * Requirements: 3.1, 3.4, 3.5
     */
    async addTransaction(req, res) {
        var _a, _b, _c;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { loanId } = req.params;
            const transactionData = req.body;
            // Validate loan ID parameter
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            // Validate transaction input data using Joi schema
            const { error } = validation_1.transactionCreateSchema.validate(transactionData, { abortEarly: false });
            if (error) {
                const errorMessages = error.details.map(detail => detail.message).join(', ');
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
            }
            // Add transaction to the loan with tenant validation
            const updatedLoan = await this.getTransactionService().addTransaction(loanId, transactionData, tenantId);
            (0, response_1.sendSuccess)(res, updatedLoan, 201);
        }
        catch (error) {
            console.error('Error adding transaction:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                transactionType: (_c = req.body) === null || _c === void 0 ? void 0 : _c.transactionType
            });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Record a payment transaction with allocation details
     * POST /v1/loans/:loanId/transactions
     * Requirements: 3.1, 3.7, 12.1
     */
    async recordTransaction(req, res) {
        var _a, _b, _c;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId, uid } = req.user;
            const { loanId } = req.params;
            const transactionInput = req.body;
            // Validate loanId parameter
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            // Parse and validate transaction input
            const { error } = validation_1.transactionCreateSchema.validate(transactionInput, { abortEarly: false });
            if (error) {
                const errorMessages = error.details.map(detail => detail.message).join(', ');
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
            }
            // Call LoanService.recordPayment
            const result = await this.getLoanService().recordPayment(loanId, tenantId, transactionInput, uid);
            // Return success response with loan, allocation, schedule, and interest change details
            const response = {
                loan: result.loan,
                // allocation: result.allocation,
                // schedule: result.updatedSchedule
            };
            // Include interest change details if available
            if (result.interestChange) {
                response.interestChange = result.interestChange;
            }
            (0, response_1.sendSuccess)(res, response, 201);
        }
        catch (error) {
            console.error('Error recording transaction:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                transactionType: (_c = req.body) === null || _c === void 0 ? void 0 : _c.transactionType
            });
            // Handle errors appropriately
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            if (error instanceof types_1.LoanClosedError) {
                return (0, response_1.sendError)(res, 'LOAN_CLOSED', error.message, 422);
            }
            if (error instanceof types_1.InvalidTransactionError) {
                return (0, response_1.sendError)(res, 'INVALID_TRANSACTION', error.message, 422);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get all transactions for a loan
     * GET /v1/loans/:loanId/transactions
     * Requirements: 3.8, 12.3
     */
    async getTransactions(req, res) {
        var _a, _b;
        try {
            // Extract tenantId from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { loanId } = req.params;
            // Validate loanId parameter
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            // Fetch loan with tenant validation
            const loan = await this.getLoanService().getLoanById(loanId, tenantId);
            if (!loan) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${loanId} not found`, 404);
            }
            // Return loan.transactions array
            // Support pagination if needed (future enhancement)
            (0, response_1.sendSuccess)(res, {
                loanId: loan.id,
                transactions: loan.transactions || []
            });
        }
        catch (error) {
            console.error('Error retrieving transactions:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get a specific transaction by ID
     * GET /v1/loans/:loanId/transactions/:transactionId
     * Requirements: 3.8, 12.3
     */
    async getTransactionById(req, res) {
        var _a, _b, _c;
        try {
            // Extract tenantId from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { loanId, transactionId } = req.params;
            // Validate parameters
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
            }
            // Fetch loan with tenant validation
            const loan = await this.getLoanService().getLoanById(loanId, tenantId);
            if (!loan) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${loanId} not found`, 404);
            }
            // Find transaction by ID in transactions array
            const transaction = (_a = loan.transactions) === null || _a === void 0 ? void 0 : _a.find(t => t.id === transactionId);
            // Return transaction or 404
            if (!transaction) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Transaction with id ${transactionId} not found`, 404);
            }
            (0, response_1.sendSuccess)(res, transaction);
        }
        catch (error) {
            console.error('Error retrieving transaction:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                transactionId: req.params.transactionId,
                tenantId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.tenantId,
                userId: (_c = req.user) === null || _c === void 0 ? void 0 : _c.uid
            });
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Update an existing transaction
     * PUT /v1/loans/:loanId/transactions/:transactionId
     */
    async updateTransaction(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId, uid } = req.user;
            const { loanId, transactionId } = req.params;
            const transactionInput = req.body;
            // Validate parameters
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
            }
            // Parse and validate transaction input
            const { error } = validation_1.transactionCreateSchema.validate(transactionInput, { abortEarly: false });
            if (error) {
                const errorMessages = error.details.map(detail => detail.message).join(', ');
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', `Transaction validation failed: ${errorMessages}`, 400);
            }
            // Call TransactionService.updateTransaction
            const result = await this.getLoanService().transactionService.updateTransaction(loanId, transactionId, tenantId, transactionInput, uid);
            (0, response_1.sendSuccess)(res, {
                loan: result.loan,
                transaction: result.transaction,
                message: 'Transaction updated successfully'
            }, 200);
        }
        catch (error) {
            console.error('Error updating transaction:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                transactionId: req.params.transactionId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            // Handle errors appropriately
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Delete a transaction
     * DELETE /v1/loans/:loanId/transactions/:transactionId
     */
    async deleteTransaction(req, res) {
        var _a;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { loanId, transactionId } = req.params;
            // Validate parameters
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required and must be a valid string', 400);
            }
            if (!transactionId || typeof transactionId !== 'string' || transactionId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Transaction ID is required and must be a valid string', 400);
            }
            // Call TransactionService.deleteTransaction
            const loan = await this.getLoanService().transactionService.deleteTransaction(loanId, transactionId, tenantId);
            (0, response_1.sendSuccess)(res, {
                loan,
                message: 'Transaction deleted successfully'
            }, 200);
        }
        catch (error) {
            console.error('Error deleting transaction:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                transactionId: req.params.transactionId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId
            });
            // Handle errors appropriately
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            if (error instanceof types_1.NotFoundError) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', error.message, 404);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
}
exports.TransactionController = TransactionController;
//# sourceMappingURL=TransactionController.js.map