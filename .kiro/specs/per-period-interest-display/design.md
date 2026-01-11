# Design Document

## Overview

This design enhances the existing loan interest calculation system to prominently display and track per-period interest rates (daily, 15-day, or monthly). The key innovation is making the per-period interest amount the primary display metric, with automatic interest accrual on due dates.

**Core Concept**: The system calculates a per-period interest rate using the formula `(Principal × Rate) / 100` and displays it prominently as "₹X per day", "₹X per 15 days", or "₹X per month". Interest automatically accrues and is added to the outstanding balance on each due date based on the calculation type.

**Key Features**:
- Clear per-period interest display throughout the application
- Automatic interest addition on due dates (daily, 15-day, or monthly)
- Dynamic recalculation when principal changes
- Historical tracking of per-period interest changes
- Enhanced UI components showing per-period rates

## Architecture

### High-Level Component Structure

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                         │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  LoanForm        │  │  LoanDetails     │                │
│  │  (Enhanced)      │  │  (Enhanced)      │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                     │                            │
│  ┌────────┴─────────┐  ┌───────┴──────────┐                │
│  │  LoanCard        │  │  PaymentDialog   │                │
│  │  (Enhanced)      │  │  (Enhanced)      │                │
│  └──────────────────┘  └──────────────────┘                │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────┴────────────────────────────────────┐
│                     Backend Services                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  InterestCalculationService (Enhanced)               │  │
│  │  - calculatePerPeriodInterest()                      │  │
│  │  - calculateAccruedInterest()                        │  │
│  │  - addInterestOnDueDate()                            │  │
│  │  - recalculateAfterPrincipalChange()                 │  │
│  └────────────────────────┬─────────────────────────────┘  │
│                            │                                 │
│  ┌────────────────────────┴─────────────────────────────┐  │
│  │  LoanService (Enhanced)                              │  │
│  │  - getLoanWithPerPeriodInterest()                    │  │
│  │  - processPaymentWithInterestUpdate()                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────┴───────────────────────────────────┐
│                  Firestore Database                          │
│  loans/ - Enhanced with perPeriodInterest fields            │
│  interestHistory/ - Track per-period interest changes       │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow for Interest Accrual

```
1. Scheduled Job (Daily/Monthly) → Check loans with due dates
2. For each loan due → Calculate per-period interest
3. Add interest to outstanding balance → Create accrual transaction
4. Update loan document → Record new outstanding interest
5. Update next due date → Based on calculation type
6. Notify frontend → Display updated balances
```

## Components and Interfaces

### 1. Enhanced InterestCalculationService

```typescript
export interface PerPeriodInterest {
  principal: number;
  interestRate: number;
  calculationType: 'daywise' | '15-day wise' | 'monthly';
  perPeriodAmount: number; // e.g., ₹50 per day
  displayText: string; // e.g., "₹50.00 per day"
  displayShort: string; // e.g., "₹50/day"
}

export interface InterestAccrual {
  loanId: string;
  accrualDate: Timestamp;
  periodsElapsed: number;
  perPeriodInterest: number;
  accruedAmount: number;
  previousOutstanding: number;
  newOutstanding: number;
  calculationType: 'daywise' | '15-day wise' | 'monthly';
}

export interface LoanSummaryWithPerPeriod {
  expected: {
    principal: number;
    totalInterest: number;
    perPeriodInterest: PerPeriodInterest;
  };
  paid: {
    principal: number;
    interest: number;
  };
  pending: {
    principal: number;
    accruedInterest: number;
    perPeriodInterest: PerPeriodInterest;
  };
  nextDueDate: Date;
  periodsElapsed: number;
}

export class InterestCalculationService {
  /**
   * Calculate per-period interest amount
   * Formula: (Principal × Rate) / 100
   */
  calculatePerPeriodInterest(
    principal: number,
    interestRate: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): PerPeriodInterest {
    const perPeriodAmount = (principal * interestRate) / 100;
    
    let periodText: string;
    let shortText: string;
    
    switch (calculationType) {
      case 'daywise':
        periodText = 'per day';
        shortText = '/day';
        break;
      case '15-day wise':
        periodText = 'per 15 days';
        shortText = '/15 days';
        break;
      case 'monthly':
        periodText = 'per month';
        shortText = '/month';
        break;
    }
    
    return {
      principal,
      interestRate,
      calculationType,
      perPeriodAmount,
      displayText: `₹${perPeriodAmount.toFixed(2)} ${periodText}`,
      displayShort: `₹${perPeriodAmount.toFixed(0)}${shortText}`
    };
  }

  /**
   * Calculate total interest for full tenure
   */
  calculateTotalInterestForTenure(
    perPeriodInterest: PerPeriodInterest,
    tenure: number,
    tenureType: 'days' | 'months'
  ): number {
    let numberOfPeriods: number;
    
    switch (perPeriodInterest.calculationType) {
      case 'daywise':
        numberOfPeriods = tenureType === 'days' ? tenure : tenure * 30;
        break;
      case '15-day wise':
        const daysTotal = tenureType === 'days' ? tenure : tenure * 30;
        numberOfPeriods = Math.ceil(daysTotal / 15);
        break;
      case 'monthly':
        numberOfPeriods = tenureType === 'months' ? tenure : Math.ceil(tenure / 30);
        break;
    }
    
    return perPeriodInterest.perPeriodAmount * numberOfPeriods;
  }

  /**
   * Add interest on due date
   * Called by scheduled job or when viewing loan
   */
  async addInterestOnDueDate(
    loan: Loan,
    currentDate: Date
  ): Promise<InterestAccrual | null> {
    const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
    const periodsElapsed = this.calculatePeriodsElapsed(
      lastAccrualDate,
      currentDate,
      loan.interestCalculationType
    );
    
    if (periodsElapsed < 1) {
      return null; // No full period has passed
    }
    
    const perPeriodInterest = this.calculatePerPeriodInterest(
      loan.loanAmount - loan.principalPaid,
      loan.interestRate,
      loan.interestCalculationType
    );
    
    const accruedAmount = perPeriodInterest.perPeriodAmount * periodsElapsed;
    const previousOutstanding = loan.outstandingInterest || 0;
    const newOutstanding = previousOutstanding + accruedAmount;
    
    return {
      loanId: loan.id,
      accrualDate: Timestamp.fromDate(currentDate),
      periodsElapsed,
      perPeriodInterest: perPeriodInterest.perPeriodAmount,
      accruedAmount,
      previousOutstanding,
      newOutstanding,
      calculationType: loan.interestCalculationType
    };
  }

  /**
   * Calculate periods elapsed based on calculation type
   */
  private calculatePeriodsElapsed(
    startDate: Date,
    endDate: Date,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): number {
    const diffMs = endDate.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    switch (calculationType) {
      case 'daywise':
        return diffDays;
      case '15-day wise':
        return Math.floor(diffDays / 15);
      case 'monthly':
        return Math.floor(diffDays / 30);
    }
  }

  /**
   * Recalculate per-period interest after principal change
   */
  recalculatePerPeriodInterest(
    oldPrincipal: number,
    newPrincipal: number,
    interestRate: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): {
    oldPerPeriod: PerPeriodInterest;
    newPerPeriod: PerPeriodInterest;
    changeAmount: number;
    changePercentage: number;
  } {
    const oldPerPeriod = this.calculatePerPeriodInterest(oldPrincipal, interestRate, calculationType);
    const newPerPeriod = this.calculatePerPeriodInterest(newPrincipal, interestRate, calculationType);
    
    const changeAmount = newPerPeriod.perPeriodAmount - oldPerPeriod.perPeriodAmount;
    const changePercentage = ((changeAmount / oldPerPeriod.perPeriodAmount) * 100);
    
    return {
      oldPerPeriod,
      newPerPeriod,
      changeAmount,
      changePercentage
    };
  }

  /**
   * Get loan summary with per-period interest
   */
  getLoanSummaryWithPerPeriod(
    loan: Loan,
    currentDate: Date
  ): LoanSummaryWithPerPeriod {
    const currentPrincipal = loan.loanAmount - loan.principalPaid;
    const perPeriodInterest = this.calculatePerPeriodInterest(
      currentPrincipal,
      loan.interestRate,
      loan.interestCalculationType
    );
    
    const totalInterestForTenure = this.calculateTotalInterestForTenure(
      perPeriodInterest,
      loan.tenure,
      loan.tenureType
    );
    
    const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
    const periodsElapsed = this.calculatePeriodsElapsed(
      lastAccrualDate,
      currentDate,
      loan.interestCalculationType
    );
    
    const accruedInterest = perPeriodInterest.perPeriodAmount * periodsElapsed;
    
    return {
      expected: {
        principal: loan.loanAmount,
        totalInterest: totalInterestForTenure,
        perPeriodInterest: this.calculatePerPeriodInterest(
          loan.loanAmount,
          loan.interestRate,
          loan.interestCalculationType
        )
      },
      paid: {
        principal: loan.principalPaid,
        interest: loan.interestPaid
      },
      pending: {
        principal: currentPrincipal,
        accruedInterest: (loan.outstandingInterest || 0) + accruedInterest,
        perPeriodInterest
      },
      nextDueDate: this.calculateNextDueDate(lastAccrualDate, loan.interestCalculationType),
      periodsElapsed
    };
  }

  /**
   * Calculate next due date based on calculation type
   */
  private calculateNextDueDate(
    lastDate: Date,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  ): Date {
    const nextDate = new Date(lastDate);
    
    switch (calculationType) {
      case 'daywise':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case '15-day wise':
        nextDate.setDate(nextDate.getDate() + 15);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
    }
    
    return nextDate;
  }
}
```

### 2. Enhanced Loan Data Model

```typescript
export interface Loan {
  // ... existing fields ...
  
  // Per-period interest tracking
  perPeriodInterest: number; // Cached per-period amount (e.g., 50 for ₹50/day)
  perPeriodInterestDisplay: string; // Cached display text (e.g., "₹50.00 per day")
  
  // Interest accrual tracking
  outstandingInterest: number; // Total interest accrued but not paid
  lastInterestAccrualDate?: Timestamp; // Last date interest was added
  lastInterestPaymentDate?: Timestamp; // Last date interest was paid
  nextInterestDueDate?: Timestamp; // Next date interest will be added
  
  // Historical tracking
  interestHistory: InterestHistoryEntry[];
}

export interface InterestHistoryEntry {
  date: Timestamp;
  eventType: 'loan_creation' | 'principal_payment' | 'interest_payment' | 'top_up' | 'accrual';
  principal: number;
  perPeriodInterest: number;
  perPeriodInterestDisplay: string;
  note?: string;
}
```

### 3. Frontend Components Enhancement

#### LoanForm Component

```typescript
interface LoanFormState {
  // ... existing fields ...
  
  // Calculated fields
  perPeriodInterest: PerPeriodInterest | null;
  totalInterestForTenure: number;
}

// Display in form:
// Principal: ₹2,500
// Interest Rate: 2% (daywise)
// Per-Day Interest: ₹50.00 per day
// Tenure: 40 days
// Total Interest: ₹2,000
// Total Amount: ₹4,500
```

#### LoanCard Component

```typescript
// Display format:
// Loan #12345
// Principal: ₹2,500
// Interest: ₹50/day
// Tenure: 40 days
// Due: Oct 15, 2025
```

#### LoanDetails Component

```typescript
// Display format:
// Principal: ₹2,500
// Interest Rate: 2% (Simple, Daywise)
// Per-Day Interest: ₹50.00 per day
// 
// Expected (Full Tenure):
//   Principal: ₹2,500
//   Interest: ₹2,000 (40 days × ₹50/day)
//   Total: ₹4,500
//
// Paid:
//   Principal: ₹500
//   Interest: ₹500
//   Total: ₹1,000
//
// Pending:
//   Principal: ₹2,000
//   Accrued Interest: ₹350 (7 days × ₹50/day)
//   Current Per-Day Interest: ₹40/day (on ₹2,000)
//   Total Outstanding: ₹2,350
```

#### PaymentDialog Component

```typescript
// Display when recording payment:
// Current Outstanding:
//   Principal: ₹2,000
//   Accrued Interest: ₹350 (7 days × ₹50/day)
//   Total: ₹2,350
//
// Current Per-Day Interest: ₹40/day
//
// Payment Amount: [input]
// Payment Type: [Interest / Principal / Mixed]
//
// After Payment (if ₹500 principal payment):
//   New Principal: ₹1,500
//   New Per-Day Interest: ₹30/day
```

## Data Models

### Enhanced Loan Collection

```typescript
// Firestore: /loans/{loanId}
{
  id: "loan123",
  tenantId: "tenant1",
  customerId: "cust456",
  loanAmount: 2500,
  interestRate: 2,
  interestType: "simple",
  interestCalculationType: "daywise",
  tenure: 40,
  tenureType: "days",
  
  // Per-period interest (cached)
  perPeriodInterest: 50,
  perPeriodInterestDisplay: "₹50.00 per day",
  
  // Accrual tracking
  outstandingInterest: 350,
  lastInterestAccrualDate: Timestamp,
  lastInterestPaymentDate: Timestamp,
  nextInterestDueDate: Timestamp,
  
  // Payment tracking
  principalPaid: 500,
  interestPaid: 500,
  totalPaid: 1000,
  
  // History
  interestHistory: [
    {
      date: Timestamp,
      eventType: "loan_creation",
      principal: 2500,
      perPeriodInterest: 50,
      perPeriodInterestDisplay: "₹50.00 per day"
    },
    {
      date: Timestamp,
      eventType: "principal_payment",
      principal: 2000,
      perPeriodInterest: 40,
      perPeriodInterestDisplay: "₹40.00 per day",
      note: "Principal reduced by ₹500"
    }
  ],
  
  status: "active",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### Interest Accrual Collection (Optional - for audit trail)

```typescript
// Firestore: /interestAccruals/{accrualId}
{
  id: "accrual123",
  loanId: "loan123",
  tenantId: "tenant1",
  accrualDate: Timestamp,
  periodsElapsed: 7,
  perPeriodInterest: 50,
  accruedAmount: 350,
  previousOutstanding: 0,
  newOutstanding: 350,
  calculationType: "daywise",
  createdAt: Timestamp
}
```

## Error Handling

### New Error Types

```typescript
export class InterestAccrualError extends Error {
  constructor(loanId: string, message: string) {
    super(`Interest accrual failed for loan ${loanId}: ${message}`);
    this.name = 'InterestAccrualError';
  }
}

export class InvalidPeriodError extends Error {
  constructor(calculationType: string) {
    super(`Invalid period calculation for type: ${calculationType}`);
    this.name = 'InvalidPeriodError';
  }
}
```

## Testing Strategy

### Unit Tests

1. **Per-Period Interest Calculation**
   - Test daywise: ₹2,500 at 2% = ₹50/day
   - Test monthly: ₹10,000 at 2% = ₹200/month
   - Test 15-day wise: ₹5,000 at 3% = ₹150/15 days
   - Test with decimal results
   - Test with zero principal
   - Test with negative values (should error)

2. **Total Interest Calculation**
   - Test 40 days × ₹50/day = ₹2,000
   - Test 6 months × ₹200/month = ₹1,200
   - Test partial periods
   - Test tenure type conversions

3. **Interest Accrual**
   - Test daily accrual (7 days × ₹50 = ₹350)
   - Test monthly accrual (2 months × ₹200 = ₹400)
   - Test partial period accrual
   - Test accrual with no periods elapsed

4. **Principal Change Impact**
   - Test recalculation after payment
   - Test recalculation after top-up
   - Test percentage change calculation
   - Test display text updates

### Integration Tests

1. **Loan Creation Flow**
   - Create loan → Verify per-period interest calculated
   - Verify display text generated
   - Verify history entry created

2. **Payment Flow**
   - Record interest payment → Verify outstanding reduced
   - Record principal payment → Verify per-period recalculated
   - Verify history updated

3. **Accrual Flow**
   - Wait for due date → Verify interest added
   - Verify next due date updated
   - Verify accrual transaction created

### Test Scenarios

```typescript
// Scenario 1: Daywise loan with payment
const loan = createLoan({
  principal: 2500,
  rate: 2,
  calculationType: 'daywise',
  tenure: 40,
  tenureType: 'days'
});
// Expected: perPeriodInterest = 50, display = "₹50.00 per day"

// After 10 days
const accrued = calculateAccrued(loan, 10);
// Expected: accruedInterest = 500

// After ₹500 principal payment
const updated = recordPayment(loan, { amount: 500, type: 'principal' });
// Expected: newPrincipal = 2000, newPerPeriod = 40, display = "₹40.00 per day"

// Scenario 2: Monthly loan with top-up
const loan2 = createLoan({
  principal: 10000,
  rate: 2,
  calculationType: 'monthly',
  tenure: 6,
  tenureType: 'months'
});
// Expected: perPeriodInterest = 200, display = "₹200.00 per month"

// After 2 months
const accrued2 = calculateAccrued(loan2, 2);
// Expected: accruedInterest = 400

// After ₹5000 top-up
const updated2 = processTopUp(loan2, 5000);
// Expected: newPrincipal = 15000, newPerPeriod = 300, display = "₹300.00 per month"
```

## Implementation Considerations

### Performance Optimizations

1. **Caching**: Store perPeriodInterest and perPeriodInterestDisplay in loan document
2. **Batch Processing**: Process interest accruals in batches for multiple loans
3. **Lazy Calculation**: Calculate accrued interest on-demand rather than storing
4. **Indexing**: Create index on nextInterestDueDate for scheduled jobs

### Scheduled Jobs

```typescript
// Cloud Function scheduled to run daily
export const processInterestAccruals = functions.pubsub
  .schedule('0 0 * * *') // Run at midnight
  .onRun(async (context) => {
    const today = new Date();
    
    // Find loans with due dates today or earlier
    const loansSnapshot = await db.collection('loans')
      .where('status', '==', 'active')
      .where('nextInterestDueDate', '<=', Timestamp.fromDate(today))
      .get();
    
    for (const loanDoc of loansSnapshot.docs) {
      const loan = loanDoc.data() as Loan;
      await processLoanInterestAccrual(loan, today);
    }
  });
```

### Migration Strategy

1. **Phase 1**: Add new fields to existing loans
   - Run migration script to calculate and store perPeriodInterest
   - Add perPeriodInterestDisplay
   - Initialize outstandingInterest

2. **Phase 2**: Update frontend components
   - Enhance LoanForm to show per-period interest
   - Update LoanCard display
   - Enhance LoanDetails view

3. **Phase 3**: Enable automatic accrual
   - Deploy scheduled function
   - Monitor accrual processing
   - Verify calculations

## API Endpoints

### Enhanced Loan Endpoints

```
GET /v1/loans/:loanId
Response includes:
{
  ...loan fields,
  perPeriodInterest: 50,
  perPeriodInterestDisplay: "₹50.00 per day",
  outstandingInterest: 350,
  summary: {
    expected: { principal, totalInterest, perPeriodInterest },
    paid: { principal, interest },
    pending: { principal, accruedInterest, perPeriodInterest }
  }
}

POST /v1/loans/:loanId/transactions
Request:
{
  transactionType: "principal payment",
  amount: 500,
  ...
}
Response includes:
{
  loan: { ...updated loan },
  interestChange: {
    oldPerPeriod: { amount: 50, display: "₹50.00 per day" },
    newPerPeriod: { amount: 40, display: "₹40.00 per day" },
    changeAmount: -10,
    changePercentage: -20
  }
}

GET /v1/loans/:loanId/interest-history
Response:
{
  history: [
    {
      date: "2025-10-01",
      eventType: "loan_creation",
      principal: 2500,
      perPeriodInterest: 50,
      display: "₹50.00 per day"
    },
    ...
  ]
}
```

## Security Considerations

1. **Tenant Isolation**: Always filter by tenantId
2. **Validation**: Validate all interest calculations
3. **Audit Trail**: Log all interest accruals and changes
4. **Rate Limits**: Limit API calls for interest calculations
5. **Data Integrity**: Use transactions for accrual updates

## Scalability

1. **Batch Processing**: Process accruals in batches of 100 loans
2. **Async Processing**: Use queues for large-scale accruals
3. **Caching**: Cache per-period calculations
4. **Sharding**: Shard by tenantId for large deployments
5. **Monitoring**: Track accrual processing times and failures
