# Per-Period Interest Display API Documentation

This document provides comprehensive documentation for the Per-Period Interest Display feature API endpoints. This feature enhances the loan system to prominently display and track per-period interest rates (daily, 15-day, or monthly) with automatic interest accrual.

## Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Enhanced Loan Endpoints](#enhanced-loan-endpoints)
- [Interest History Endpoint](#interest-history-endpoint)
- [Per-Period Interest Calculations](#per-period-interest-calculations)
- [Scheduled Job Behavior](#scheduled-job-behavior)
- [Error Codes](#error-codes)
- [Common Response Format](#common-response-format)

---

## Overview

The Per-Period Interest Display feature introduces the following key enhancements:

1. **Per-Period Interest Calculation**: Interest is calculated and displayed as a per-period amount (e.g., ₹50 per day, ₹200 per month)
2. **Automatic Interest Accrual**: Interest automatically accrues and is added to outstanding balance on due dates
3. **Dynamic Recalculation**: Per-period interest recalculates when principal changes due to payments or top-ups
4. **Historical Tracking**: Complete history of per-period interest changes over the loan lifecycle
5. **Enhanced API Responses**: All loan-related endpoints now include per-period interest information

**Core Formula**: Per-Period Interest = (Principal × Rate) / 100

---

## Authentication

All endpoints require authentication via Firebase Auth. Include the Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase-id-token>
```

The authenticated user's `tenantId` is automatically extracted and used for data isolation.

### Token Expiration

Firebase ID tokens expire after 1 hour. Implement token refresh logic in your client application to maintain uninterrupted access.

---

## Enhanced Loan Endpoints

### 1. Create Loan (Enhanced)

Create a new loan with automatic per-period interest calculation.

**Endpoint:** `POST /v1/loans`

**Requirements:** 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 11.1

**Request Body:**
```json
{
  "customerId": "cust123",
  "loanAmount": 2500,
  "interestRate": 2,
  "interestType": "simple",
  "interestCalculationType": "daywise",
  "tenure": 40,
  "tenureType": "days",
  "loanDate": "2025-10-01T00:00:00.000Z",
  "items": []
}
```

**Request Body Fields:**
- `customerId` (string, required): Customer ID
- `loanAmount` (number, required): Principal amount
- `interestRate` (number, required): Interest rate percentage
- `interestType` (string, required): "simple" or "compound"
- `interestCalculationType` (string, required): "daywise", "15-day wise", or "monthly"
- `tenure` (number, required): Loan duration
- `tenureType` (string, required): "days" or "months"
- `loanDate` (ISO 8601 date string, required): Loan start date
- `items` (array, optional): Array of loan items

**Success Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "tenantId": "tenant456",
    "customerId": "cust123",
    "loanAmount": 2500,
    "interestRate": 2,
    "interestType": "simple",
    "interestCalculationType": "daywise",
    "tenure": 40,
    "tenureType": "days",
    "loanDate": "2025-10-01T00:00:00.000Z",
    
    "perPeriodInterest": 50,
    "perPeriodInterestDisplay": "₹50.00 per day",
    "outstandingInterest": 0,
    "lastInterestAccrualDate": "2025-10-01T00:00:00.000Z",
    "nextInterestDueDate": "2025-10-02T00:00:00.000Z",
    
    "interestHistory": [
      {
        "date": "2025-10-01T00:00:00.000Z",
        "eventType": "loan_creation",
        "principal": 2500,
        "perPeriodInterest": 50,
        "perPeriodInterestDisplay": "₹50.00 per day",
        "note": "Loan created"
      }
    ],
    
    "principalPaid": 0,
    "interestPaid": 0,
    "totalPaid": 0,
    "status": "active",
    "createdAt": "2025-10-01T10:00:00.000Z",
    "updatedAt": "2025-10-01T10:00:00.000Z"
  }
}
```

**New Fields in Response:**
- `perPeriodInterest` (number): Calculated per-period interest amount (e.g., 50 for ₹50/day)
- `perPeriodInterestDisplay` (string): Formatted display text (e.g., "₹50.00 per day")
- `outstandingInterest` (number): Total accrued interest not yet paid (initialized to 0)
- `lastInterestAccrualDate` (ISO 8601): Last date interest was accrued (initialized to loan date)
- `nextInterestDueDate` (ISO 8601): Next date interest will be added to outstanding balance
- `interestHistory` (array): Historical record of per-period interest changes

**Calculation Examples:**

1. **Daywise Calculation:**
   - Principal: ₹2,500, Rate: 2% daywise
   - Per-Day Interest: (2500 × 2) / 100 = ₹50 per day
   - Display: "₹50.00 per day"

2. **Monthly Calculation:**
   - Principal: ₹10,000, Rate: 2% monthly
   - Per-Month Interest: (10000 × 2) / 100 = ₹200 per month
   - Display: "₹200.00 per month"

3. **15-Day Wise Calculation:**
   - Principal: ₹5,000, Rate: 3% per 15 days
   - Per-15-Day Interest: (5000 × 3) / 100 = ₹150 per 15 days
   - Display: "₹150.00 per 15 days"

**Usage Notes:**
- Per-period interest is automatically calculated on loan creation
- Initial interest history entry is created
- Next interest due date is set based on calculation type
- Outstanding interest starts at 0
- Total interest for tenure can be calculated: perPeriodInterest × number of periods

---

### 2. Get Loan by ID (Enhanced)

Retrieve a loan with per-period interest details and current accrued interest.

**Endpoint:** `GET /v1/loans/:id`

**Requirements:** 2.1, 2.2, 2.3, 2.4, 3.4

**Path Parameters:**
- `id` (string, required): Loan ID

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "customerId": "cust123",
    "loanAmount": 2500,
    "interestRate": 2,
    "interestCalculationType": "daywise",
    "tenure": 40,
    "tenureType": "days",
    
    "perPeriodInterest": 40,
    "perPeriodInterestDisplay": "₹40.00 per day",
    "outstandingInterest": 350,
    "lastInterestAccrualDate": "2025-10-01T00:00:00.000Z",
    "lastInterestPaymentDate": "2025-10-05T00:00:00.000Z",
    "nextInterestDueDate": "2025-10-09T00:00:00.000Z",
    
    "principalPaid": 500,
    "interestPaid": 500,
    "totalPaid": 1000,
    
    "summary": {
      "expected": {
        "principal": 2500,
        "totalInterest": 2000,
        "perPeriodInterest": {
          "principal": 2500,
          "interestRate": 2,
          "calculationType": "daywise",
          "perPeriodAmount": 50,
          "displayText": "₹50.00 per day",
          "displayShort": "₹50/day"
        }
      },
      "paid": {
        "principal": 500,
        "interest": 500
      },
      "pending": {
        "principal": 2000,
        "accruedInterest": 630,
        "perPeriodInterest": {
          "principal": 2000,
          "interestRate": 2,
          "calculationType": "daywise",
          "perPeriodAmount": 40,
          "displayText": "₹40.00 per day",
          "displayShort": "₹40/day"
        }
      },
      "nextDueDate": "2025-10-09T00:00:00.000Z",
      "periodsElapsed": 7
    },
    
    "status": "active",
    "createdAt": "2025-10-01T10:00:00.000Z",
    "updatedAt": "2025-10-08T14:30:00.000Z"
  }
}
```

**Enhanced Response Fields:**

**Loan-Level Fields:**
- `perPeriodInterest`: Current per-period interest amount based on outstanding principal
- `perPeriodInterestDisplay`: Formatted display text
- `outstandingInterest`: Total interest accrued but not paid
- `lastInterestAccrualDate`: Last date interest was added to outstanding balance
- `lastInterestPaymentDate`: Last date interest payment was made
- `nextInterestDueDate`: Next date interest will be automatically added

**Summary Object:**
- `expected`: Original loan expectations
  - `principal`: Original loan amount
  - `totalInterest`: Total interest for full tenure
  - `perPeriodInterest`: Original per-period interest details
- `paid`: Amounts paid to date
  - `principal`: Principal paid
  - `interest`: Interest paid
- `pending`: Current outstanding amounts
  - `principal`: Outstanding principal
  - `accruedInterest`: Interest accrued to date (includes outstandingInterest + newly accrued)
  - `perPeriodInterest`: Current per-period interest based on outstanding principal
- `nextDueDate`: Next interest due date
- `periodsElapsed`: Number of periods elapsed since last accrual

**Accrued Interest Calculation:**
- Accrued Interest = outstandingInterest + (periodsElapsed × current perPeriodInterest)
- Example: 350 (outstanding) + (7 days × ₹40/day) = ₹630

**Usage Notes:**
- Summary provides complete financial picture of the loan
- Accrued interest is calculated in real-time based on current date
- Per-period interest reflects current outstanding principal (may differ from original)
- Use this endpoint to display loan details with current financial status

---

### 3. Get All Loans (Enhanced)

Retrieve all loans with per-period interest information.

**Endpoint:** `GET /v1/loans`

**Requirements:** 12.1, 12.2, 12.3

**Query Parameters:**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 10)
- `search` (string, optional): Search term for filtering

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loans": [
      {
        "id": "loan123",
        "customerId": "cust123",
        "customerName": "John Doe",
        "loanAmount": 2500,
        "interestRate": 2,
        "interestCalculationType": "daywise",
        "tenure": 40,
        "tenureType": "days",
        
        "perPeriodInterest": 40,
        "perPeriodInterestDisplay": "₹40.00 per day",
        "outstandingInterest": 350,
        
        "principalPaid": 500,
        "interestPaid": 500,
        "totalPaid": 1000,
        "status": "active",
        "loanDate": "2025-10-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalLoans": 47,
      "loansPerPage": 10
    }
  }
}
```

**Usage Notes:**
- Each loan includes per-period interest information
- Useful for displaying loan cards with per-period rates
- Per-period interest shown is current (based on outstanding principal)
- Outstanding interest shows total accrued interest not yet paid

---

### 4. Record Payment Transaction (Enhanced)

Record a payment with automatic per-period interest recalculation when principal changes.

**Endpoint:** `POST /v1/loans/:loanId/transactions`

**Requirements:** 4.1, 4.2, 4.4, 4.5, 7.4, 7.5, 7.6, 11.2, 12.5

**Path Parameters:**
- `loanId` (string, required): Loan ID

**Request Body:**
```json
{
  "transactionType": "principal payment",
  "date": "2025-10-08T00:00:00.000Z",
  "amount": 500,
  "paidBy": "UPI",
  "note": "Principal payment"
}
```

**Success Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "loanAmount": 2500,
      "interestRate": 2,
      "interestCalculationType": "daywise",
      
      "perPeriodInterest": 40,
      "perPeriodInterestDisplay": "₹40.00 per day",
      "outstandingInterest": 350,
      "lastInterestPaymentDate": "2025-10-08T00:00:00.000Z",
      
      "principalPaid": 500,
      "interestPaid": 0,
      "totalPaid": 500,
      
      "interestHistory": [
        {
          "date": "2025-10-01T00:00:00.000Z",
          "eventType": "loan_creation",
          "principal": 2500,
          "perPeriodInterest": 50,
          "perPeriodInterestDisplay": "₹50.00 per day"
        },
        {
          "date": "2025-10-08T00:00:00.000Z",
          "eventType": "principal_payment",
          "principal": 2000,
          "perPeriodInterest": 40,
          "perPeriodInterestDisplay": "₹40.00 per day",
          "note": "Principal reduced by ₹500"
        }
      ],
      
      "status": "active"
    },
    "transaction": {
      "id": "txn789",
      "transactionType": "principal payment",
      "date": "2025-10-08T00:00:00.000Z",
      "amount": 500,
      "paidBy": "UPI",
      "note": "Principal payment",
      "createdAt": "2025-10-08T14:30:00.000Z"
    },
    "interestChange": {
      "oldPerPeriod": {
        "principal": 2500,
        "interestRate": 2,
        "calculationType": "daywise",
        "perPeriodAmount": 50,
        "displayText": "₹50.00 per day",
        "displayShort": "₹50/day"
      },
      "newPerPeriod": {
        "principal": 2000,
        "interestRate": 2,
        "calculationType": "daywise",
        "perPeriodAmount": 40,
        "displayText": "₹40.00 per day",
        "displayShort": "₹40/day"
      },
      "changeAmount": -10,
      "changePercentage": -20
    }
  }
}
```

**Enhanced Response Fields:**

**interestChange Object** (only present when principal changes):
- `oldPerPeriod`: Per-period interest before payment
  - `principal`: Principal before payment
  - `perPeriodAmount`: Old per-period interest amount
  - `displayText`: Formatted display text
  - `displayShort`: Short format for compact display
- `newPerPeriod`: Per-period interest after payment
  - `principal`: Principal after payment
  - `perPeriodAmount`: New per-period interest amount
  - `displayText`: Formatted display text
  - `displayShort`: Short format
- `changeAmount`: Difference in per-period interest (negative = decrease)
- `changePercentage`: Percentage change in per-period interest

**Interest History Entry:**
- New entry added when per-period interest changes
- Records the event, date, new principal, and new per-period interest
- Includes optional note describing the change

**Behavior by Transaction Type:**

1. **Interest Payment:**
   - Reduces `outstandingInterest`
   - Updates `lastInterestPaymentDate`
   - Does NOT change per-period interest (principal unchanged)
   - No `interestChange` object in response

2. **Principal Payment:**
   - Reduces outstanding principal
   - Recalculates per-period interest based on new principal
   - Updates `perPeriodInterest` and `perPeriodInterestDisplay`
   - Adds interest history entry
   - Returns `interestChange` object showing old vs new

3. **Mixed Payment:**
   - Applies to interest first, then principal
   - If principal portion exists, recalculates per-period interest
   - Returns `interestChange` if principal was affected

**Calculation Example:**

Before Payment:
- Principal: ₹2,500
- Rate: 2% daywise
- Per-Day Interest: ₹50/day

After ₹500 Principal Payment:
- New Principal: ₹2,000
- Rate: 2% daywise (unchanged)
- New Per-Day Interest: (2000 × 2) / 100 = ₹40/day
- Change: -₹10/day (-20%)

**Usage Notes:**
- Per-period interest automatically recalculates when principal changes
- Interest history tracks all changes for audit trail
- Use `interestChange` object to display impact to user
- Frontend can show "Your daily interest decreased from ₹50 to ₹40"
- Interest payments don't affect per-period interest (only principal payments do)

---

### 5. Process Top-Up (Enhanced)

Add funds to a loan with automatic per-period interest recalculation.

**Endpoint:** `POST /v1/loans/:loanId/top-up`

**Requirements:** 4.3, 4.4, 4.5, 11.2, 12.6

**Path Parameters:**
- `loanId` (string, required): Loan ID

**Request Body:**
```json
{
  "topUpAmount": 5000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-15T00:00:00.000Z",
    "amount": 5000,
    "paidBy": "bank transfer",
    "note": "Additional loan amount"
  }
}
```

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "loanAmount": 7500,
      "interestRate": 2,
      "interestCalculationType": "daywise",
      
      "perPeriodInterest": 140,
      "perPeriodInterestDisplay": "₹140.00 per day",
      "outstandingInterest": 350,
      
      "principalPaid": 500,
      "interestPaid": 0,
      "totalPaid": 500,
      
      "interestHistory": [
        {
          "date": "2025-10-01T00:00:00.000Z",
          "eventType": "loan_creation",
          "principal": 2500,
          "perPeriodInterest": 50,
          "perPeriodInterestDisplay": "₹50.00 per day"
        },
        {
          "date": "2025-10-08T00:00:00.000Z",
          "eventType": "principal_payment",
          "principal": 2000,
          "perPeriodInterest": 40,
          "perPeriodInterestDisplay": "₹40.00 per day"
        },
        {
          "date": "2025-10-15T00:00:00.000Z",
          "eventType": "top_up",
          "principal": 7000,
          "perPeriodInterest": 140,
          "perPeriodInterestDisplay": "₹140.00 per day",
          "note": "Top-up of ₹5,000 added"
        }
      ],
      
      "status": "active"
    },
    "transaction": {
      "id": "txn888",
      "transactionType": "top-up",
      "date": "2025-10-15T00:00:00.000Z",
      "amount": 5000,
      "paidBy": "bank transfer",
      "note": "Additional loan amount"
    },
    "interestChange": {
      "oldPerPeriod": {
        "principal": 2000,
        "interestRate": 2,
        "calculationType": "daywise",
        "perPeriodAmount": 40,
        "displayText": "₹40.00 per day",
        "displayShort": "₹40/day"
      },
      "newPerPeriod": {
        "principal": 7000,
        "interestRate": 2,
        "calculationType": "daywise",
        "perPeriodAmount": 140,
        "displayText": "₹140.00 per day",
        "displayShort": "₹140/day"
      },
      "changeAmount": 100,
      "changePercentage": 250
    },
    "newSchedule": {
      "id": "schedule124",
      "loanId": "loan123",
      "version": 2,
      "schedule": []
    }
  }
}
```

**Top-Up Calculation:**

Before Top-Up:
- Outstanding Principal: ₹2,000 (₹2,500 - ₹500 paid)
- Per-Day Interest: ₹40/day

Top-Up Amount: ₹5,000

After Top-Up:
- New Principal: ₹2,000 + ₹5,000 = ₹7,000
- New Per-Day Interest: (7000 × 2) / 100 = ₹140/day
- Change: +₹100/day (+250%)

**Usage Notes:**
- Top-up adds to outstanding principal (not original loan amount)
- Per-period interest recalculates based on new total principal
- Interest history records the top-up event
- Payment schedule is regenerated with new principal
- Original interest rate is maintained
- `interestChange` shows significant increase in per-period interest
- Frontend should clearly communicate the impact to user

---

## Interest History Endpoint

### Get Interest History

Retrieve complete history of per-period interest changes for a loan.

**Endpoint:** `GET /v1/loans/:loanId/interest-history`

**Requirements:** 11.1, 11.2, 11.3, 11.4, 11.5

**Path Parameters:**
- `loanId` (string, required): Loan ID

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "history": [
      {
        "date": "2025-10-01T00:00:00.000Z",
        "eventType": "loan_creation",
        "principal": 2500,
        "perPeriodInterest": 50,
        "perPeriodInterestDisplay": "₹50.00 per day",
        "note": "Loan created"
      },
      {
        "date": "2025-10-08T00:00:00.000Z",
        "eventType": "principal_payment",
        "principal": 2000,
        "perPeriodInterest": 40,
        "perPeriodInterestDisplay": "₹40.00 per day",
        "note": "Principal reduced by ₹500",
        "changeFromPrevious": {
          "principalChange": -500,
          "interestChange": -10,
          "percentageChange": -20
        }
      },
      {
        "date": "2025-10-15T00:00:00.000Z",
        "eventType": "top_up",
        "principal": 7000,
        "perPeriodInterest": 140,
        "perPeriodInterestDisplay": "₹140.00 per day",
        "note": "Top-up of ₹5,000 added",
        "changeFromPrevious": {
          "principalChange": 5000,
          "interestChange": 100,
          "percentageChange": 250
        }
      },
      {
        "date": "2025-10-20T00:00:00.000Z",
        "eventType": "accrual",
        "principal": 7000,
        "perPeriodInterest": 140,
        "perPeriodInterestDisplay": "₹140.00 per day",
        "note": "Interest accrued: 5 days × ₹140 = ₹700",
        "changeFromPrevious": {
          "principalChange": 0,
          "interestChange": 0,
          "percentageChange": 0
        }
      }
    ]
  }
}
```

**Response Fields:**

**History Entry:**
- `date`: Date of the event
- `eventType`: Type of event that caused the change
  - `loan_creation`: Initial loan creation
  - `principal_payment`: Principal payment that reduced per-period interest
  - `interest_payment`: Interest payment (no per-period interest change)
  - `top_up`: Top-up that increased per-period interest
  - `accrual`: Automatic interest accrual (no per-period interest change)
- `principal`: Principal amount at this point
- `perPeriodInterest`: Per-period interest amount at this point
- `perPeriodInterestDisplay`: Formatted display text
- `note`: Description of the event
- `changeFromPrevious`: Comparison with previous entry
  - `principalChange`: Change in principal (positive = increase, negative = decrease)
  - `interestChange`: Change in per-period interest
  - `percentageChange`: Percentage change in per-period interest

**Event Types:**

1. **loan_creation**: Initial loan setup
   - First entry in history
   - No `changeFromPrevious` (nothing to compare to)

2. **principal_payment**: Payment that reduced principal
   - Shows decrease in per-period interest
   - Negative `interestChange` and `percentageChange`

3. **interest_payment**: Payment of accrued interest only
   - Principal unchanged, so per-period interest unchanged
   - Zero `interestChange`

4. **top_up**: Additional funds added
   - Shows increase in per-period interest
   - Positive `interestChange` and `percentageChange`

5. **accrual**: Automatic interest addition
   - Records when interest was added to outstanding balance
   - No change in per-period interest (principal unchanged)

**Usage Notes:**
- History is sorted chronologically (oldest first)
- Use this to display a timeline of interest rate changes
- Frontend can visualize changes with charts or timeline components
- Useful for explaining to customers how their interest rate has changed
- Accrual events show when interest was automatically added
- Each entry includes comparison with previous entry for easy visualization

**Display Recommendations:**
- Show timeline with date, event type, and per-period interest
- Highlight increases (red/orange) and decreases (green)
- Show percentage change badges
- Include notes for context
- Filter by event type if needed

---

## Per-Period Interest Calculations

### Calculation Formula

**Base Formula:**
```
Per-Period Interest = (Principal × Rate) / 100
```

**Examples by Calculation Type:**

#### 1. Daywise Calculation

```
Principal: ₹2,500
Rate: 2% per day
Per-Day Interest = (2500 × 2) / 100 = ₹50 per day
```

**Total Interest for Tenure:**
```
Tenure: 40 days
Total Interest = ₹50/day × 40 days = ₹2,000
```

#### 2. Monthly Calculation

```
Principal: ₹10,000
Rate: 2% per month
Per-Month Interest = (10000 × 2) / 100 = ₹200 per month
```

**Total Interest for Tenure:**
```
Tenure: 6 months
Total Interest = ₹200/month × 6 months = ₹1,200
```

#### 3. 15-Day Wise Calculation

```
Principal: ₹5,000
Rate: 3% per 15 days
Per-15-Day Interest = (5000 × 3) / 100 = ₹150 per 15 days
```

**Total Interest for Tenure:**
```
Tenure: 60 days
Number of 15-day periods = 60 / 15 = 4 periods
Total Interest = ₹150 × 4 = ₹600
```

### Accrued Interest Calculation

**Formula:**
```
Accrued Interest = Outstanding Interest + (Periods Elapsed × Current Per-Period Interest)
```

**Example (Daywise):**
```
Outstanding Interest: ₹350 (previously accrued)
Current Per-Period Interest: ₹40/day
Days Since Last Accrual: 7 days
Newly Accrued: 7 × ₹40 = ₹280
Total Accrued Interest: ₹350 + ₹280 = ₹630
```

**Example (Monthly):**
```
Outstanding Interest: ₹400
Current Per-Period Interest: ₹200/month
Months Since Last Accrual: 2 months
Newly Accrued: 2 × ₹200 = ₹400
Total Accrued Interest: ₹400 + ₹400 = ₹800
```

### Recalculation After Principal Change

**Formula:**
```
Old Per-Period Interest = (Old Principal × Rate) / 100
New Per-Period Interest = (New Principal × Rate) / 100
Change Amount = New Per-Period Interest - Old Per-Period Interest
Change Percentage = (Change Amount / Old Per-Period Interest) × 100
```

**Example (Principal Payment):**
```
Before Payment:
  Principal: ₹2,500
  Rate: 2% daywise
  Per-Day Interest: (2500 × 2) / 100 = ₹50/day

Payment: ₹500 principal

After Payment:
  Principal: ₹2,000
  Rate: 2% daywise
  Per-Day Interest: (2000 × 2) / 100 = ₹40/day
  
Change:
  Amount: ₹40 - ₹50 = -₹10/day
  Percentage: (-10 / 50) × 100 = -20%
```

**Example (Top-Up):**
```
Before Top-Up:
  Principal: ₹2,000
  Rate: 2% daywise
  Per-Day Interest: ₹40/day

Top-Up: ₹5,000

After Top-Up:
  Principal: ₹7,000
  Rate: 2% daywise
  Per-Day Interest: (7000 × 2) / 100 = ₹140/day
  
Change:
  Amount: ₹140 - ₹40 = +₹100/day
  Percentage: (100 / 40) × 100 = +250%
```

### Period Calculation

**Daywise:**
```
Periods Elapsed = Days Between Dates
Example: Oct 1 to Oct 8 = 7 days
```

**15-Day Wise:**
```
Periods Elapsed = Floor(Days Between Dates / 15)
Example: Oct 1 to Oct 31 = 30 days = 2 periods (30 / 15)
```

**Monthly:**
```
Periods Elapsed = Floor(Days Between Dates / 30)
Example: Oct 1 to Dec 1 = 61 days = 2 months (61 / 30)
```

### Next Due Date Calculation

**Daywise:**
```
Next Due Date = Last Accrual Date + 1 day
Example: Last accrual Oct 1 → Next due Oct 2
```

**15-Day Wise:**
```
Next Due Date = Last Accrual Date + 15 days
Example: Last accrual Oct 1 → Next due Oct 16
```

**Monthly:**
```
Next Due Date = Last Accrual Date + 1 month
Example: Last accrual Oct 1 → Next due Nov 1
```

---

## Scheduled Job Behavior

### Automatic Interest Accrual Job

**Schedule:** Runs daily at midnight (00:00 UTC)

**Function:** `processInterestAccruals`

**Purpose:** Automatically add per-period interest to outstanding balance on due dates

### Job Workflow

```
1. Query loans where nextInterestDueDate <= current date
2. For each loan:
   a. Calculate periods elapsed since last accrual
   b. Calculate accrued interest (periods × per-period interest)
   c. Add accrued interest to outstanding interest
   d. Update lastInterestAccrualDate to current date
   e. Calculate and update nextInterestDueDate
   f. Create accrual transaction record
   g. Add interest history entry
3. Log processing results
4. Handle errors and continue with other loans
```

### Example Scenario

**Loan Details:**
- Loan ID: loan123
- Calculation Type: daywise
- Per-Day Interest: ₹50/day
- Last Accrual Date: Oct 1, 2025
- Next Due Date: Oct 2, 2025
- Outstanding Interest: ₹0

**Job Execution (Oct 2, 2025 at 00:00):**

1. **Query:** Finds loan123 (nextInterestDueDate = Oct 2)

2. **Calculate:**
   - Periods Elapsed: 1 day (Oct 1 to Oct 2)
   - Accrued Amount: 1 × ₹50 = ₹50

3. **Update Loan:**
   - Outstanding Interest: ₹0 + ₹50 = ₹50
   - Last Accrual Date: Oct 2, 2025
   - Next Due Date: Oct 3, 2025

4. **Create Records:**
   - Accrual transaction: ₹50 added
   - Interest history entry: accrual event

**Next Day (Oct 3, 2025 at 00:00):**
- Outstanding Interest: ₹50 + ₹50 = ₹100
- Last Accrual Date: Oct 3, 2025
- Next Due Date: Oct 4, 2025

### Monthly Accrual Example

**Loan Details:**
- Calculation Type: monthly
- Per-Month Interest: ₹200/month
- Last Accrual Date: Oct 1, 2025
- Next Due Date: Nov 1, 2025

**Job Execution (Nov 1, 2025 at 00:00):**

1. **Calculate:**
   - Periods Elapsed: 1 month (Oct 1 to Nov 1)
   - Accrued Amount: 1 × ₹200 = ₹200

2. **Update:**
   - Outstanding Interest: +₹200
   - Last Accrual Date: Nov 1, 2025
   - Next Due Date: Dec 1, 2025

### Error Handling

**Individual Loan Failures:**
- Errors are caught and logged
- Job continues processing other loans
- Failed loans are retried on next run

**Retry Logic:**
- Exponential backoff for repeated failures
- Maximum 3 retry attempts
- Alerts sent after 3 consecutive failures

**Logging:**
- Success: Number of loans processed
- Errors: Loan ID, error message, stack trace
- Performance: Processing time per loan

### Monitoring

**Metrics Tracked:**
- Total loans processed
- Total interest accrued
- Processing time
- Error count
- Failed loan IDs

**Alerts:**
- Job failure (no loans processed)
- High error rate (>10% failures)
- Processing time exceeded (>5 minutes)
- Individual loan repeated failures

### Manual Triggering

**Use Cases:**
- Backfill missed accruals
- Test accrual logic
- Process specific date range

**Note:** Manual triggering should be done with caution to avoid duplicate accruals

---

## Error Codes

### Validation Errors (400 Bad Request)

#### INVALID_PRINCIPAL
```json
{
  "success": false,
  "error": {
    "code": "INVALID_PRINCIPAL",
    "message": "Principal must be a positive number"
  }
}
```
**Cause:** Principal is zero, negative, or not a number

---

#### INVALID_INTEREST_RATE
```json
{
  "success": false,
  "error": {
    "code": "INVALID_INTEREST_RATE",
    "message": "Interest rate must be a positive number"
  }
}
```
**Cause:** Interest rate is zero, negative, or not a number

---

#### INVALID_CALCULATION_TYPE
```json
{
  "success": false,
  "error": {
    "code": "INVALID_CALCULATION_TYPE",
    "message": "Calculation type must be 'daywise', '15-day wise', or 'monthly'"
  }
}
```
**Cause:** Invalid interest calculation type provided

---

#### INVALID_TENURE
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TENURE",
    "message": "Tenure must be a positive number"
  }
}
```
**Cause:** Tenure is zero, negative, or not a number

---

### Business Logic Errors (422 Unprocessable Entity)

#### INTEREST_ACCRUAL_ERROR
```json
{
  "success": false,
  "error": {
    "code": "INTEREST_ACCRUAL_ERROR",
    "message": "Failed to accrue interest for loan loan123: Invalid period calculation"
  }
}
```
**Cause:** Error during automatic interest accrual process

**Resolution:**
- Check loan dates are valid
- Verify calculation type is correct
- Ensure last accrual date is not in the future

---

#### INVALID_PERIOD_ERROR
```json
{
  "success": false,
  "error": {
    "code": "INVALID_PERIOD_ERROR",
    "message": "Invalid period calculation for type: daywise"
  }
}
```
**Cause:** Error calculating periods elapsed between dates

**Resolution:**
- Verify dates are valid
- Check calculation type is supported
- Ensure start date is before end date

---

#### LOAN_CLOSED
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot perform operation on closed loan"
  }
}
```
**Cause:** Attempting to modify a closed loan

**Resolution:**
- Verify loan status before operations
- Use appropriate endpoint for closed loans

---

### Not Found Errors (404 Not Found)

#### LOAN_NOT_FOUND
```json
{
  "success": false,
  "error": {
    "code": "LOAN_NOT_FOUND",
    "message": "Loan with id loan123 not found"
  }
}
```
**Cause:** Loan ID doesn't exist or user doesn't have access

---

#### INTEREST_HISTORY_NOT_FOUND
```json
{
  "success": false,
  "error": {
    "code": "INTEREST_HISTORY_NOT_FOUND",
    "message": "Interest history not found for loan loan123"
  }
}
```
**Cause:** Loan exists but has no interest history

**Resolution:**
- Run migration script to populate interest history
- Verify loan was created after feature deployment

---

### Authentication Errors (401 Unauthorized)

#### AUTHENTICATION_ERROR
```json
{
  "success": false,
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "User not authenticated"
  }
}
```
**Cause:** Missing or invalid Firebase auth token

**Resolution:**
- Include valid Firebase ID token in Authorization header
- Refresh expired token

---

### Authorization Errors (403 Forbidden)

#### TENANT_ACCESS_DENIED
```json
{
  "success": false,
  "error": {
    "code": "TENANT_ACCESS_DENIED",
    "message": "Access denied to loan in different tenant"
  }
}
```
**Cause:** Attempting to access loan from different tenant

**Resolution:**
- Verify user is accessing loans from their own tenant
- Check tenant ID in request

---

## Common Response Format

### Success Response Structure

All successful API responses follow this format:

```json
{
  "success": true,
  "data": {
    // Response data specific to the endpoint
  }
}
```

### Error Response Structure

All error responses follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      // Optional additional error details
    }
  }
}
```

### HTTP Status Codes

- **200 OK**: Successful GET request
- **201 Created**: Successful POST request that created a resource
- **400 Bad Request**: Validation error or malformed request
- **401 Unauthorized**: Authentication required or failed
- **403 Forbidden**: User doesn't have permission
- **404 Not Found**: Resource not found
- **422 Unprocessable Entity**: Business logic error
- **500 Internal Server Error**: Server error

---

## API Usage Examples

### Example 1: Create Loan and Track Interest

**Step 1: Create Loan**

```bash
POST /v1/loans
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "cust123",
  "loanAmount": 2500,
  "interestRate": 2,
  "interestType": "simple",
  "interestCalculationType": "daywise",
  "tenure": 40,
  "tenureType": "days",
  "loanDate": "2025-10-01T00:00:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "perPeriodInterest": 50,
    "perPeriodInterestDisplay": "₹50.00 per day",
    "outstandingInterest": 0,
    "nextInterestDueDate": "2025-10-02T00:00:00.000Z"
  }
}
```

**Step 2: Check Loan After 7 Days**

```bash
GET /v1/loans/loan123
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "perPeriodInterest": 50,
    "outstandingInterest": 350,
    "summary": {
      "pending": {
        "accruedInterest": 350,
        "perPeriodInterest": {
          "perPeriodAmount": 50,
          "displayText": "₹50.00 per day"
        }
      },
      "periodsElapsed": 0
    }
  }
}
```

**Explanation:**
- 7 days have passed since loan creation
- Scheduled job has added ₹50/day × 7 days = ₹350 to outstanding interest
- Per-period interest remains ₹50/day (principal unchanged)

---

### Example 2: Record Payment and See Interest Change

**Step 1: Record Principal Payment**

```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "principal payment",
  "date": "2025-10-08T00:00:00.000Z",
  "amount": 500,
  "paidBy": "UPI"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": {
      "perPeriodInterest": 40,
      "perPeriodInterestDisplay": "₹40.00 per day",
      "principalPaid": 500
    },
    "interestChange": {
      "oldPerPeriod": {
        "perPeriodAmount": 50,
        "displayText": "₹50.00 per day"
      },
      "newPerPeriod": {
        "perPeriodAmount": 40,
        "displayText": "₹40.00 per day"
      },
      "changeAmount": -10,
      "changePercentage": -20
    }
  }
}
```

**Explanation:**
- Principal reduced from ₹2,500 to ₹2,000
- Per-day interest automatically recalculated: ₹50 → ₹40
- 20% decrease in daily interest
- Future interest will accrue at ₹40/day

**Step 2: View Interest History**

```bash
GET /v1/loans/loan123/interest-history
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "history": [
      {
        "date": "2025-10-01T00:00:00.000Z",
        "eventType": "loan_creation",
        "principal": 2500,
        "perPeriodInterest": 50,
        "perPeriodInterestDisplay": "₹50.00 per day"
      },
      {
        "date": "2025-10-08T00:00:00.000Z",
        "eventType": "principal_payment",
        "principal": 2000,
        "perPeriodInterest": 40,
        "perPeriodInterestDisplay": "₹40.00 per day",
        "changeFromPrevious": {
          "principalChange": -500,
          "interestChange": -10,
          "percentageChange": -20
        }
      }
    ]
  }
}
```

---

### Example 3: Process Top-Up

**Step 1: Process Top-Up**

```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 5000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-15T00:00:00.000Z",
    "amount": 5000,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": {
      "loanAmount": 7500,
      "perPeriodInterest": 140,
      "perPeriodInterestDisplay": "₹140.00 per day"
    },
    "interestChange": {
      "oldPerPeriod": {
        "principal": 2000,
        "perPeriodAmount": 40,
        "displayText": "₹40.00 per day"
      },
      "newPerPeriod": {
        "principal": 7000,
        "perPeriodAmount": 140,
        "displayText": "₹140.00 per day"
      },
      "changeAmount": 100,
      "changePercentage": 250
    }
  }
}
```

**Explanation:**
- Outstanding principal was ₹2,000
- Added ₹5,000 top-up
- New principal: ₹7,000
- Per-day interest increased: ₹40 → ₹140 (250% increase)
- Future interest will accrue at ₹140/day

---

### Example 4: Monthly Loan Accrual

**Loan Details:**
- Calculation Type: monthly
- Per-Month Interest: ₹200/month
- Created: Oct 1, 2025

**Timeline:**

**Oct 1, 2025 (Creation):**
```json
{
  "perPeriodInterest": 200,
  "perPeriodInterestDisplay": "₹200.00 per month",
  "outstandingInterest": 0,
  "lastInterestAccrualDate": "2025-10-01",
  "nextInterestDueDate": "2025-11-01"
}
```

**Nov 1, 2025 (After Scheduled Job):**
```json
{
  "perPeriodInterest": 200,
  "outstandingInterest": 200,
  "lastInterestAccrualDate": "2025-11-01",
  "nextInterestDueDate": "2025-12-01"
}
```

**Dec 1, 2025 (After Scheduled Job):**
```json
{
  "perPeriodInterest": 200,
  "outstandingInterest": 400,
  "lastInterestAccrualDate": "2025-12-01",
  "nextInterestDueDate": "2026-01-01"
}
```

**Explanation:**
- Interest accrues monthly on the 1st of each month
- Each month adds ₹200 to outstanding interest
- Outstanding interest accumulates until paid

---

### Example 5: Calculate Total Interest for Tenure

**Scenario:** Calculate total interest for a 40-day loan at ₹50/day

**Method 1: Using Per-Period Interest**
```
Per-Day Interest: ₹50/day
Tenure: 40 days
Total Interest = ₹50 × 40 = ₹2,000
```

**Method 2: Using API Response**
```bash
GET /v1/loans/loan123
```

**Response:**
```json
{
  "summary": {
    "expected": {
      "principal": 2500,
      "totalInterest": 2000,
      "perPeriodInterest": {
        "perPeriodAmount": 50,
        "displayText": "₹50.00 per day"
      }
    }
  }
}
```

**For Monthly Loans:**
```
Per-Month Interest: ₹200/month
Tenure: 6 months
Total Interest = ₹200 × 6 = ₹1,200
```

**For 15-Day Wise Loans:**
```
Per-15-Day Interest: ₹150/15 days
Tenure: 60 days
Number of Periods = 60 / 15 = 4 periods
Total Interest = ₹150 × 4 = ₹600
```

---

## Best Practices

### 1. Display Per-Period Interest Prominently

**Recommended UI:**
```
Loan Details
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Principal:        ₹2,500
Interest Rate:    2% (Simple, Daywise)
Per-Day Interest: ₹50.00 per day  ← Prominent display
Tenure:           40 days
Total Interest:   ₹2,000
```

### 2. Show Interest Change Impact

**When Recording Payment:**
```
Payment Impact
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Payment Amount:     ₹500 (Principal)

Current Interest:   ₹50.00 per day
New Interest:       ₹40.00 per day
Change:             -₹10.00 per day (-20%)

Your daily interest will decrease by ₹10!
```

### 3. Display Accrued Interest Clearly

**Outstanding Balance Card:**
```
Outstanding Balance
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Principal:          ₹2,000
Accrued Interest:   ₹630
  (Outstanding: ₹350 + 7 days × ₹40)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Outstanding:  ₹2,630

Current Rate:       ₹40.00 per day
Next Due Date:      Oct 9, 2025
```

### 4. Use Interest History for Transparency

**Interest History Timeline:**
```
Interest Rate History
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Oct 1, 2025  │ Loan Created
             │ ₹50.00 per day
             │
Oct 8, 2025  │ Principal Payment (-₹500)
             │ ₹40.00 per day
             │ ↓ 20% decrease
             │
Oct 15, 2025 │ Top-Up (+₹5,000)
             │ ₹140.00 per day
             │ ↑ 250% increase
```

### 5. Handle Edge Cases

**Zero Outstanding:**
```json
{
  "pending": {
    "principal": 0,
    "accruedInterest": 0,
    "perPeriodInterest": {
      "perPeriodAmount": 0,
      "displayText": "₹0.00 per day"
    }
  }
}
```

**Partial Period:**
```
Last Accrual: Oct 1
Current Date: Oct 1 (same day)
Periods Elapsed: 0
Newly Accrued: ₹0
```

### 6. Refresh Data Appropriately

**Real-Time Calculations:**
- Accrued interest (changes daily)
- Periods elapsed
- Next due date status

**Cached Values:**
- Per-period interest (only changes on principal change)
- Outstanding interest (only changes on accrual or payment)
- Interest history (only changes on events)

### 7. Error Handling

**Network Errors:**
```typescript
try {
  const response = await fetch('/v1/loans/loan123');
  const data = await response.json();
  
  if (!data.success) {
    // Handle API error
    showError(data.error.message);
  }
} catch (error) {
  // Handle network error
  showError('Failed to load loan details');
}
```

**Validation Before Submission:**
```typescript
if (principal <= 0) {
  showError('Principal must be positive');
  return;
}

if (interestRate <= 0) {
  showError('Interest rate must be positive');
  return;
}
```

---

## Migration Notes

### Existing Loans

Existing loans created before this feature was deployed need to be migrated to include per-period interest fields.

**Migration Script:** `scripts/migratePerPeriodInterest.js`

**What It Does:**
1. Fetches all existing loans
2. Calculates per-period interest for each loan
3. Initializes `outstandingInterest` based on current state
4. Sets `lastInterestAccrualDate` to loan date or last payment date
5. Calculates `nextInterestDueDate`
6. Creates initial interest history entry
7. Updates loan document with new fields

**Running Migration:**
```bash
node scripts/migratePerPeriodInterest.js --dry-run
node scripts/migratePerPeriodInterest.js --execute
```

**Post-Migration:**
- All loans will have per-period interest fields
- Interest history will be populated
- Scheduled job will begin processing accruals
- API responses will include new fields

---

## Changelog

### Version 1.0.0 (October 2025)

**New Features:**
- Per-period interest calculation and display
- Automatic interest accrual on due dates
- Dynamic recalculation on principal changes
- Interest history tracking
- Enhanced API responses with per-period interest

**New Endpoints:**
- `GET /v1/loans/:loanId/interest-history`

**Enhanced Endpoints:**
- `POST /v1/loans` - Now calculates and stores per-period interest
- `GET /v1/loans/:id` - Now includes per-period interest and summary
- `GET /v1/loans` - Now includes per-period interest for each loan
- `POST /v1/loans/:loanId/transactions` - Now returns interest change details
- `POST /v1/loans/:loanId/top-up` - Now returns interest change details

**New Fields:**
- `perPeriodInterest` - Calculated per-period interest amount
- `perPeriodInterestDisplay` - Formatted display text
- `outstandingInterest` - Total accrued interest not paid
- `lastInterestAccrualDate` - Last accrual date
- `lastInterestPaymentDate` - Last interest payment date
- `nextInterestDueDate` - Next interest due date
- `interestHistory` - Historical interest changes

**Scheduled Jobs:**
- `processInterestAccruals` - Daily job to add interest on due dates

---

## Support

For questions or issues related to the Per-Period Interest Display API:

1. Check this documentation for examples and best practices
2. Review error codes and resolutions
3. Check scheduled job logs for accrual issues
4. Verify migration was completed successfully
5. Contact development team for additional support

---

**Document Version:** 1.0.0  
**Last Updated:** October 2025  
**API Version:** v1
