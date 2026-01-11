"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoanController = void 0;
const LoanService_1 = require("../services/LoanService");
const response_1 = require("../utils/response");
const validation_1 = require("../utils/validation");
const types_1 = require("../types");
class LoanController {
    constructor() {
        this.loanService = null;
        // Don't initialize LoanService here to avoid Firebase initialization issues
    }
    getLoanService() {
        if (!this.loanService) {
            this.loanService = new LoanService_1.LoanService();
        }
        return this.loanService;
    }
    /**
     * Create a new loan with items and image uploads (tenant-aware)
     * POST /v1/loans
     */
    async createLoan(req, res) {
        var _a, _b, _c;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const loanData = req.body;
            // const itemImages = req.files as Express.Multer.File[] | undefined;
            // Validate loan input data
            const { error } = validation_1.loanCreateSchema.validate(loanData, { abortEarly: false });
            if (error) {
                const errorMessages = error.details.map(detail => detail.message).join(', ');
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', `Validation failed: ${errorMessages}`, 400);
            }
            // Validate that we have the right number of item images if provided
            // if (itemImages && itemImages.length > 0 && itemImages.length !== loanData.items.length) {
            //   return sendError(res, 'VALIDATION_ERROR',
            //     `Number of item images (${itemImages.length}) must match number of items (${loanData.items.length})`,
            //     400);
            // }
            // Create loan with tenant ID, item processing and image uploads
            const loan = await this.getLoanService().createLoan(loanData, tenantId, req.user.uid);
            (0, response_1.sendSuccess)(res, loan, 201);
        }
        catch (error) {
            console.error('Error creating loan:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                customerId: (_c = req.body) === null || _c === void 0 ? void 0 : _c.customerId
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
     * Get a loan by ID with complete data and tenant validation
     * GET /v1/loans/:id
     */
    async getLoanById(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { id } = req.params;
            if (!id || typeof id !== 'string' || id.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required', 400);
            }
            // Get loan with per-period interest details and tenant validation
            const loanWithDetails = await this.getLoanService().getLoanByIdWithPerPeriodDetails(id, tenantId);
            if (!loanWithDetails) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${id} not found`, 404);
            }
            (0, response_1.sendSuccess)(res, loanWithDetails);
        }
        catch (error) {
            console.error('Error retrieving loan:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.id,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get all loans for the authenticated tenant with pagination and search
     * GET /v1/loans
     */
    async getAllLoans(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { page = '1', limit = '10', search } = req.query;
            // Parse and validate pagination parameters
            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);
            if (isNaN(pageNum) || pageNum < 1) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Page must be a positive integer', 400);
            }
            if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Limit must be between 1 and 100', 400);
            }
            // Get loans from LoanService with pagination and search
            const result = await this.getLoanService().getAllLoans(tenantId, pageNum, limitNum, search);
            // Enhance each loan with per-period interest information
            // The loans already have perPeriodInterest and perPeriodInterestDisplay fields
            // We just need to ensure they're included in the response
            const enhancedLoans = result.loans.map(loan => (Object.assign(Object.assign({}, loan), { perPeriodInterest: loan.perPeriodInterest || 0, perPeriodInterestDisplay: loan.perPeriodInterestDisplay || '', outstandingInterest: loan.outstandingInterest || 0 })));
            (0, response_1.sendSuccess)(res, {
                loans: enhancedLoans,
                pagination: result.pagination
            });
        }
        catch (error) {
            console.error('Error retrieving loans:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                queryParams: req.query
            });
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get all loans for a specific customer (tenant-aware)
     * GET /v1/loans/customer/:customerId
     */
    async getLoansByCustomer(req, res) {
        try {
            // Extract tenant ID from authenticated user
            if (!req.user || !req.user.tenantId) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const customerId = req.params.customerId;
            if (!customerId || typeof customerId !== 'string' || customerId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Customer ID is required', 400);
            }
            const loans = await this.getLoanService().getLoansByCustomer(customerId.trim(), tenantId);
            return (0, response_1.sendSuccess)(res, {
                loans,
                count: loans.length
            });
        }
        catch (error) {
            console.error('Error retrieving customer loans:', error);
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get loan with detailed payment information including schedule, next payment, and overdue payments
     * GET /v1/loans/:id/details
     */
    async getLoanDetails(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { id } = req.params;
            if (!id || typeof id !== 'string' || id.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required', 400);
            }
            // Get loan with payment information (includes payment schedule, next payment, overdue payments)
            const loanDetails = await this.getLoanService().getLoanWithPaymentInfo(id, tenantId);
            if (!loanDetails) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${id} not found`, 404);
            }
            (0, response_1.sendSuccess)(res, loanDetails);
        }
        catch (error) {
            console.error('Error retrieving loan details:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.id,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get payment schedule for a loan
     * GET /v1/loans/:id/schedule
     */
    async getPaymentSchedule(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { id } = req.params;
            if (!id || typeof id !== 'string' || id.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required', 400);
            }
            // Get loan first
            const loan = await this.getLoanService().getLoanById(id, tenantId);
            if (!loan) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${id} not found`, 404);
            }
            // Generate payment schedule
            const paymentSchedule = this.getLoanService().generatePaymentSchedule(loan);
            (0, response_1.sendSuccess)(res, paymentSchedule);
        }
        catch (error) {
            console.error('Error retrieving payment schedule:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.id,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Calculate interest for given parameters (utility endpoint)
     * POST /v1/loans/calculate-interest
     */
    async calculateInterest(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { principal, interestRate, tenure, tenureType, interestType, calculationType } = req.body;
            // Validate required parameters
            if (!principal || !interestRate || !tenure || !tenureType || !interestType || !calculationType) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'All parameters are required: principal, interestRate, tenure, tenureType, interestType, calculationType', 400);
            }
            // Calculate interest
            const interestResult = this.getLoanService().calculateInterest(principal, interestRate, tenure, tenureType, interestType, calculationType);
            (0, response_1.sendSuccess)(res, interestResult);
        }
        catch (error) {
            console.error('Error calculating interest:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                requestBody: req.body
            });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get interest history for a loan (tenant-aware)
     * GET /v1/loans/:loanId/interest-history
     */
    async getInterestHistory(req, res) {
        var _a, _b;
        try {
            // Extract tenant ID from authenticated user
            if (!req.user) {
                return (0, response_1.sendError)(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
            }
            const { tenantId } = req.user;
            const { loanId } = req.params;
            if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'Loan ID is required', 400);
            }
            // Get loan with tenant validation
            const loan = await this.getLoanService().getLoanById(loanId, tenantId);
            if (!loan) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Loan with id ${loanId} not found`, 404);
            }
            // Format interest history for display
            const formattedHistory = (loan.interestHistory || []).map(entry => ({
                date: entry.date.toDate().toISOString(),
                eventType: entry.eventType,
                principal: entry.principal,
                perPeriodInterest: entry.perPeriodInterest,
                perPeriodInterestDisplay: entry.perPeriodInterestDisplay,
                note: entry.note
            }));
            (0, response_1.sendSuccess)(res, {
                loanId: loan.id,
                history: formattedHistory
            });
        }
        catch (error) {
            console.error('Error retrieving interest history:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                loanId: req.params.loanId,
                tenantId: (_a = req.user) === null || _a === void 0 ? void 0 : _a.tenantId,
                userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid
            });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
}
exports.LoanController = LoanController;
//# sourceMappingURL=LoanController.js.map