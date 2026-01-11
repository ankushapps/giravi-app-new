import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { randomUUID } from 'crypto';
import {
  Transaction,
  TransactionInput,
  Loan,
  CustomValidationError,
  NotFoundError,
  ValidationResult,
  ValidationError,
  LoanClosedError
} from '../types';
import { transactionCreateSchema } from '../utils/validation';
import { validateTenantAccess } from '../utils/auth';
import { InterestCalculationService } from './InterestCalculationService';

export class TransactionService {
  private db: FirebaseFirestore.Firestore | null = null;
  private interestCalculationService: InterestCalculationService;

  constructor() {
    this.interestCalculationService = new InterestCalculationService();
  }
  private getDb() {
    if (!this.db) {
      this.db = getFirestore();
    }
    return this.db;
  }

  /**
   * Adds a transaction to an existing loan (tenant-aware)
   * Requirements: 3.1, 3.4, 3.5
   */
  async addTransaction(loanId: string, transactionData: TransactionInput, tenantId: string): Promise<Loan> {
    // Validate loan ID
    if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
      throw new CustomValidationError('Loan ID is required and must be a valid string', 'loanId');
    }

    // Validate transaction data
    const validationResult = this.validateTransaction(transactionData);
    if (!validationResult.isValid) {
      const errorMessages = validationResult.errors.map(error => error.message).join(', ');
      throw new CustomValidationError(`Transaction validation failed: ${errorMessages}`, validationResult.errors[0].field);
    }

    try {
      // Get the existing loan
      const loanDoc = await this.getDb().collection('loans').doc(loanId.trim()).get();

      if (!loanDoc.exists) {
        throw new NotFoundError('Loan', loanId);
      }

      const existingLoan = loanDoc.data() as Loan;

      // Validate tenant access - ensure user can only access their own tenant's data
      if (!validateTenantAccess(tenantId, existingLoan.tenantId)) {
        throw new NotFoundError('Loan', loanId); // Return not found for security
      }

      // Create new transaction with generated ID
      const newTransaction: Transaction = {
        id: randomUUID(),
        tenantId: tenantId, // Add tenant ID for data isolation
        loanId: loanId.trim(), // Add loan ID for easier querying
        transactionType: transactionData.transactionType,
        date: Timestamp.fromDate(new Date(transactionData.date)),
        amount: transactionData.amount,
        paidBy: transactionData.paidBy,
        note: transactionData.note?.trim() || undefined,
        createdAt: Timestamp.now(),
        createdBy: existingLoan.tenantId // Using tenantId as createdBy for now
      };

      // Add transaction to the loan's transactions array
      const updatedTransactions = [...existingLoan.transactions, newTransaction];

      // Update the loan with new transaction and updated timestamp
      const updatedLoan: Loan = {
        ...existingLoan,
        transactions: updatedTransactions,
        updatedAt: Timestamp.now()
      };

      // Save updated loan to Firestore
      await this.getDb().collection('loans').doc(loanId.trim()).set(updatedLoan);

      return updatedLoan;
    } catch (error) {
      if (error instanceof CustomValidationError || error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to add transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Validates transaction data using Joi schema and custom business rules
   * Requirements: 3.1, 7.8
   */
  validateTransaction(transactionData: TransactionInput, loan?: Loan): ValidationResult {
    // First, validate using Joi schema
    const { error } = transactionCreateSchema.validate(transactionData, { abortEarly: false });

    const errors: ValidationError[] = [];

    // Add Joi validation errors
    if (error) {
      const joiErrors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      errors.push(...joiErrors);
    }

    // Additional business rule validations
    if (transactionData.amount !== undefined) {
      // Validate amount is positive and reasonable
      if (transactionData.amount <= 0) {
        errors.push({
          field: 'amount',
          message: 'Transaction amount must be greater than zero'
        });
      }

      // Check for reasonable upper limit (e.g., 10 crores)
      if (transactionData.amount > 100000000) {
        errors.push({
          field: 'amount',
          message: 'Transaction amount exceeds maximum allowed limit'
        });
      }
    }

    // Validate transaction date is not in the future
    if (transactionData.date) {
      try {
        const transactionDate = new Date(transactionData.date);
        const now = new Date();

        if (transactionDate > now) {
          errors.push({
            field: 'date',
            message: 'Transaction date cannot be in the future'
          });
        }

        // Validate date is not too far in the past (e.g., more than 10 years)
        const tenYearsAgo = new Date();
        tenYearsAgo.setFullYear(tenYearsAgo.getFullYear() - 10);

        if (transactionDate < tenYearsAgo) {
          errors.push({
            field: 'date',
            message: 'Transaction date cannot be more than 10 years in the past'
          });
        }
      } catch (dateError) {
        errors.push({
          field: 'date',
          message: 'Invalid date format'
        });
      }
    }

    // Validate transaction type specific rules
    if (transactionData.transactionType) {
      switch (transactionData.transactionType) {
        case 'loan creation':
          // Loan creation transactions should typically be handled by the system
          errors.push({
            field: 'transactionType',
            message: 'Loan creation transactions are automatically generated and cannot be manually added'
          });
          break;

        case 'interest payment':
        case 'principal payment':
          // These are valid manual transaction types
          break;

        case 'top-up':
          // Top-up should have a positive amount (already validated above)
          break;

        default:
          // This should be caught by Joi validation, but adding as safety
          errors.push({
            field: 'transactionType',
            message: 'Invalid transaction type'
          });
      }
    }

    // Validate payment method specific rules
    if (transactionData.paidBy) {
      const validPaymentMethods = ['cash', 'UPI', 'card', 'bank transfer'];
      if (!validPaymentMethods.includes(transactionData.paidBy)) {
        errors.push({
          field: 'paidBy',
          message: 'Invalid payment method'
        });
      }
    }

    // Validate note length if provided
    if (transactionData.note && transactionData.note.trim().length > 500) {
      errors.push({
        field: 'note',
        message: 'Transaction note cannot exceed 500 characters'
      });
    }

    // Validate loan is not closed (if loan is provided)
    if (loan && loan.status === 'closed') {
      errors.push({
        field: 'loan',
        message: 'Cannot add transaction to a closed loan'
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Allocate payment (interest first, then principal)
   * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 8.1, 8.2, 8.3
   * 
   * Simplified allocation without payment schedule:
   * 1. Pay outstanding interest first (from loan.outstandingInterest)
   * 2. Then pay principal (reducing loan.loanAmount - loan.principalPaid)
   */
  allocatePayment(
    paymentAmount: number,
    loan: Loan
  ): {
    principalAllocated: number;
    interestAllocated: number;
    excessAmount: number;
  } {
    let remainingAmount = paymentAmount;
    let interestAllocated = 0;
    let principalAllocated = 0;

    // First, allocate to outstanding interest
    const outstandingInterest = loan.outstandingInterest || 0;
    if (outstandingInterest > 0 && remainingAmount > 0) {
      interestAllocated = Math.min(outstandingInterest, remainingAmount);
      remainingAmount -= interestAllocated;
    }

    // Then, allocate to principal
    const principalOutstanding = loan.loanAmount - (loan.principalPaid || 0);
    if (principalOutstanding > 0 && remainingAmount > 0) {
      principalAllocated = principalOutstanding; //Math.min(principalOutstanding, remainingAmount);
      remainingAmount -= principalAllocated;
    }

    return {
      principalAllocated,
      interestAllocated,
      excessAmount: remainingAmount
    };
  }

  /**
   * Validates that a loan exists and belongs to the tenant
   * Helper method for transaction operations
   */
  async validateLoanExists(loanId: string, tenantId: string): Promise<boolean> {
    if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
      return false;
    }

    try {
      const doc = await this.getDb().collection('loans').doc(loanId.trim()).get();

      if (!doc.exists) {
        return false;
      }

      const loanData = doc.data();
      if (!loanData) {
        return false;
      }

      // Ensure loan belongs to the same tenant
      return loanData.tenantId === tenantId;
    } catch (error) {
      throw new Error(`Failed to validate loan existence: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Gets all transactions for a specific loan (tenant-aware)
   * Helper method for transaction analysis
   */
  async getLoanTransactions(loanId: string, tenantId: string): Promise<Transaction[]> {
    if (!loanId || typeof loanId !== 'string' || loanId.trim().length === 0) {
      throw new CustomValidationError('Loan ID is required and must be a valid string', 'loanId');
    }

    try {
      const loanDoc = await this.getDb().collection('loans').doc(loanId.trim()).get();

      if (!loanDoc.exists) {
        throw new NotFoundError('Loan', loanId);
      }

      const loan = loanDoc.data() as Loan;

      // Validate tenant access
      if (!validateTenantAccess(tenantId, loan.tenantId)) {
        throw new NotFoundError('Loan', loanId); // Return not found for security
      }

      return loan.transactions || [];
    } catch (error) {
      if (error instanceof CustomValidationError || error instanceof NotFoundError) {
        throw error;
      }
      throw new Error(`Failed to retrieve loan transactions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Record a new transaction with payment allocation
   * Requirements: 3.1, 3.2, 3.3, 3.7, 3.8, 4.6, 4.7, 12.2
   * 
   * Simplified without payment schedule - allocates to interest first, then principal
   */
  async recordTransaction(
    loanId: string,
    tenantId: string,
    transactionInput: TransactionInput,
    userId: string,
    interestCalculationService?: any
  ): Promise<{ loan: Loan; allocation: any; interestChange?: any }> {
    // Fetch loan and verify tenant access
    const loanDoc = await this.getDb().collection('loans').doc(loanId).get();

    if (!loanDoc.exists) {
      throw new NotFoundError('Loan', loanId);
    }

    const loan = loanDoc.data() as Loan;

    if (!validateTenantAccess(tenantId, loan.tenantId)) {
      throw new NotFoundError('Loan', loanId);
    }

    // Validate transaction input (including loan status check)
    const validationResult = this.validateTransaction(transactionInput, loan);
    if (!validationResult.isValid) {
      const errorMessages = validationResult.errors.map(error => error.message).join(', ');
      throw new CustomValidationError(`Transaction validation failed: ${errorMessages}`, validationResult.errors[0].field);
    }

    // Create transaction ID
    const transactionId = randomUUID();

    // Allocate payment using simplified allocation
    const allocation = this.allocatePayment(transactionInput.amount, loan);

    let newPrinciplePaid = loan.principalPaid;
    let newInterestPaid = loan.interestPaid;
    let totalPaid = loan.principalPaid + loan.interestPaid;
    let newOutstandingInterest = loan.outstandingInterest;
    let newOutstandingPrinciple = loan.outstandingPrinciple;

    if (transactionInput.transactionType === 'interest payment') {
      newInterestPaid = loan.interestPaid + transactionInput.amount;
      newOutstandingInterest = loan.outstandingInterest - transactionInput.amount;
    } else if (transactionInput.transactionType === 'principal payment') {
      newPrinciplePaid = loan.principalPaid + transactionInput.amount;
    } else if (transactionInput.transactionType === 'top-up') {
      newOutstandingPrinciple = loan.outstandingPrinciple + transactionInput.amount;
      const newlyCalculatedInterstAfterTopUp = this.interestCalculationService.calculatePerPeriodInterest(newOutstandingPrinciple, loan.interestRate, loan.interestCalculationType)
      newOutstandingInterest = newlyCalculatedInterstAfterTopUp.amount;
    }

    // Create transaction object with allocation details
    const transaction: Transaction = {
      id: transactionId,
      tenantId: tenantId,
      loanId: loanId,
      transactionType: transactionInput.transactionType,
      date: Timestamp.fromDate(new Date(transactionInput.date)),
      amount: transactionInput.amount,
      paidBy: transactionInput.paidBy,
      note: transactionInput.note,
      allocation: {
        principalAllocated: allocation.principalAllocated,
        interestAllocated: allocation.interestAllocated,
        excessAmount: allocation.excessAmount
      },
      createdAt: Timestamp.now(),
      createdBy: userId
    };

    // Add transaction to loan.transactions array
    loan.transactions.push(transaction);

    // Update cached totals (totalPaid, principalPaid, interestPaid)
    const principalAllocated = allocation.principalAllocated;
    const interestAllocated = allocation.interestAllocated;

    const oldPrincipalPaid = loan.principalPaid || 0;
    loan.principalPaid = (newPrinciplePaid || 0);
    loan.interestPaid = (newInterestPaid || 0);
    loan.totalPaid = totalPaid;
    loan.outstandingInterest = newOutstandingInterest;
    loan.outstandingPrinciple = newOutstandingPrinciple
    // Update outstanding interest when interest payment is made
    // if (interestAllocated > 0) {
    //   loan.outstandingInterest = Math.max(0, (loan.outstandingInterest || 0) - interestAllocated);
    // }

    // Check if payment affects principal and recalculate per-period interest
    let interestChange = undefined;
    if (principalAllocated > 0 && interestCalculationService) {
      const oldPrincipal = loan.loanAmount - oldPrincipalPaid;
      const newPrincipal = loan.loanAmount - loan.principalPaid;

      // Recalculate per-period interest
      const recalculation = interestCalculationService.recalculatePerPeriodInterest(
        oldPrincipal,
        newPrincipal,
        loan.interestRate,
        loan.interestCalculationType
      );

      // Update per-period interest fields
      loan.perPeriodInterest = recalculation.newPerPeriod.amount;
      loan.perPeriodInterestDisplay = recalculation.newPerPeriod.displayText;

      // Add interest history entry
      const historyEntry = {
        date: Timestamp.fromDate(new Date(transactionInput.date)),
        eventType: 'principal_payment' as const,
        principal: newPrincipal,
        perPeriodInterest: recalculation.newPerPeriod.amount,
        perPeriodInterestDisplay: recalculation.newPerPeriod.displayText,
        note: `Principal payment of ₹${principalAllocated.toFixed(2)}`
      };

      loan.interestHistory = loan.interestHistory || [];
      loan.interestHistory.push(historyEntry);

      interestChange = {
        oldPerPeriod: recalculation.oldPerPeriod,
        newPerPeriod: recalculation.newPerPeriod,
        changeAmount: recalculation.changeAmount,
        changePercentage: recalculation.changePercentage
      };
    }

    // Update lastInterestPaymentDate if interest payment
    if (interestAllocated > 0) {
      loan.lastInterestPaymentDate = Timestamp.fromDate(new Date(transactionInput.date));
    }

    loan.updatedAt = Timestamp.now();

    // Save loan
    await this.getDb().collection('loans').doc(loanId).set(loan);

    return { loan, allocation, interestChange };
  }

  /**
   * Process top-up transaction
   * Requirements: 9.1, 9.2, 9.4, 9.5, 9.6, 9.8
   * 
   * Simplified without payment schedule - just updates principal and recalculates interest
   */
  async processTopUp(
    loanId: string,
    tenantId: string,
    topUpAmount: number,
    transactionInput: TransactionInput,
    userId: string,
    interestCalculationService?: any
  ): Promise<{ loan: Loan; interestChange?: any }> {
    // Validate top-up amount
    if (topUpAmount <= 0) {
      throw new CustomValidationError('Top-up amount must be greater than zero', 'topUpAmount');
    }

    // Fetch loan and verify not closed
    const loanDoc = await this.getDb().collection('loans').doc(loanId).get();

    if (!loanDoc.exists) {
      throw new NotFoundError('Loan', loanId);
    }

    const loan = loanDoc.data() as Loan;

    if (!validateTenantAccess(tenantId, loan.tenantId)) {
      throw new NotFoundError('Loan', loanId);
    }

    if (loan.status === 'closed') {
      throw new LoanClosedError(loanId);
    }

    // Calculate old per-period interest before top-up
    let interestChange = undefined;
    if (interestCalculationService) {
      const oldPrincipal = loan.loanAmount - (loan.principalPaid || 0);
      const newPrincipal = oldPrincipal + topUpAmount;

      // Recalculate per-period interest with new principal
      const recalculation = interestCalculationService.recalculatePerPeriodInterest(
        oldPrincipal,
        newPrincipal,
        loan.interestRate,
        loan.interestCalculationType
      );

      // Update per-period interest fields
      loan.perPeriodInterest = recalculation.newPerPeriod.amount;
      loan.perPeriodInterestDisplay = recalculation.newPerPeriod.displayText;

      // Add interest history entry with top-up details
      const historyEntry = {
        date: Timestamp.fromDate(new Date(transactionInput.date)),
        eventType: 'top_up' as const,
        principal: newPrincipal,
        perPeriodInterest: recalculation.newPerPeriod.amount,
        perPeriodInterestDisplay: recalculation.newPerPeriod.displayText,
        note: `Top-up of ₹${topUpAmount.toFixed(2)}`
      };

      loan.interestHistory = loan.interestHistory || [];
      loan.interestHistory.push(historyEntry);

      interestChange = {
        oldPerPeriod: recalculation.oldPerPeriod,
        newPerPeriod: recalculation.newPerPeriod,
        changeAmount: recalculation.changeAmount,
        changePercentage: recalculation.changePercentage
      };
    }

    // Create top-up transaction
    const transaction: Transaction = {
      id: randomUUID(),
      tenantId: tenantId,
      loanId: loanId,
      transactionType: 'top-up',
      date: Timestamp.fromDate(new Date(transactionInput.date)),
      amount: topUpAmount,
      paidBy: transactionInput.paidBy,
      note: transactionInput.note || 'Top-up transaction',
      createdAt: Timestamp.now(),
      createdBy: userId
    };

    // Add top-up amount to loan principal
    loan.loanAmount += topUpAmount;

    // Add transaction to loan
    loan.transactions.push(transaction);
    loan.updatedAt = Timestamp.now();

    // Save loan with new transaction
    await this.getDb().collection('loans').doc(loanId).set(loan);

    return { loan, interestChange };
  }

  /**
   * Calculate loan closure amount
   * Requirements: 7.1, 7.2, 7.3, 11.7
   * 
   * Simplified without payment schedule:
   * - Principal outstanding = loanAmount - principalPaid
   * - Interest outstanding = current outstandingInterest
   * - Accrued interest = any additional interest from last accrual to closure date
   */
  calculateClosureAmount(
    loan: Loan,
    closureDate: Date,
    interestCalculationService: any
  ): {
    principalOutstanding: number;
    interestOutstanding: number;
    accruedInterest: number;
    totalClosureAmount: number;
  } {
    // Calculate principal outstanding
    const principalOutstanding = loan.loanAmount - (loan.principalPaid || 0);

    // Get current outstanding interest
    const interestOutstanding = loan.outstandingInterest || 0;

    // Calculate any additional accrued interest from last accrual date to closure date
    const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
    const accruedInterestResult = interestCalculationService.calculateAccruedInterest(
      loan,
      lastAccrualDate,
      closureDate
    );

    const accruedInterest = accruedInterestResult.accruedInterest;

    // Sum all amounts for total closure amount
    const totalClosureAmount = principalOutstanding + interestOutstanding + accruedInterest;

    return {
      principalOutstanding,
      interestOutstanding,
      accruedInterest,
      totalClosureAmount
    };
  }

  /**
   * Process loan closure
   * Requirements: 7.4, 7.5, 7.6, 7.7, 7.8
   * 
   * Simplified without payment schedule - just marks loan as closed and updates totals
   */
  async processLoanClosure(
    loanId: string,
    tenantId: string,
    closureAmount: number,
    transactionInput: TransactionInput,
    userId: string,
    interestCalculationService: any
  ): Promise<Loan> {
    // Fetch loan
    const loanDoc = await this.getDb().collection('loans').doc(loanId).get();

    if (!loanDoc.exists) {
      throw new NotFoundError('Loan', loanId);
    }

    const loan = loanDoc.data() as Loan;

    if (!validateTenantAccess(tenantId, loan.tenantId)) {
      throw new NotFoundError('Loan', loanId);
    }

    if (loan.status === 'closed') {
      throw new LoanClosedError(loanId);
    }

    // Calculate closure amount
    const closureDetails = this.calculateClosureAmount(
      loan,
      new Date(transactionInput.date),
      interestCalculationService
    );

    // Verify payment amount matches closure amount (with small tolerance for rounding)
    const tolerance = 0.01;
    if (Math.abs(closureAmount - closureDetails.totalClosureAmount) > tolerance) {
      throw new CustomValidationError(
        `Closure amount ${closureAmount} does not match calculated closure amount ${closureDetails.totalClosureAmount}`,
        'closureAmount'
      );
    }

    // Create closure transaction
    const transaction: Transaction = {
      id: randomUUID(),
      tenantId: tenantId,
      loanId: loanId,
      transactionType: 'closure',
      date: Timestamp.fromDate(new Date(transactionInput.date)),
      amount: closureAmount,
      paidBy: transactionInput.paidBy,
      note: transactionInput.note || 'Loan closure transaction',
      allocation: {
        principalAllocated: closureDetails.principalOutstanding,
        interestAllocated: closureDetails.interestOutstanding + closureDetails.accruedInterest,
        excessAmount: 0
      },
      createdAt: Timestamp.now(),
      createdBy: userId
    };

    // Update loan status to 'closed'
    loan.status = 'closed';

    // Set closureDate
    loan.closureDate = Timestamp.now();

    // Update cached totals
    loan.principalPaid = loan.loanAmount;
    loan.interestPaid = (loan.interestPaid || 0) + closureDetails.interestOutstanding + closureDetails.accruedInterest;
    loan.totalPaid = (loan.totalPaid || 0) + closureAmount;

    // Clear outstanding interest
    loan.outstandingInterest = 0;

    loan.transactions.push(transaction);
    loan.updatedAt = Timestamp.now();

    // Save loan
    await this.getDb().collection('loans').doc(loanId).set(loan);

    return loan;
  }

  /**
   * Recalculate loan outstanding amounts based on all transactions
   * Helper method used after update/delete operations
   */
  private recalculateLoanOutstandings(loan: Loan, deletingTransaction?: Transaction): void {
    let principalPaid = 0;
    let interestPaid = 0;
    let outstandingPrinciple = loan.loanAmount;

    // Process all transactions except loan creation
    for (const transaction of loan.transactions) {
      if (transaction.transactionType === 'loan creation') {
        continue;
      }

      if (transaction.transactionType === 'interest payment') {
        interestPaid += transaction.amount;
      } else if (transaction.transactionType === 'principal payment') {
        principalPaid += transaction.amount;
      } else if (transaction.transactionType === 'top-up') {
        outstandingPrinciple += transaction.amount;
      }
    }

    // Update loan fields
    loan.principalPaid = principalPaid;
    loan.interestPaid = interestPaid;
    loan.totalPaid = principalPaid + interestPaid;
    let newOutstandingPrinciple = outstandingPrinciple - principalPaid;
    loan.outstandingPrinciple = newOutstandingPrinciple;

    let newOutstandingInterest = loan.outstandingInterest - interestPaid;

    const newlyCalculatedInterstAfterTopUp = this.interestCalculationService.calculatePerPeriodInterest(newOutstandingPrinciple, loan.interestRate, loan.interestCalculationType)
    newOutstandingInterest = newlyCalculatedInterstAfterTopUp.amount;

    // Recalculate outstanding interest based on current outstanding principle
    const perPeriodInterest = this.interestCalculationService.calculatePerPeriodInterest(
      loan.outstandingPrinciple,
      loan.interestRate,
      loan.interestCalculationType
    );
    
    loan.perPeriodInterest = perPeriodInterest.amount;
    loan.perPeriodInterestDisplay = perPeriodInterest.displayText;
    
    // Calculate outstanding interest from last payment date to now
    const lastPaymentDate = loan.lastInterestPaymentDate?.toDate() || loan.loanDate.toDate();
    const periodsElapsed = this.interestCalculationService.calculatePeriodsElapsed(
      lastPaymentDate,
      new Date(),
      loan.interestCalculationType
    );

    // if(deletingTransaction && deletingTransaction.transactionType === 'interest payment'){
    //   loan.outstandingInterest = newOutstandingInterest + deletingTransaction.amount;
    // }else{
      loan.outstandingInterest = newOutstandingInterest;
    //}
    
    // loan.outstandingInterest = Math.max(0, (periodsElapsed * perPeriodInterest.amount) - interestPaid);
  }

  /**
   * Update an existing transaction
   * Requirements: Transaction modification with outstanding recalculation
   */
  async updateTransaction(
    loanId: string,
    transactionId: string,
    tenantId: string,
    transactionInput: TransactionInput,
    userId: string
  ): Promise<{ loan: Loan; transaction: Transaction }> {
    // Fetch loan and verify tenant access
    const loanDoc = await this.getDb().collection('loans').doc(loanId).get();

    if (!loanDoc.exists) {
      throw new NotFoundError('Loan', loanId);
    }

    const loan = loanDoc.data() as Loan;

    if (!validateTenantAccess(tenantId, loan.tenantId)) {
      throw new NotFoundError('Loan', loanId);
    }

    // Find the transaction to update
    const transactionIndex = loan.transactions.findIndex(t => t.id === transactionId);
    
    if (transactionIndex === -1) {
      throw new NotFoundError('Transaction', transactionId);
    }

    const existingTransaction = loan.transactions[transactionIndex];

    // Prevent updating loan creation transactions
    if (existingTransaction.transactionType === 'loan creation') {
      throw new CustomValidationError('Cannot update loan creation transaction', 'transactionType');
    }

    // Validate transaction input
    const validationResult = this.validateTransaction(transactionInput, loan);
    if (!validationResult.isValid) {
      const errorMessages = validationResult.errors.map(error => error.message).join(', ');
      throw new CustomValidationError(`Transaction validation failed: ${errorMessages}`, validationResult.errors[0].field);
    }

    // Update transaction with new data
    const updatedTransaction: Transaction = {
      ...existingTransaction,
      transactionType: transactionInput.transactionType,
      // date: Timestamp.fromDate(new Date(transactionInput.date)),
      amount: transactionInput.amount,
      paidBy: transactionInput.paidBy,
      note: transactionInput.note,
      updatedAt: Timestamp.now(),
      updatedBy: userId
    };

    // Replace transaction in array
    loan.transactions[transactionIndex] = updatedTransaction;

    // Recalculate all outstanding amounts
    this.recalculateLoanOutstandings(loan);

    loan.updatedAt = Timestamp.now();

    // Save loan
    await this.getDb().collection('loans').doc(loanId).set(loan);

    return { loan, transaction: updatedTransaction };
  }

  /**
   * Delete a transaction
   * Requirements: Transaction deletion with outstanding recalculation
   */
  async deleteTransaction(
    loanId: string,
    transactionId: string,
    tenantId: string
  ): Promise<Loan> {
    // Fetch loan and verify tenant access
    const loanDoc = await this.getDb().collection('loans').doc(loanId).get();

    if (!loanDoc.exists) {
      throw new NotFoundError('Loan', loanId);
    }

    const loan = loanDoc.data() as Loan;

    if (!validateTenantAccess(tenantId, loan.tenantId)) {
      throw new NotFoundError('Loan', loanId);
    }

    // Find the transaction to delete
    const transactionIndex = loan.transactions.findIndex(t => t.id === transactionId);
    
    if (transactionIndex === -1) {
      throw new NotFoundError('Transaction', transactionId);
    }

    const transactionToDelete = loan.transactions[transactionIndex];

    // Prevent deleting loan creation transactions
    if (transactionToDelete.transactionType === 'loan creation') {
      throw new CustomValidationError('Cannot delete loan creation transaction', 'transactionType');
    }

    // Remove transaction from array
    loan.transactions.splice(transactionIndex, 1);

    // Recalculate all outstanding amounts
    this.recalculateLoanOutstandings(loan, transactionToDelete);

    loan.updatedAt = Timestamp.now();

    // Save loan
    await this.getDb().collection('loans').doc(loanId).set(loan);

    return loan;
  }
}
