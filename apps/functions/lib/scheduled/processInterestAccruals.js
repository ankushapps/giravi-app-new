"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.processInterestAccruals = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
const firestore_1 = require("firebase-admin/firestore");
const InterestCalculationService_1 = require("../services/InterestCalculationService");
const db = admin.firestore();
const interestCalculationService = new InterestCalculationService_1.InterestCalculationService();
/**
 * Retry a loan processing with exponential backoff
 */
async function retryLoanProcessing(loan, today, attemptCount = 1, maxAttempts = 3) {
    const backoffMs = Math.min(1000 * Math.pow(2, attemptCount - 1), 10000); // Max 10 seconds
    try {
        // Wait for backoff period
        if (attemptCount > 1) {
            logger.info(`Retrying loan ${loan.id} after ${backoffMs}ms backoff`, {
                loanId: loan.id,
                attempt: attemptCount,
                maxAttempts
            });
            await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
        // Call addInterestOnDueDate method
        const accrual = interestCalculationService.addInterestOnDueDate(loan, today);
        // Skip if no full period has passed
        if (!accrual) {
            return { success: true }; // Not an error, just skipped
        }
        // Use a batch for atomic updates
        const batch = db.batch();
        // Update loan document with new outstanding interest
        const loanRef = db.collection('loans').doc(loan.id);
        // Calculate new next due date
        const newNextDueDate = interestCalculationService.calculateNextDueDate(today, loan.interestCalculationType);
        // Create interest history entry
        const historyEntry = {
            date: firestore_1.Timestamp.fromDate(today),
            eventType: 'accrual',
            principal: loan.loanAmount - loan.principalPaid,
            perPeriodInterest: accrual.perPeriodInterest,
            perPeriodInterestDisplay: `₹${accrual.perPeriodInterest.toFixed(2)} per ${loan.interestCalculationType === 'daywise' ? 'day' :
                loan.interestCalculationType === '15-day wise' ? '15 days' : 'month'}`,
            note: `Automatic accrual: ${accrual.periodsElapsed} period(s) × ₹${accrual.perPeriodInterest.toFixed(2)}`
        };
        // Update loan with new values
        batch.update(loanRef, {
            outstandingInterest: accrual.newOutstanding,
            lastInterestAccrualDate: accrual.accrualDate,
            nextInterestDueDate: firestore_1.Timestamp.fromDate(newNextDueDate),
            interestHistory: admin.firestore.FieldValue.arrayUnion(historyEntry),
            updatedAt: firestore_1.Timestamp.fromDate(today)
        });
        // Create accrual transaction record
        const transactionRef = db.collection('transactions').doc();
        const accrualTransaction = {
            tenantId: loan.tenantId,
            loanId: loan.id,
            transactionType: 'interest payment',
            date: accrual.accrualDate,
            amount: accrual.accruedAmount,
            paidBy: 'cash',
            note: `Automatic interest accrual: ${accrual.periodsElapsed} period(s) at ₹${accrual.perPeriodInterest.toFixed(2)} per period`,
            createdAt: firestore_1.Timestamp.fromDate(today),
            createdBy: 'system'
        };
        batch.set(transactionRef, accrualTransaction);
        // Commit the batch
        await batch.commit();
        logger.info(`Successfully processed loan ${loan.id}`, {
            loanId: loan.id,
            periodsElapsed: accrual.periodsElapsed,
            accruedAmount: accrual.accruedAmount,
            newOutstanding: accrual.newOutstanding,
            nextDueDate: newNextDueDate.toISOString(),
            attempt: attemptCount
        });
        return { success: true };
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        // If we haven't reached max attempts, retry
        if (attemptCount < maxAttempts) {
            logger.warn(`Attempt ${attemptCount} failed for loan ${loan.id}, will retry`, {
                loanId: loan.id,
                error: errorMessage,
                nextAttempt: attemptCount + 1
            });
            return retryLoanProcessing(loan, today, attemptCount + 1, maxAttempts);
        }
        // Max attempts reached, log error and return failure
        logger.error(`All ${maxAttempts} attempts failed for loan ${loan.id}`, {
            loanId: loan.id,
            error: errorMessage,
            stack: error instanceof Error ? error.stack : undefined
        });
        return { success: false, error: errorMessage };
    }
}
/**
 * Send alert for repeated failures
 */
async function sendFailureAlert(errors) {
    if (errors.length === 0)
        return;
    // Group errors by tenant for better reporting
    const errorsByTenant = errors.reduce((acc, error) => {
        if (!acc[error.tenantId]) {
            acc[error.tenantId] = [];
        }
        acc[error.tenantId].push(error);
        return acc;
    }, {});
    // Log alert (in production, this could send emails, Slack notifications, etc.)
    logger.error('ALERT: Interest accrual failures detected', {
        totalFailures: errors.length,
        affectedTenants: Object.keys(errorsByTenant).length,
        errorsByTenant: Object.entries(errorsByTenant).map(([tenantId, tenantErrors]) => ({
            tenantId,
            failureCount: tenantErrors.length,
            loanIds: tenantErrors.map(e => e.loanId),
            errors: tenantErrors.map(e => ({ loanId: e.loanId, error: e.error }))
        })),
        timestamp: new Date().toISOString()
    });
    // Store failure records in Firestore for tracking
    const batch = db.batch();
    const failureCollectionRef = db.collection('interestAccrualFailures');
    for (const error of errors) {
        const failureRef = failureCollectionRef.doc();
        batch.set(failureRef, {
            loanId: error.loanId,
            tenantId: error.tenantId,
            error: error.error,
            timestamp: firestore_1.Timestamp.fromDate(error.timestamp),
            attemptCount: error.attemptCount,
            resolved: false,
            createdAt: firestore_1.Timestamp.now()
        });
    }
    await batch.commit();
    logger.info('Failure records stored in interestAccrualFailures collection', {
        count: errors.length
    });
}
/**
 * Scheduled Cloud Function to process daily interest accruals
 * Runs daily at midnight (00:00 UTC)
 *
 * Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8
 */
exports.processInterestAccruals = (0, scheduler_1.onSchedule)({
    schedule: '0 0 * * *', // Run at midnight UTC every day
    timeZone: 'UTC',
    timeoutSeconds: 540, // 9 minutes
    memory: '512MiB'
}, async (event) => {
    var _a;
    const startTime = Date.now();
    const today = new Date();
    logger.info('Starting interest accrual processing', {
        timestamp: today.toISOString(),
        executionId: event.scheduleTime
    });
    let processedCount = 0;
    let errorCount = 0;
    let skippedCount = 0;
    const errors = [];
    try {
        // Query loans with nextInterestDueDate <= today
        // Only process active loans
        const loansSnapshot = await db.collection('loans')
            .where('status', '==', 'active')
            .where('nextInterestDueDate', '<=', firestore_1.Timestamp.fromDate(today))
            .get();
        logger.info(`Found ${loansSnapshot.size} loans due for interest accrual`, {
            count: loansSnapshot.size,
            date: today.toISOString()
        });
        // Process each loan with error handling and retry logic
        for (const loanDoc of loansSnapshot.docs) {
            const loan = Object.assign({ id: loanDoc.id }, loanDoc.data());
            logger.info(`Processing loan ${loan.id}`, {
                loanId: loan.id,
                tenantId: loan.tenantId,
                customerId: loan.customerId,
                nextDueDate: (_a = loan.nextInterestDueDate) === null || _a === void 0 ? void 0 : _a.toDate().toISOString()
            });
            // Process loan with retry logic
            const result = await retryLoanProcessing(loan, today);
            if (result.success) {
                processedCount++;
            }
            else {
                // Catch and log errors for individual loan processing
                // Continue processing other loans if one fails
                logger.error(`Failed to process loan ${loan.id} after all retry attempts`, {
                    loanId: loan.id,
                    tenantId: loan.tenantId,
                    error: result.error
                });
                errors.push({
                    loanId: loan.id,
                    tenantId: loan.tenantId,
                    error: result.error || 'Unknown error',
                    timestamp: today,
                    attemptCount: 3 // Max attempts
                });
                errorCount++;
            }
        }
        const duration = Date.now() - startTime;
        // Send alerts for repeated failures
        if (errors.length > 0) {
            await sendFailureAlert(errors);
        }
        // Log final summary
        logger.info('Interest accrual processing completed', {
            duration: `${duration}ms`,
            totalLoans: loansSnapshot.size,
            processed: processedCount,
            skipped: skippedCount,
            errors: errorCount,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logger.error('Fatal error in interest accrual processing', {
            error: errorMessage,
            stack: error instanceof Error ? error.stack : undefined
        });
        throw error; // Re-throw to mark function execution as failed
    }
});
//# sourceMappingURL=processInterestAccruals.js.map