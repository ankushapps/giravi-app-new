"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoanService = void 0;
const firestore_1 = require("firebase-admin/firestore");
const crypto_1 = require("crypto");
const types_1 = require("../types");
const validation_1 = require("../utils/validation");
const FileUploadService_1 = require("./FileUploadService");
const InterestCalculationService_1 = require("./InterestCalculationService");
const auth_1 = require("../utils/auth");
const TransactionService_1 = require("./TransactionService");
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
class LoanService {
    constructor() {
        this.db = null;
        this.fileUploadService = new FileUploadService_1.FileUploadService();
        this.interestCalculationService = new InterestCalculationService_1.InterestCalculationService();
        this.transactionService = new TransactionService_1.TransactionService();
    }
    getDb() {
        if (!this.db) {
            this.db = (0, firestore_1.getFirestore)();
        }
        return this.db;
    }
    /**
     * Creates a new loan with item processing and image uploads (tenant-aware)
     */
    async createLoan(loanData, tenantId, userId, itemImages) {
        // Validate loan input data
        const { error } = validation_1.loanCreateSchema.validate(loanData, { abortEarly: false });
        if (error) {
            const errorMessages = error.details.map(detail => detail.message).join(', ');
            throw new types_1.CustomValidationError(`Validation failed: ${errorMessages}`, error.details[0].path.join('.'));
        }
        // Validate that customer exists and belongs to the same tenant, and get customer data
        const customer = await this.getCustomerData(loanData.customerId, tenantId);
        if (!customer) {
            throw new types_1.NotFoundError('Customer', loanData.customerId);
        }
        // Validate interest calculation parameters
        const interestValidation = this.interestCalculationService.validateInterestParameters(loanData.loanAmount, loanData.interestRate, loanData.tenure, loanData.tenureType, loanData.interestType, loanData.interestCalculationType);
        if (!interestValidation.isValid) {
            throw new types_1.CustomValidationError(`Interest calculation validation failed: ${interestValidation.errors.join(', ')}`, 'interestCalculation');
        }
        try {
            // Generate loan ID
            const loanId = (0, crypto_1.randomUUID)();
            // Process items with image uploads
            const processedItems = await this.processLoanItems(loanId, tenantId, loanData.items, itemImages);
            // Create initial transaction with the user-provided loan amount
            const initialTransaction = this.createInitialTransaction(loanData.loanAmount, loanData.loanDate, tenantId, loanId, userId);
            // Calculate per-period interest on loan creation
            const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(loanData.loanAmount, loanData.interestRate, loanData.interestCalculationType);
            // Calculate next interest due date
            const loanDateObj = new Date(loanData.loanDate);
            const currentDate = new Date();
            // Normalize dates to compare only date parts (ignore time)
            const loanDateOnly = new Date(loanDateObj.getFullYear(), loanDateObj.getMonth(), loanDateObj.getDate());
            const currentDateOnly = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());
            const nextInterestDueDate = this.interestCalculationService.calculateNextDueDate(loanDateObj, loanData.interestCalculationType);
            // Check if loan date is in the past and calculate accrued interest
            let initialOutstandingInterest = perPeriodInterest.amount;
            let lastInterestAccrualDate = loanDateObj;
            const historyEntries = [];
            // Create initial interest history entry
            historyEntries.push({
                date: firestore_1.Timestamp.fromDate(loanDateObj),
                eventType: 'loan_creation',
                principal: Number(loanData.loanAmount),
                perPeriodInterest: perPeriodInterest.amount,
                perPeriodInterestDisplay: perPeriodInterest.displayText,
                note: 'Initial loan creation with first period interest'
            });
            // If loan date is in the past (not including today), calculate outstanding interest based on periods elapsed
            if (loanDateOnly < currentDateOnly) {
                // Calculate number of periods elapsed from loan date to today
                const periodsElapsed = this.interestCalculationService.calculatePeriodsElapsed(loanDateObj, currentDate, loanData.interestCalculationType);
                // Calculate outstanding interest: periods elapsed × per-period interest
                const accruedInterest = periodsElapsed * perPeriodInterest.amount;
                // Set outstanding interest to the calculated amount
                initialOutstandingInterest = accruedInterest;
                lastInterestAccrualDate = currentDate;
                // Add history entry for past date interest accrual
                historyEntries.push({
                    date: firestore_1.Timestamp.fromDate(currentDate),
                    eventType: 'accrual',
                    principal: Number(loanData.loanAmount),
                    perPeriodInterest: perPeriodInterest.amount,
                    perPeriodInterestDisplay: perPeriodInterest.displayText,
                    note: `Interest accrued from ${loanDateObj.toLocaleDateString()} to ${currentDate.toLocaleDateString()}: ${periodsElapsed} periods × ₹${perPeriodInterest.amount.toFixed(2)} = ₹${accruedInterest.toFixed(2)}`
                });
            }
            // Create loan object
            const now = firestore_1.Timestamp.now();
            const loan = {
                id: loanId,
                tenantId: tenantId, // Add tenant ID for data isolation
                customerId: loanData.customerId,
                // Denormalized customer data (no extra reads needed for listing)
                customerName: `${customer.firstName} ${customer.lastName}`.trim(),
                customerMobile: customer.mobile,
                loanDate: firestore_1.Timestamp.fromDate(new Date(loanData.loanDate)),
                tenureType: loanData.tenureType,
                tenure: loanData.tenure,
                interestCalculationType: loanData.interestCalculationType,
                interestRate: loanData.interestRate,
                interestType: loanData.interestType,
                items: processedItems,
                transactions: [initialTransaction],
                loanAmount: Number(loanData.loanAmount),
                status: 'active', // New loans are active by default
                totalPaid: 0, // Initialize cached payment totals
                principalPaid: 0,
                interestPaid: 0,
                // Per-period interest fields
                perPeriodInterest: perPeriodInterest.amount,
                perPeriodInterestDisplay: perPeriodInterest.displayText,
                // Interest accrual tracking
                outstandingInterest: initialOutstandingInterest,
                outstandingPrinciple: Number(loanData.loanAmount),
                lastInterestAccrualDate: firestore_1.Timestamp.fromDate(lastInterestAccrualDate),
                nextInterestDueDate: firestore_1.Timestamp.fromDate(nextInterestDueDate),
                // Historical tracking
                interestHistory: historyEntries,
                createdAt: now,
                updatedAt: now
            };
            // Save to Firestore
            await this.getDb().collection('loans').doc(loanId).set(loan);
            // Generate and save initial payment schedule
            // await this.paymentScheduleService.generateAndSaveSchedule(loan);
            return loan;
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError || error instanceof types_1.NotFoundError) {
                throw error;
            }
            throw new Error(`Failed to create loan: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Retrieves a loan by ID with complete data (tenant-aware)
     */
    async getLoanById(id, tenantId) {
        if (!id || typeof id !== 'string' || id.trim().length === 0) {
            throw new types_1.CustomValidationError('Loan ID is required and must be a valid string', 'id');
        }
        try {
            const doc = await this.getDb().collection('loans').doc(id.trim()).get();
            if (!doc.exists) {
                return null;
            }
            const data = doc.data();
            if (!data) {
                return null;
            }
            const loan = data;
            // Validate tenant access - ensure user can only access their own tenant's data
            if (!(0, auth_1.validateTenantAccess)(tenantId, loan.tenantId)) {
                return null; // Return null instead of throwing error for security
            }
            return loan;
        }
        catch (error) {
            throw new Error(`Failed to retrieve loan: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Retrieves a loan by ID with per-period interest and summary details
     */
    async getLoanByIdWithPerPeriodDetails(id, tenantId) {
        const loan = await this.getLoanById(id, tenantId);
        if (!loan) {
            return null;
        }
        // Calculate loan summary with per-period interest
        const summary = this.interestCalculationService.getLoanSummaryWithPerPeriod(loan, new Date());
        return Object.assign(Object.assign({}, loan), { summary });
    }
    /**
     * Calculates total worth of all items (for reference purposes)
     */
    calculateTotalItemWorth(items) {
        if (!items || items.length === 0) {
            return 0;
        }
        return items.reduce((total, item) => {
            return total + (item.itemWorth || 0);
        }, 0);
    }
    /**
     * Creates initial transaction for loan creation
     */
    createInitialTransaction(amount, loanDate, tenantId, loanId, userId) {
        return {
            id: (0, crypto_1.randomUUID)(),
            tenantId: tenantId, // Add tenant ID for data isolation
            loanId: loanId, // Add loan ID for easier querying
            transactionType: 'loan creation',
            date: firestore_1.Timestamp.fromDate(new Date(loanDate)),
            amount: Number(amount),
            paidBy: 'cash', // Default for loan creation
            note: 'Initial loan creation transaction',
            createdAt: firestore_1.Timestamp.now(),
            createdBy: userId
        };
    }
    /**
     * Processes loan items with image uploads (tenant-aware)
     */
    async processLoanItems(loanId, tenantId, itemInputs, itemImages) {
        const processedItems = [];
        for (let i = 0; i < itemInputs.length; i++) {
            const itemInput = itemInputs[i];
            // let imageUrl = '';
            // Upload image if provided
            // if (itemImages && itemImages[i]) {
            //   try {
            //     const uploadResult = await this.fileUploadService.uploadFile(
            //       itemImages[i],
            //       `tenants/${tenantId}/loans/${loanId}/items`,
            //       `item-${i + 1}-${this.fileUploadService.generateFileName(itemImages[i].originalname)}`
            //     );
            //     imageUrl = uploadResult.url;
            //   } catch (error) {
            //     throw new Error(`Failed to upload image for item ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
            //   }
            // }
            const processedItem = {
                itemName: itemInput.itemName.trim(),
                itemType: itemInput.itemType.trim(),
                itemWorth: itemInput.itemWorth,
                netWeight: itemInput.netWeight,
                grossWeight: itemInput.grossWeight,
                imageUrl: itemInput.itemImageUrl
            };
            processedItems.push(processedItem);
        }
        return processedItems;
    }
    /**
     * Gets customer data and validates tenant access
     */
    async getCustomerData(customerId, tenantId) {
        try {
            const doc = await this.getDb().collection('customers').doc(customerId).get();
            if (!doc.exists) {
                return null;
            }
            const customerData = doc.data();
            if (!customerData) {
                return null;
            }
            // Ensure customer belongs to the same tenant
            if (customerData.tenantId !== tenantId) {
                return null;
            }
            return customerData;
        }
        catch (error) {
            throw new Error(`Failed to get customer data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Generate payment schedule for a loan
     */
    generatePaymentSchedule(loan) {
        return this.interestCalculationService.generatePaymentSchedule(loan);
    }
    /**
     * Get next payment due for a loan
     */
    getNextPaymentDue(loan) {
        return this.interestCalculationService.getNextPaymentDue(loan);
    }
    /**
     * Calculate outstanding balance for a loan
     */
    calculateOutstandingBalance(loan) {
        return this.interestCalculationService.calculateOutstandingBalance(loan);
    }
    /**
     * Get overdue payments for a loan
     */
    getOverduePayments(loan) {
        return this.interestCalculationService.getOverduePayments(loan);
    }
    /**
     * Calculate interest for loan parameters
     */
    calculateInterest(principal, interestRate, tenure, tenureType, interestType, calculationType) {
        return this.interestCalculationService.calculateInterest(principal, interestRate, tenure, tenureType, interestType, calculationType);
    }
    /**
     * Get all loans for a tenant with pagination and search (tenant-aware)
     */
    async getAllLoans(tenantId, page = 1, limit = 10, search) {
        try {
            let query = this.getDb().collection('loans').where('tenantId', '==', tenantId);
            // If search is provided, filter by loan ID or denormalized customer name
            // No extra customer reads needed - customer data is already in loan document!
            let allLoans = [];
            if (search && search.trim()) {
                // Get all loans for the tenant first
                const snapshot = await query.get();
                const loans = snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
                // Filter loans by search term using denormalized customer data
                const searchTerm = search.toLowerCase().trim();
                allLoans = loans.filter(loan => {
                    return (loan.id.toLowerCase().includes(searchTerm) ||
                        loan.customerName.toLowerCase().includes(searchTerm) ||
                        loan.customerMobile.includes(searchTerm));
                });
            }
            else {
                // No search, get all loans with ordering
                query = query.orderBy('createdAt', 'desc');
                const snapshot = await query.get();
                allLoans = snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
            }
            // Calculate pagination
            const totalItems = allLoans.length;
            const totalPages = Math.ceil(totalItems / limit);
            const startIndex = (page - 1) * limit;
            const endIndex = startIndex + limit;
            // Get the paginated subset
            const paginatedLoans = allLoans.slice(startIndex, endIndex);
            return {
                loans: paginatedLoans,
                pagination: {
                    currentPage: page,
                    totalPages,
                    totalItems,
                    itemsPerPage: limit,
                    hasNextPage: page < totalPages,
                    hasPrevPage: page > 1
                }
            };
        }
        catch (error) {
            throw new Error(`Failed to retrieve loans: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Get loan with calculated interest information
     */
    async getLoanWithInterestInfo(id, tenantId) {
        const loan = await this.getLoanById(id, tenantId);
        if (!loan) {
            return null;
        }
        const paymentSchedule = this.generatePaymentSchedule(loan);
        const nextPaymentDue = this.getNextPaymentDue(loan);
        const outstandingBalance = this.calculateOutstandingBalance(loan);
        const overduePayments = this.getOverduePayments(loan);
        return Object.assign(Object.assign({}, loan), { paymentSchedule,
            nextPaymentDue,
            outstandingBalance,
            overduePayments });
    }
    /**
     * Record payment transaction
     * Requirements: 3.1, 3.7, 4.6
     *
     * Note: Payment allocation is now simplified - interest is paid first from outstandingInterest,
     * then remaining amount goes to principal. No payment schedule needed.
     */
    async recordPayment(loanId, tenantId, transactionInput, userId) {
        // Delegate to TransactionService.recordTransaction with interestCalculationService
        const { loan, allocation, interestChange } = await this.transactionService.recordTransaction(loanId, tenantId, transactionInput, userId, this.interestCalculationService);
        return {
            loan,
            allocation,
            interestChange
        };
    }
    /**
     * Process top-up
     * Requirements: 9.1, 9.3
     *
     * Note: Top-up increases the principal and recalculates per-period interest.
     * No payment schedule regeneration needed.
     */
    async processTopUp(loanId, tenantId, topUpAmount, transactionInput, userId) {
        // Delegate to TransactionService.processTopUp with interestCalculationService
        const { loan, interestChange } = await this.transactionService.processTopUp(loanId, tenantId, topUpAmount, transactionInput, userId, this.interestCalculationService);
        return {
            loan,
            interestChange
        };
    }
    /**
     * Get loan closure details
     * Requirements: 7.1, 7.2, 7.3
     *
     * Note: Closure amount is calculated based on:
     * - Outstanding principal (loanAmount - principalPaid)
     * - Outstanding interest (accumulated in outstandingInterest field)
     * - Any additional accrued interest up to closure date
     */
    async getLoanClosureDetails(loanId, tenantId, closureDate) {
        const loan = await this.getLoanById(loanId, tenantId);
        if (!loan) {
            throw new types_1.NotFoundError('Loan', loanId);
        }
        // Calculate closure amount using TransactionService (no schedule needed)
        const breakdown = this.transactionService.calculateClosureAmount(loan, closureDate || new Date(), this.interestCalculationService);
        return {
            loan,
            closureAmount: breakdown.totalClosureAmount,
            breakdown: {
                principalOutstanding: breakdown.principalOutstanding,
                interestOutstanding: breakdown.interestOutstanding,
                accruedInterest: breakdown.accruedInterest
            }
        };
    }
    /**
     * Close loan
     * Requirements: 7.4, 7.5, 7.6
     *
     * Note: Loan closure pays off all outstanding principal and interest.
     * No payment schedule updates needed.
     */
    async closeLoan(loanId, tenantId, closureAmount, transactionInput, userId) {
        // Delegate to TransactionService.processLoanClosure
        const loan = await this.transactionService.processLoanClosure(loanId, tenantId, closureAmount, transactionInput, userId, this.interestCalculationService);
        return loan;
    }
    /**
     * Get loan with complete payment information
     * Requirements: 5.1, 5.2, 5.3, 5.7, 6.7
     *
     * Note: Payment info is calculated dynamically based on:
     * - Current outstanding principal
     * - Outstanding interest accumulated in outstandingInterest field
     * - Next interest due date from nextInterestDueDate field
     */
    async getLoanWithPaymentInfo(loanId, tenantId) {
        // Fetch loan by ID with tenant validation
        const loan = await this.getLoanById(loanId, tenantId);
        if (!loan) {
            return null;
        }
        // Calculate outstanding balance
        const outstandingBalance = this.calculateOutstandingBalance(loan);
        // Calculate next interest due based on nextInterestDueDate
        const nextInterestDue = loan.nextInterestDueDate ? {
            dueDate: loan.nextInterestDueDate.toDate(),
            amount: loan.perPeriodInterest,
            type: 'interest'
        } : null;
        // Check if interest is overdue
        const now = new Date();
        const isOverdue = loan.nextInterestDueDate && loan.nextInterestDueDate.toDate() < now;
        return Object.assign(Object.assign({}, loan), { outstandingBalance,
            nextInterestDue,
            isOverdue, overdueAmount: isOverdue ? loan.outstandingInterest : 0 });
    }
    /**
     * Get all loans for a specific customer (tenant-aware)
     */
    async getLoansByCustomer(customerId, tenantId) {
        if (!customerId || typeof customerId !== 'string' || customerId.trim().length === 0) {
            throw new types_1.CustomValidationError('Customer ID is required and must be a valid string', 'customerId');
        }
        try {
            // Query loans by customerId and tenantId
            const snapshot = await this.getDb()
                .collection('loans')
                .where('tenantId', '==', tenantId)
                .where('customerId', '==', customerId.trim())
                .orderBy('createdAt', 'desc')
                .get();
            if (snapshot.empty) {
                return [];
            }
            return snapshot.docs.map(doc => (Object.assign({ id: doc.id }, doc.data())));
        }
        catch (error) {
            throw new Error(`Failed to retrieve customer loans: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
}
exports.LoanService = LoanService;
//# sourceMappingURL=LoanService.js.map