# Design Document

## Overview

This design enhances the existing gold loan management system with a per-period interest calculation model, comprehensive payment tracking, and transaction processing capabilities. The key innovation is calculating interest as a per-period amount (per day, per 15 days, or per month) that accrues continuously, similar to how interest accumulates in real-world lending scenarios.

**Core Concept**: Instead of calculating total interest upfront, the system calculates a per-period interest rate (e.g., ₹50/day or ₹200/month) and tracks how interest accrues over time. This allows for:
- Real-time interest accrual tracking
- Accurate payoff calculations at any point
- Flexible payment handling (interest and principal can be paid separately)
- Dynamic recalculation when principal changes (top-ups or principal payments)

The design follows a service-oriented architecture where:
- **InterestCalculationService (Enhanced)**: Calculates per-period interest rates and tracks accrual
- **PaymentScheduleService**: Manages payment schedule generation, storage, and retrieval
- **TransactionService**: Handles transaction recording and payment allocation logic
- **LoanService (Enhanced)**: Orchestrates payment operations and loan lifecycle management

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     API Layer (Controllers)                  │
│  LoanController | TransactionController | PaymentController  │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────────┐
│                     Service Layer                            │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  LoanService     │  │ TransactionSvc   │                │
│  │  (Enhanced)      │  │  (New)           │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                     │                            │
│  ┌────────┴─────────┐  ┌───────┴──────────┐                │
│  │ InterestCalcSvc  │  │ PaymentSchedule  │                │
│  │  (Enhanced)      │  │  Service (New)   │                │
│  └──────────────────┘  └──────────────────┘                │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────────┐
│                  Data Layer (Firestore)                      │
│  loans/  |  paymentSchedules/  |  transactions/             │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow for Payment Processing

```
1. User records payment → TransactionController
2. Validate transaction → TransactionService
3. Fetch loan & schedule → LoanService + PaymentScheduleService
4. Allocate payment → TransactionService.allocatePayment()
5. Update schedule → PaymentScheduleService.updateSchedule()
6. Record transaction → Firestore (loans.transactions)
7. Recalculate balances → InterestCalculationService
8. Return updated loan → Response
```

## Per-Period Interest Calculation Logic

### Calculation Formula

The per-period interest is calculated as:

```
Per-Period Interest = (Principal × Interest Rate) / 100
```

This formula applies regardless of the calculation type (daywise, 15-day wise, or monthly). The difference is in how we interpret and accumulate the interest:

**Example 1: Daywise Calculation**
- Principal: ₹2,500
- Interest Rate: 2% per day
- Per-Day Interest: (2,500 × 2) / 100 = ₹50 per day
- Tenure: 40 days
- Total Interest: ₹50 × 40 = ₹2,000

**Example 2: Monthly Calculation**
- Principal: ₹10,000
- Interest Rate: 2% per month
- Per-Month Interest: (10,000 × 2) / 100 = ₹200 per month
- Tenure: 6 months
- Total Interest: ₹200 × 6 = ₹1,200

**Example 3: 15-Day Wise Calculation**
- Principal: ₹5,000
- Interest Rate: 3% per 15 days
- Per-15-Day Interest: (5,000 × 3) / 100 = ₹150 per 15 days
- Tenure: 60 days (4 periods of 15 days)
- Total Interest: ₹150 × 4 = ₹600

### Interest Accrual Logic

Interest accrues continuously based on the calculation type:

1. **Daywise**: Interest accrues daily. If 10 days have passed, accrued interest = per-day interest × 10
2. **15-Day Wise**: Interest accrues per 15-day period. Partial periods are pro-rated (e.g., 7 days = 7/15 of the period interest)
3. **Monthly**: Interest accrues monthly. Partial months are pro-rated (e.g., 15 days = 15/30 of the month interest)

### Payment Allocation Logic

When a payment is received:

1. **Interest Payment**: Reduces accrued interest. If payment exceeds accrued interest, excess goes to principal
2. **Principal Payment**: Reduces principal. Per-period interest is recalculated based on new principal
3. **Mixed Payment**: First applied to accrued interest, then to principal

### Principal Change Impact

When principal changes (due to principal payment or top-up):

```typescript
// Recalculate per-period interest
newPerPeriodInterest = (newPrincipal × interestRate) / 100

// Example: Principal payment of ₹500 on ₹2,500 loan at 2% daywise
// Old per-day interest: (2,500 × 2) / 100 = ₹50/day
// New principal: ₹2,000
// New per-day interest: (2,000 × 2) / 100 = ₹40/day
```

### Display Format

The system displays interest in three ways:

1. **Per-Period Rate**: "₹50.00 per day" or "₹200.00 per month"
2. **Accrued Interest**: Current accumulated interest (e.g., "₹350.00" after 7 days at ₹50/day)
3. **Total Interest for Tenure**: Expected total interest if loan runs full term

## Components and Interfaces

### 1. PaymentScheduleService (New)

Manages payment schedule lifecycle including generation, storage, updates, and retrieval.

```typescript
export class PaymentScheduleService {
  /**
   * Generate and persist payment schedule for a loan
   */
  async generateAndSaveSchedule(loan: Loan): Promise<PaymentSchedule>

  /**
   * Retrieve payment schedule for a loan
   */
  async getScheduleByLoanId(loanId: string, tenantId: string): Promise<PaymentSchedule | null>

  /**
   * Update payment schedule after payment
   */
  async updateScheduleWithPayment(
    loanId: string,
    tenantId: string,
    paymentAmount: number,
    paymentDate: Date,
    transactionId: string
  ): Promise<PaymentSchedule>

  /**
   * Regenerate schedule after top-up
   */
  async regenerateScheduleAfterTopUp(
    loan: Loan,
    topUpAmount: number
  ): Promise<PaymentSchedule>

  /**
   * Mark installments as paid based on allocation
   */
  private markInstallmentsAsPaid(
    schedule: PaymentSchedule,
    allocation: PaymentAllocation
  ): void

  /**
   * Get next unpaid installment
   */
  getNextUnpaidInstallment(schedule: PaymentSchedule): PaymentScheduleItem | null

  /**
   * Get all overdue installments
   */
  getOverdueInstallments(schedule: PaymentSchedule): PaymentScheduleItem[]
}
```

### 2. TransactionService (New)

Handles all transaction-related operations including recording, validation, and payment allocation.

```typescript
export interface PaymentAllocation {
  transactionId: string;
  totalAmount: number;
  allocations: Array<{
    installmentIndex: number;
    principalPaid: number;
    interestPaid: number;
    totalPaid: number;
    isFullyPaid: boolean;
  }>;
  remainingAmount: number;
}

export class TransactionService {
  /**
   * Record a new transaction (interest payment, principal payment, top-up)
   */
  async recordTransaction(
    loanId: string,
    tenantId: string,
    transactionInput: TransactionInput
  ): Promise<{ loan: Loan; allocation: PaymentAllocation }>

  /**
   * Allocate payment to installments (interest first, then principal)
   */
  allocatePayment(
    paymentAmount: number,
    schedule: PaymentSchedule,
    loan: Loan
  ): PaymentAllocation

  /**
   * Process top-up transaction
   */
  async processTopUp(
    loanId: string,
    tenantId: string,
    topUpAmount: number,
    transactionInput: TransactionInput
  ): Promise<Loan>

  /**
   * Calculate loan closure amount
   */
  calculateClosureAmount(
    loan: Loan,
    schedule: PaymentSchedule,
    closureDate: Date
  ): {
    principalOutstanding: number;
    interestOutstanding: number;
    accruedInterest: number;
    totalClosureAmount: number;
  }

  /**
   * Process loan closure
   */
  async processLoanClosure(
    loanId: string,
    tenantId: string,
    closureAmount: number,
    transactionInput: TransactionInput
  ): Promise<Loan>

  /**
   * Validate transaction input
   */
  private validateTransaction(
    transactionInput: TransactionInput,
    loan: Loan
  ): { isValid: boolean; errors: string[] }
}
```

### 3. Enhanced InterestCalculationService

Extends existing service with per-period interest calculation and accrual tracking.

```typescript
// Add to existing InterestCalculationService

export interface PerPeriodInterest {
  principal: number;
  interestRate: number;
  calculationType: 'daywise' | '15-day wise' | 'monthly';
  perPeriodAmount: number; // e.g., ₹50 per day or ₹200 per month
  displayText: string; // e.g., "₹50.00 per day" or "₹200.00 per month"
}

export interface AccruedInterest {
  fromDate: Date;
  toDate: Date;
  periodsElapsed: number; // days, 15-day periods, or months
  principalAmount: number;
  perPeriodInterest: number;
  accruedInterest: number;
  calculationType: 'daywise' | '15-day wise' | 'monthly';
}

export interface LoanSummary {
  expected: {
    principal: number;
    interest: number;
  };
  paid: {
    principal: number;
    interest: number;
  };
  pending: {
    principal: number;
    interest: number;
  };
  perPeriodInterest: PerPeriodInterest;
}

export class InterestCalculationService {
  // ... existing methods ...

  /**
   * Calculate per-period interest amount
   * For daywise: (Principal × Rate) / 100 per day
   * For 15-day wise: (Principal × Rate) / 100 per 15 days
   * For monthly: (Principal × Rate) / 100 per month
   */
  calculatePerPeriodInterest(
    principal: number,
    interestRate: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): PerPeriodInterest

  /**
   * Calculate total interest for full tenure
   */
  calculateTotalInterestForTenure(
    principal: number,
    interestRate: number,
    tenure: number,
    tenureType: 'days' | 'months',
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): number

  /**
   * Calculate accrued interest from last payment to current date
   */
  calculateAccruedInterest(
    loan: Loan,
    lastInterestPaymentDate: Date,
    currentDate: Date
  ): AccruedInterest

  /**
   * Calculate pro-rated interest for partial period
   */
  calculateProRatedInterest(
    principal: number,
    interestRate: number,
    periodsElapsed: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): number

  /**
   * Calculate interest for specific date range
   */
  calculateInterestForPeriod(
    principal: number,
    interestRate: number,
    startDate: Date,
    endDate: Date,
    interestType: 'simple' | 'compound',
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): number

  /**
   * Get loan summary with Expected/Paid/Pending breakdown
   */
  getLoanSummary(
    loan: Loan,
    currentDate: Date
  ): LoanSummary

  /**
   * Recalculate per-period interest after principal change
   */
  recalculatePerPeriodInterest(
    newPrincipal: number,
    interestRate: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): PerPeriodInterest
}
```

### 4. Enhanced LoanService

Orchestrates payment operations and integrates new services.

```typescript
// Add to existing LoanService

export class LoanService {
  private paymentScheduleService: PaymentScheduleService;
  private transactionService: TransactionService;

  // ... existing methods ...

  /**
   * Record payment transaction
   */
  async recordPayment(
    loanId: string,
    tenantId: string,
    transactionInput: TransactionInput
  ): Promise<{
    loan: Loan;
    allocation: PaymentAllocation;
    updatedSchedule: PaymentSchedule;
  }>

  /**
   * Process top-up
   */
  async processTopUp(
    loanId: string,
    tenantId: string,
    topUpAmount: number,
    transactionInput: TransactionInput
  ): Promise<{
    loan: Loan;
    newSchedule: PaymentSchedule;
  }>

  /**
   * Get loan closure details
   */
  async getLoanClosureDetails(
    loanId: string,
    tenantId: string,
    closureDate?: Date
  ): Promise<{
    loan: Loan;
    closureAmount: number;
    breakdown: {
      principalOutstanding: number;
      interestOutstanding: number;
      accruedInterest: number;
    };
  }>

  /**
   * Close loan
   */
  async closeLoan(
    loanId: string,
    tenantId: string,
    closureAmount: number,
    transactionInput: TransactionInput
  ): Promise<Loan>

  /**
   * Get loan with complete payment information
   */
  async getLoanWithPaymentInfo(
    loanId: string,
    tenantId: string
  ): Promise<LoanWithPaymentInfo>
}
```

### 5. New Controllers

```typescript
export class TransactionController {
  /**
   * Record a payment transaction
   * POST /v1/loans/:loanId/transactions
   */
  async recordTransaction(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Get all transactions for a loan
   * GET /v1/loans/:loanId/transactions
   */
  async getTransactions(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Get transaction by ID
   * GET /v1/loans/:loanId/transactions/:transactionId
   */
  async getTransactionById(req: AuthenticatedRequest, res: Response): Promise<void>
}

export class PaymentController {
  /**
   * Get payment schedule
   * GET /v1/loans/:loanId/payment-schedule
   */
  async getPaymentSchedule(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Get next payment due
   * GET /v1/loans/:loanId/next-payment
   */
  async getNextPaymentDue(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Get overdue payments
   * GET /v1/loans/:loanId/overdue-payments
   */
  async getOverduePayments(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Get loan closure details
   * GET /v1/loans/:loanId/closure-details
   */
  async getClosureDetails(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Process loan closure
   * POST /v1/loans/:loanId/close
   */
  async closeLoan(req: AuthenticatedRequest, res: Response): Promise<void>

  /**
   * Process top-up
   * POST /v1/loans/:loanId/top-up
   */
  async processTopUp(req: AuthenticatedRequest, res: Response): Promise<void>
}
```

## Data Models

### Enhanced Loan Model

```typescript
export interface Loan {
  // ... existing fields ...
  
  // New fields for per-period interest tracking
  status: 'active' | 'closed' | 'defaulted';
  closureDate?: Timestamp;
  
  // Cached totals for performance
  totalPaid: number;
  principalPaid: number;
  interestPaid: number;
  
  // Per-period interest tracking
  perPeriodInterest: number; // e.g., 50 for ₹50/day or 200 for ₹200/month
  lastInterestPaymentDate?: Timestamp; // Track when interest was last paid
  accruedInterestAsOfDate?: Timestamp; // Last calculated accrued interest date
  accruedInterestAmount?: number; // Cached accrued interest (updated periodically)
}
```

### PaymentSchedule Collection

```typescript
export interface PaymentSchedule {
  id: string; // Auto-generated
  loanId: string;
  tenantId: string;
  version: number; // Incremented on regeneration (top-up)
  totalPrincipal: number;
  totalInterest: number;
  totalAmount: number;
  schedule: PaymentScheduleItem[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isActive: boolean; // Only latest version is active
}

export interface PaymentScheduleItem {
  installmentNumber: number;
  dueDate: Timestamp;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  
  // Payment tracking
  isPaid: boolean;
  isPartiallyPaid: boolean;
  paidAmount: number;
  principalPaid: number;
  interestPaid: number;
  paidDate?: Timestamp;
  transactionIds: string[]; // Multiple transactions can pay one installment
  
  // Status
  isOverdue: boolean;
  daysOverdue: number;
}
```

### Enhanced Transaction Model

```typescript
export interface Transaction {
  id: string;
  tenantId: string;
  loanId: string; // Add for easier querying
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
  date: Timestamp;
  amount: number;
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string;
  
  // Payment allocation details
  allocation?: {
    installmentsPaid: number[];
    principalAllocated: number;
    interestAllocated: number;
    excessAmount: number;
  };
  
  // Metadata
  createdAt: Timestamp;
  createdBy: string; // User ID
}
```

### Firestore Collection Structure

```
/loans/{loanId}
  - All existing loan fields
  - status, closureDate, totalPaid, principalPaid, interestPaid
  - transactions: Transaction[] (embedded)

/paymentSchedules/{scheduleId}
  - loanId, tenantId, version
  - schedule: PaymentScheduleItem[]
  - isActive
  
/paymentSchedules (indexes)
  - loanId + isActive (composite)
  - tenantId + loanId (composite)
```

## Error Handling

### Error Types

```typescript
export class InsufficientPaymentError extends Error {
  constructor(required: number, provided: number) {
    super(`Insufficient payment: required ${required}, provided ${provided}`);
    this.name = 'InsufficientPaymentError';
  }
}

export class LoanClosedError extends Error {
  constructor(loanId: string) {
    super(`Loan ${loanId} is already closed`);
    this.name = 'LoanClosedError';
  }
}

export class InvalidTransactionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidTransactionError';
  }
}

export class ScheduleNotFoundError extends Error {
  constructor(loanId: string) {
    super(`Payment schedule not found for loan ${loanId}`);
    this.name = 'ScheduleNotFoundError';
  }
}
```

### Error Handling Strategy

1. **Validation Errors**: Return 400 with detailed validation messages
2. **Not Found Errors**: Return 404 with resource information
3. **Business Logic Errors**: Return 422 with explanation
4. **System Errors**: Return 500 with generic message (log details)

## Testing Strategy

### Unit Tests

1. **InterestCalculationService**
   - Test simple interest calculations for all frequencies
   - Test compound interest calculations for all frequencies
   - Test accrued interest calculations
   - Test pro-rated interest calculations
   - Test edge cases (zero principal, negative rates, etc.)

2. **PaymentScheduleService**
   - Test schedule generation for different loan types
   - Test schedule updates after payments
   - Test schedule regeneration after top-up
   - Test overdue installment identification

3. **TransactionService**
   - Test payment allocation logic (interest first)
   - Test partial payment handling
   - Test overpayment handling
   - Test top-up processing
   - Test closure amount calculation

### Integration Tests

1. **Payment Flow**
   - Create loan → Generate schedule → Record payment → Verify allocation
   - Record multiple payments → Verify cumulative effect
   - Record partial payment → Verify installment status

2. **Top-Up Flow**
   - Create loan → Record payments → Process top-up → Verify new schedule
   - Verify original transactions preserved
   - Verify new principal reflected

3. **Closure Flow**
   - Create loan → Record payments → Calculate closure → Close loan
   - Verify final balances
   - Verify loan status

### Test Data Scenarios

1. **Daywise Interest Calculation (Example from Reference)**
   - Principal: ₹2,500
   - Rate: 2% per day
   - Tenure: 40 days
   - Per-Day Interest: ₹50
   - Total Interest: ₹2,000
   - Expected Display: "Interest: ₹50.00 (per day)"
   - After 10 days: Accrued interest = ₹500

2. **Monthly Interest Calculation (Example from Reference)**
   - Principal: ₹10,000
   - Rate: 2% per month
   - Tenure: 6 months
   - Per-Month Interest: ₹200
   - Total Interest: ₹1,200
   - Expected Display: "Interest: ₹200.00 (per month)"
   - After 2 months: Accrued interest = ₹400

3. **15-Day Wise Interest Calculation**
   - Principal: ₹5,000
   - Rate: 3% per 15 days
   - Tenure: 60 days (4 periods)
   - Per-15-Day Interest: ₹150
   - Total Interest: ₹600
   - Expected Display: "Interest: ₹150.00 (per 15 days)"
   - After 30 days (2 periods): Accrued interest = ₹300

4. **Interest Payment Scenario**
   - Loan: ₹2,500 at 2% daywise for 40 days
   - After 10 days: Accrued interest = ₹500
   - Payment: ₹500 (interest payment)
   - Result: Interest paid = ₹500, principal unchanged = ₹2,500
   - Per-day interest remains: ₹50/day

5. **Principal Payment Scenario**
   - Loan: ₹2,500 at 2% daywise for 40 days
   - After 10 days: Accrued interest = ₹500
   - Payment: ₹1,000 (principal payment)
   - Result: ₹500 to interest, ₹500 to principal
   - New principal: ₹2,000
   - New per-day interest: ₹40/day

6. **Top-Up Scenario**
   - Original: ₹10,000 at 2% monthly for 6 months (₹200/month)
   - After 2 months: ₹400 interest accrued
   - Top-up: ₹5,000
   - New principal: ₹15,000
   - New per-month interest: ₹300/month
   - Remaining tenure: 4 months
   - Additional interest: ₹1,200

## Implementation Considerations

### Performance Optimizations

1. **Caching**: Store calculated totals (totalPaid, principalPaid, interestPaid) in loan document
2. **Indexing**: Create composite indexes for tenant + loan queries
3. **Batch Operations**: Use Firestore batch writes for schedule updates
4. **Lazy Loading**: Load payment schedule only when needed

### Data Consistency

1. **Transactions**: Use Firestore transactions for payment recording
2. **Atomic Updates**: Update loan and schedule atomically
3. **Version Control**: Use version field in payment schedule to handle concurrent updates

### Security

1. **Tenant Isolation**: Always filter by tenantId in all queries
2. **Authorization**: Verify user has access to loan before operations
3. **Input Validation**: Validate all transaction inputs before processing
4. **Audit Trail**: Log all payment operations with user information

### Scalability

1. **Pagination**: Implement pagination for transaction lists
2. **Archival**: Move closed loans to separate collection after 1 year
3. **Aggregation**: Pre-calculate summary statistics for dashboard
4. **Sharding**: Consider sharding by tenantId for large deployments

## Migration Strategy

### Phase 1: Add New Services (No Breaking Changes)
- Implement PaymentScheduleService
- Implement TransactionService
- Add new endpoints
- Keep existing functionality intact

### Phase 2: Generate Schedules for Existing Loans
- Create migration script
- Generate payment schedules for all active loans
- Validate generated schedules

### Phase 3: Update Frontend
- Add payment recording UI
- Add payment schedule display
- Add closure flow UI

### Phase 4: Deprecate Old Methods (Optional)
- Mark old methods as deprecated
- Provide migration guide
- Remove after grace period

## API Endpoints

### Transaction Endpoints

```
POST   /v1/loans/:loanId/transactions          - Record payment
GET    /v1/loans/:loanId/transactions          - List transactions
GET    /v1/loans/:loanId/transactions/:id      - Get transaction
```

### Payment Endpoints

```
GET    /v1/loans/:loanId/payment-schedule      - Get schedule
GET    /v1/loans/:loanId/next-payment          - Get next due
GET    /v1/loans/:loanId/overdue-payments      - Get overdue
GET    /v1/loans/:loanId/closure-details       - Get closure info
POST   /v1/loans/:loanId/close                 - Close loan
POST   /v1/loans/:loanId/top-up                - Process top-up
```

### Request/Response Examples

#### Record Payment

**Request:**
```json
POST /v1/loans/abc123/transactions
{
  "transactionType": "interest payment",
  "date": "2025-10-03",
  "amount": 500,
  "paidBy": "UPI",
  "note": "October interest payment"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": { /* updated loan */ },
    "allocation": {
      "transactionId": "txn123",
      "totalAmount": 500,
      "allocations": [
        {
          "installmentIndex": 0,
          "principalPaid": 0,
          "interestPaid": 500,
          "totalPaid": 500,
          "isFullyPaid": true
        }
      ],
      "remainingAmount": 0
    },
    "updatedSchedule": { /* payment schedule */ }
  }
}
```

#### Get Payment Schedule

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "abc123",
    "totalPrincipal": 10000,
    "totalInterest": 1200,
    "totalAmount": 11200,
    "schedule": [
      {
        "installmentNumber": 1,
        "dueDate": "2025-11-02",
        "principalAmount": 1666.67,
        "interestAmount": 200,
        "totalAmount": 1866.67,
        "isPaid": true,
        "paidAmount": 1866.67,
        "paidDate": "2025-11-01",
        "isOverdue": false
      },
      {
        "installmentNumber": 2,
        "dueDate": "2025-12-02",
        "principalAmount": 1666.67,
        "interestAmount": 200,
        "totalAmount": 1866.67,
        "isPaid": false,
        "paidAmount": 0,
        "isOverdue": false
      }
    ]
  }
}
```
