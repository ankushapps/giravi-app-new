# Loan Interest & Payment Management API Documentation

This document provides comprehensive documentation for the Transaction and Payment Management API endpoints.

## Table of Contents

- [Authentication](#authentication)
- [Transaction Endpoints](#transaction-endpoints)
- [Payment Endpoints](#payment-endpoints)
- [Error Codes](#error-codes)
- [Common Response Format](#common-response-format)

---

## Authentication

All endpoints require authentication via Firebase Auth. Include the Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase-id-token>
```

The authenticated user's `tenantId` is automatically extracted and used for data isolation.

### Token Expiration

Firebase ID tokens expire after 1 hour. Implement token refresh logic in your client application to maintain uninterrupted access.

### Rate Limiting

Currently, there are no explicit rate limits enforced. However, best practices recommend:
- Maximum 100 requests per minute per tenant
- Maximum 10 concurrent requests per tenant
- Implement exponential backoff for retries

Future versions may enforce these limits with 429 (Too Many Requests) responses.

---

## Transaction Endpoints

### 1. Record Payment Transaction

Record a payment transaction with intelligent allocation to installments.

**Endpoint:** `POST /v1/loans/:loanId/transactions`

**Requirements:** 3.1, 3.7, 12.1

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Request Body:**
```json
{
  "transactionType": "interest payment" | "principal payment" | "top-up" | "loan creation" | "closure",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": 5000,
  "paidBy": "cash" | "UPI" | "card" | "bank transfer",
  "note": "Optional payment note"
}
```

**Request Body Fields:**
- `transactionType` (string, required): Type of transaction
- `date` (ISO 8601 date string, required): Transaction date
- `amount` (number, required): Transaction amount (must be positive)
- `paidBy` (string, required): Payment method
- `note` (string, optional): Additional notes about the transaction

**Success Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "customerId": "cust456",
      "loanAmount": 100000,
      "interestRate": 2,
      "status": "active",
      "totalPaid": 5000,
      "principalPaid": 4500,
      "interestPaid": 500,
      "transactions": [
        {
          "id": "txn789",
          "transactionType": "interest payment",
          "date": "2025-10-03T00:00:00.000Z",
          "amount": 5000,
          "paidBy": "UPI",
          "note": "October payment",
          "allocation": {
            "installmentsPaid": [1],
            "principalAllocated": 4500,
            "interestAllocated": 500,
            "excessAmount": 0
          },
          "createdAt": "2025-10-03T10:30:00.000Z",
          "createdBy": "user123"
        }
      ]
    },
    "allocation": {
      "transactionId": "txn789",
      "totalAmount": 5000,
      "allocations": [
        {
          "installmentIndex": 0,
          "principalPaid": 4500,
          "interestPaid": 500,
          "totalPaid": 5000,
          "isFullyPaid": true
        }
      ],
      "remainingAmount": 0
    },
    "schedule": {
      "id": "schedule123",
      "loanId": "loan123",
      "version": 1,
      "schedule": [
        {
          "installmentNumber": 1,
          "dueDate": "2025-11-03T00:00:00.000Z",
          "principalAmount": 4500,
          "interestAmount": 500,
          "totalAmount": 5000,
          "isPaid": true,
          "paidAmount": 5000,
          "principalPaid": 4500,
          "interestPaid": 500,
          "paidDate": "2025-10-03T00:00:00.000Z",
          "transactionIds": ["txn789"],
          "isOverdue": false,
          "daysOverdue": 0
        }
      ]
    }
  }
}
```

**Error Responses:**

- **400 Bad Request** - Validation error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Transaction validation failed: amount must be a positive number"
  }
}
```

- **401 Unauthorized** - Authentication error
```json
{
  "success": false,
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "User not authenticated"
  }
}
```

- **404 Not Found** - Loan not found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Loan with id loan123 not found"
  }
}
```

- **422 Unprocessable Entity** - Business logic error
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot record transaction on closed loan"
  }
}
```

**Usage Notes:**
- Payments are automatically allocated to overdue interest first, then current interest, then principal
- Partial payments are supported and tracked in the payment schedule
- Overpayments are applied to the next installment
- The response includes the updated loan, payment allocation details, and updated payment schedule
- Transaction dates can be backdated for recording historical payments
- The `allocation` object shows exactly how the payment was distributed across installments
- Multiple transactions can contribute to a single installment (tracked via `transactionIds` array)
- All monetary amounts should be in the loan's currency (typically INR)

**Validation Rules:**
- `amount` must be greater than 0
- `date` cannot be in the future
- `transactionType` must be one of the allowed values
- `paidBy` must be one of the allowed payment methods
- Loan must be in 'active' status (not closed or defaulted)

**Edge Cases:**
- **Zero outstanding balance**: If loan is fully paid, returns error indicating no payment needed
- **Overpayment**: Excess amount is applied to next unpaid installment(s)
- **Multiple partial payments**: System accumulates partial payments until installment is fully paid
- **Backdated payments**: Allowed for historical record keeping, but doesn't affect overdue calculations retroactively

---

### 2. Get All Transactions

Retrieve all transactions for a specific loan.

**Endpoint:** `GET /v1/loans/:loanId/transactions`

**Requirements:** 3.8, 12.3

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "transactions": [
      {
        "id": "txn789",
        "transactionType": "loan creation",
        "date": "2025-09-01T00:00:00.000Z",
        "amount": 100000,
        "paidBy": "bank transfer",
        "note": "Initial loan disbursement",
        "createdAt": "2025-09-01T10:00:00.000Z",
        "createdBy": "user123"
      },
      {
        "id": "txn790",
        "transactionType": "interest payment",
        "date": "2025-10-03T00:00:00.000Z",
        "amount": 5000,
        "paidBy": "UPI",
        "allocation": {
          "installmentsPaid": [1],
          "principalAllocated": 4500,
          "interestAllocated": 500,
          "excessAmount": 0
        },
        "createdAt": "2025-10-03T10:30:00.000Z",
        "createdBy": "user123"
      }
    ]
  }
}
```

**Error Responses:**

- **400 Bad Request** - Invalid loan ID
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Loan not found

**Usage Notes:**
- Returns all transactions in chronological order (oldest first)
- Includes allocation details for payment transactions
- Transaction list includes all types: loan creation, payments, top-ups, and closures
- Each transaction includes metadata (createdAt, createdBy) for audit trail
- Future enhancement: pagination support for loans with many transactions

**Query Parameters (Future):**
- `limit` (number, optional): Number of transactions to return (default: all)
- `offset` (number, optional): Number of transactions to skip
- `type` (string, optional): Filter by transaction type
- `startDate` (ISO 8601, optional): Filter transactions from this date
- `endDate` (ISO 8601, optional): Filter transactions until this date

**Use Cases:**
- Display transaction history on loan details page
- Generate payment receipts
- Audit trail and reconciliation
- Export transaction data for accounting

---

### 3. Get Transaction by ID

Retrieve a specific transaction by its ID.

**Endpoint:** `GET /v1/loans/:loanId/transactions/:transactionId`

**Requirements:** 3.8, 12.3

**Path Parameters:**
- `loanId` (string, required): The ID of the loan
- `transactionId` (string, required): The ID of the transaction

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "txn790",
    "transactionType": "interest payment",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 5000,
    "paidBy": "UPI",
    "note": "October payment",
    "allocation": {
      "installmentsPaid": [1],
      "principalAllocated": 4500,
      "interestAllocated": 500,
      "excessAmount": 0
    },
    "createdAt": "2025-10-03T10:30:00.000Z",
    "createdBy": "user123"
  }
}
```

**Error Responses:**

- **400 Bad Request** - Invalid parameters
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Loan or transaction not found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Transaction with id txn999 not found"
  }
}
```

**Usage Notes:**
- Useful for retrieving detailed information about a specific transaction
- Includes full allocation details if applicable
- Transaction ID must belong to the specified loan
- Returns 404 if transaction exists but belongs to a different loan (security measure)

**Use Cases:**
- Display transaction details in a modal or detail view
- Generate individual payment receipts
- Verify specific transaction details
- Debug payment allocation issues

**Security Notes:**
- Transaction access is restricted by tenant ID
- Users can only access transactions for loans in their tenant
- Transaction IDs are unique across the system but validated against loan ownership

---

## Payment Endpoints

### 1. Get Payment Schedule

Retrieve the complete payment schedule for a loan.

**Endpoint:** `GET /v1/loans/:loanId/payment-schedule`

**Requirements:** 10.4, 10.5, 12.4

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "schedule123",
    "loanId": "loan123",
    "tenantId": "tenant456",
    "version": 1,
    "totalPrincipal": 100000,
    "totalInterest": 12000,
    "totalAmount": 112000,
    "schedule": [
      {
        "installmentNumber": 1,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": true,
        "isPartiallyPaid": false,
        "paidAmount": 18666.67,
        "principalPaid": 16666.67,
        "interestPaid": 2000,
        "paidDate": "2025-09-30T00:00:00.000Z",
        "transactionIds": ["txn789"],
        "isOverdue": false,
        "daysOverdue": 0
      },
      {
        "installmentNumber": 2,
        "dueDate": "2025-11-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": false,
        "isPartiallyPaid": true,
        "paidAmount": 5000,
        "principalPaid": 3000,
        "interestPaid": 2000,
        "transactionIds": ["txn790"],
        "isOverdue": false,
        "daysOverdue": 0
      },
      {
        "installmentNumber": 3,
        "dueDate": "2025-12-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": false,
        "isPartiallyPaid": false,
        "paidAmount": 0,
        "principalPaid": 0,
        "interestPaid": 0,
        "transactionIds": [],
        "isOverdue": true,
        "daysOverdue": 2
      }
    ],
    "isActive": true,
    "createdAt": "2025-09-01T10:00:00.000Z",
    "updatedAt": "2025-10-03T10:30:00.000Z"
  }
}
```

**Error Responses:**

- **400 Bad Request** - Invalid loan ID
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Payment schedule not found
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Payment schedule not found for loan loan123"
  }
}
```

**Usage Notes:**
- Shows complete payment schedule with all installments
- Indicates paid, partially paid, and unpaid installments
- Highlights overdue installments with days overdue
- Version number increments when schedule is regenerated (e.g., after top-up)
- Only returns the active schedule (isActive: true)
- Historical schedules (from top-ups) are not returned by this endpoint
- Schedule is automatically generated when loan is created
- Each installment tracks multiple transactions via transactionIds array

**Use Cases:**
- Display payment schedule table on loan details page
- Calculate remaining payments and amounts
- Identify which installments are paid, partial, or overdue
- Show payment progress to customers
- Generate payment calendars and reminders

**Performance Notes:**
- Payment schedule is cached and only recalculated on payments or top-ups
- For loans with many installments, consider pagination in future versions
- Schedule data is indexed by loanId + isActive for fast retrieval

---

### 2. Get Next Payment Due

Get the next unpaid installment for a loan.

**Endpoint:** `GET /v1/loans/:loanId/next-payment`

**Requirements:** 2.8

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "installmentNumber": 2,
    "dueDate": "2025-11-01T00:00:00.000Z",
    "principalAmount": 16666.67,
    "interestAmount": 2000,
    "totalAmount": 18666.67,
    "isOverdue": false,
    "daysOverdue": 0
  }
}
```

**Success Response - No Unpaid Installments (200 OK):**
```json
{
  "success": true,
  "data": null
}
```

**Error Responses:**

- **400 Bad Request** - Invalid loan ID
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Payment schedule not found

**Usage Notes:**
- Returns `null` if all installments are paid
- Useful for displaying next payment information on dashboards
- Includes overdue status if applicable
- Returns the first unpaid or partially paid installment
- If an installment is partially paid, it's still considered "next" until fully paid
- Overdue installments are returned as "next" if they're unpaid

**Use Cases:**
- Display "Next Payment Due" widget on dashboard
- Send payment reminders to customers
- Calculate days until next payment
- Show upcoming payment amount in loan summary

**Edge Cases:**
- **All paid**: Returns `null` when loan is fully paid
- **Overdue exists**: Returns oldest overdue installment as "next"
- **Partial payment**: Returns partially paid installment with remaining amount

---

### 3. Get Overdue Payments

Retrieve all overdue installments for a loan.

**Endpoint:** `GET /v1/loans/:loanId/overdue-payments`

**Requirements:** 6.1, 6.2, 6.3, 6.7

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 2,
    "overdueInstallments": [
      {
        "installmentNumber": 3,
        "dueDate": "2025-09-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 0,
        "remainingAmount": 18666.67,
        "daysOverdue": 32
      },
      {
        "installmentNumber": 4,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 5000,
        "remainingAmount": 13666.67,
        "daysOverdue": 2
      }
    ]
  }
}
```

**Success Response - No Overdue Payments (200 OK):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 0,
    "overdueInstallments": []
  }
}
```

**Error Responses:**

- **400 Bad Request** - Invalid loan ID
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Payment schedule not found

**Usage Notes:**
- Returns installments where due date has passed and payment is not complete
- Sorted by due date (oldest first)
- Includes partial payments and remaining amounts
- Days overdue calculated from current date
- Partially paid installments are included if not fully paid
- Empty array returned if no overdue payments exist

**Use Cases:**
- Display overdue payment warnings on loan details page
- Show overdue badge on loan cards in list view
- Calculate total overdue amount across all loans
- Generate overdue payment reports
- Send overdue payment notifications to customers
- Prioritize collection efforts based on days overdue

**Calculation Logic:**
- `daysOverdue = currentDate - dueDate` (only if dueDate < currentDate)
- `remainingAmount = totalAmount - paidAmount`
- Installments with `isPaid: true` are never included
- Installments with `dueDate >= currentDate` are never included

**Business Rules:**
- Overdue status is calculated in real-time based on current date
- Partial payments reduce the overdue amount but don't remove overdue status
- Multiple overdue installments accumulate (customer may be behind on several payments)

---

### 4. Get Loan Closure Details

Calculate the amount required to close a loan.

**Endpoint:** `GET /v1/loans/:loanId/closure-details`

**Requirements:** 7.1, 7.2, 7.3

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Query Parameters:**
- `closureDate` (ISO 8601 date string, optional): Date for closure calculation (defaults to current date)

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 85234.50,
    "breakdown": {
      "principalOutstanding": 75000,
      "interestOutstanding": 8000,
      "accruedInterest": 2234.50
    }
  }
}
```

**Error Responses:**

- **400 Bad Request** - Invalid loan ID
- **401 Unauthorized** - Authentication error
- **404 Not Found** - Loan or payment schedule not found

**Usage Notes:**
- Calculates total amount needed to close the loan
- Includes outstanding principal, outstanding interest, and accrued interest to date
- Accrued interest calculated based on loan's interest calculation type
- Use this before calling the close loan endpoint
- Closure amount may change daily due to accruing interest
- Always call this endpoint immediately before closing to get accurate amount

**Use Cases:**
- Display closure amount to customer before they pay
- Calculate early closure savings (if applicable)
- Generate closure quotations
- Verify customer has sufficient funds before closure

**Calculation Breakdown:**
- **Principal Outstanding**: Sum of unpaid principal from all installments
- **Interest Outstanding**: Sum of unpaid interest from all installments
- **Accrued Interest**: Interest accrued from last payment date to closure date
  - For daywise: Daily interest × days elapsed
  - For monthly: Pro-rated monthly interest
  - For 15-day wise: Pro-rated period interest

**Important Notes:**
- Closure amount is calculated as of the specified `closureDate` (or current date)
- If customer pays on a different date, amount may differ
- Accrued interest continues to accumulate until payment is received
- For compound interest loans, accrued interest includes compounding effect
- No penalties or fees are currently included (future enhancement)

---

### 5. Close Loan

Close a loan by recording the final payment.

**Endpoint:** `POST /v1/loans/:loanId/close`

**Requirements:** 7.4, 7.5, 7.6, 7.7

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Request Body:**
```json
{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer",
    "note": "Full loan closure"
  }
}
```

**Request Body Fields:**
- `closureAmount` (number, required): Total closure amount (must match calculated amount)
- `transactionInput` (object, required): Transaction details for the closure payment

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "customerId": "cust456",
    "loanAmount": 100000,
    "interestRate": 2,
    "status": "closed",
    "closureDate": "2025-10-03T00:00:00.000Z",
    "totalPaid": 100000,
    "principalPaid": 100000,
    "interestPaid": 12234.50,
    "transactions": [
      {
        "id": "txn999",
        "transactionType": "closure",
        "date": "2025-10-03T00:00:00.000Z",
        "amount": 85234.50,
        "paidBy": "bank transfer",
        "note": "Full loan closure",
        "createdAt": "2025-10-03T14:00:00.000Z",
        "createdBy": "user123"
      }
    ]
  }
}
```

**Error Responses:**

- **400 Bad Request** - Validation error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Closure amount is required and must be a positive number"
  }
}
```

- **401 Unauthorized** - Authentication error
- **404 Not Found** - Loan not found
- **422 Unprocessable Entity** - Business logic error
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Loan is already closed"
  }
}
```

```json
{
  "success": false,
  "error": {
    "code": "INVALID_TRANSACTION",
    "message": "Closure amount does not match calculated closure amount"
  }
}
```

**Usage Notes:**
- Verifies closure amount matches calculated amount
- Marks all installments as paid
- Updates loan status to 'closed'
- Records closure date
- Prevents further transactions (except refunds)
- Get closure details first using the closure-details endpoint
- Closure is irreversible - loan cannot be reopened once closed
- All payment schedule installments are marked as fully paid

**Use Cases:**
- Close loan when customer pays full outstanding amount
- Early loan closure (before all installments are due)
- Final settlement of loan account
- Release collateral after full payment

**Validation Rules:**
- Closure amount must match calculated closure amount (within ₹1 tolerance for rounding)
- Loan must be in 'active' status (cannot close already closed loan)
- Transaction date cannot be in the future
- Payment method must be valid
- User must have permission to close loans in their tenant

**Post-Closure Effects:**
- Loan status changes to 'closed'
- Closure date is recorded
- All installments marked as paid
- Payment schedule remains accessible for historical reference
- No further payments can be recorded (except refunds in future versions)
- Loan appears in "Closed Loans" filter/section

**Error Scenarios:**
- **Amount mismatch**: If provided amount doesn't match calculated closure amount
- **Already closed**: If loan is already in closed status
- **Invalid loan**: If loan doesn't exist or user doesn't have access
- **Validation failure**: If transaction input is invalid

**Best Practices:**
1. Call `GET /closure-details` first to get exact amount
2. Display breakdown to customer before proceeding
3. Confirm with customer before closing
4. Use the exact amount from closure-details response
5. Record closure transaction on the same day as calculation for accuracy

---

### 6. Process Top-Up

Add additional funds to an existing loan.

**Endpoint:** `POST /v1/loans/:loanId/top-up`

**Requirements:** 9.1, 9.2, 9.3

**Path Parameters:**
- `loanId` (string, required): The ID of the loan

**Request Body:**
```json
{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer",
    "note": "Additional loan amount"
  }
}
```

**Request Body Fields:**
- `topUpAmount` (number, required): Amount to add to the loan (must be positive)
- `transactionInput` (object, required): Transaction details for the top-up

**Success Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "customerId": "cust456",
      "loanAmount": 150000,
      "interestRate": 2,
      "status": "active",
      "totalPaid": 25000,
      "principalPaid": 23000,
      "interestPaid": 2000,
      "transactions": [
        {
          "id": "txn888",
          "transactionType": "top-up",
          "date": "2025-10-03T00:00:00.000Z",
          "amount": 50000,
          "paidBy": "bank transfer",
          "note": "Additional loan amount",
          "createdAt": "2025-10-03T12:00:00.000Z",
          "createdBy": "user123"
        }
      ]
    },
    "newSchedule": {
      "id": "schedule124",
      "loanId": "loan123",
      "version": 2,
      "totalPrincipal": 127000,
      "totalInterest": 15240,
      "totalAmount": 142240,
      "schedule": [
        {
          "installmentNumber": 1,
          "dueDate": "2025-11-03T00:00:00.000Z",
          "principalAmount": 25400,
          "interestAmount": 3048,
          "totalAmount": 28448,
          "isPaid": false,
          "paidAmount": 0
        }
      ],
      "isActive": true,
      "createdAt": "2025-10-03T12:00:00.000Z"
    }
  }
}
```

**Error Responses:**

- **400 Bad Request** - Validation error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Top-up amount is required and must be a positive number"
  }
}
```

- **401 Unauthorized** - Authentication error
- **404 Not Found** - Loan not found
- **422 Unprocessable Entity** - Business logic error
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot top-up a closed loan"
  }
}
```

**Usage Notes:**
- Adds top-up amount to current outstanding principal
- Updates total loan amount
- Regenerates payment schedule with new principal
- Increments schedule version number
- Maintains original interest rate and calculation type
- Previous transactions are preserved
- New schedule adjusts remaining installments
- Old payment schedule is marked inactive (isActive: false)
- New schedule becomes active with incremented version

**Use Cases:**
- Customer needs additional funds on existing loan
- Increase loan amount without creating new loan account
- Maintain single loan account with updated terms
- Provide additional liquidity to existing customers

**Calculation Logic:**
1. Calculate current outstanding principal (original principal - principal paid)
2. Add top-up amount to outstanding principal
3. Calculate new total principal = outstanding principal + top-up amount
4. Regenerate payment schedule for remaining tenure with new principal
5. Maintain original interest rate and calculation type
6. Distribute new principal + remaining interest across remaining installments

**Important Notes:**
- Top-up increases the loan amount and monthly/periodic payment
- Original interest rate is maintained (not renegotiated)
- Remaining tenure stays the same (installments are adjusted, not extended)
- Previous payment history is preserved
- Payment schedule version increments (v1 → v2, etc.)
- Old schedule remains in database but marked inactive
- Total interest increases due to higher principal

**Validation Rules:**
- Top-up amount must be positive
- Loan must be in 'active' status (cannot top-up closed loans)
- Transaction date cannot be in the future
- Payment method must be valid
- User must have permission to process top-ups

**Example Scenario:**
- Original loan: ₹100,000 for 6 months
- After 2 months: ₹33,333 principal paid, ₹66,667 outstanding
- Top-up: ₹50,000
- New principal: ₹66,667 + ₹50,000 = ₹116,667
- New schedule: ₹116,667 distributed over remaining 4 months
- New installment: ~₹29,167 principal + interest per month

**Best Practices:**
1. Verify customer eligibility for top-up before processing
2. Explain impact on monthly payment amount to customer
3. Show comparison of old vs new payment schedule
4. Record top-up transaction with clear notes
5. Update customer communication with new payment schedule

---

## Payment Endpoint Examples

### Example 1: Get Payment Schedule for Active Loan

**Scenario:** Retrieve the complete payment schedule to display on loan details page.

**Request:**
```bash
GET /v1/loans/loan123/payment-schedule
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "schedule123",
    "loanId": "loan123",
    "version": 1,
    "totalPrincipal": 100000,
    "totalInterest": 12000,
    "totalAmount": 112000,
    "schedule": [
      {
        "installmentNumber": 1,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": true,
        "paidAmount": 18666.67,
        "paidDate": "2025-09-30T00:00:00.000Z"
      },
      {
        "installmentNumber": 2,
        "dueDate": "2025-11-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": false,
        "isPartiallyPaid": true,
        "paidAmount": 5000
      }
    ]
  }
}
```

**Result:** Shows complete schedule with paid and partially paid installments.

---

### Example 2: Check Next Payment Due

**Scenario:** Display next payment information on dashboard.

**Request:**
```bash
GET /v1/loans/loan123/next-payment
Authorization: Bearer <token>
```

**Response (Unpaid Installment):**
```json
{
  "success": true,
  "data": {
    "installmentNumber": 2,
    "dueDate": "2025-11-01T00:00:00.000Z",
    "principalAmount": 16666.67,
    "interestAmount": 2000,
    "totalAmount": 18666.67,
    "isOverdue": false,
    "daysOverdue": 0
  }
}
```

**Response (All Paid):**
```json
{
  "success": true,
  "data": null
}
```

**Result:** Returns next unpaid installment or null if all paid.

---

### Example 3: Get Overdue Payments

**Scenario:** Check if customer has any overdue payments.

**Request:**
```bash
GET /v1/loans/loan123/overdue-payments
Authorization: Bearer <token>
```

**Response (With Overdue):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 2,
    "overdueInstallments": [
      {
        "installmentNumber": 3,
        "dueDate": "2025-09-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 0,
        "remainingAmount": 18666.67,
        "daysOverdue": 32
      },
      {
        "installmentNumber": 4,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 5000,
        "remainingAmount": 13666.67,
        "daysOverdue": 2
      }
    ]
  }
}
```

**Response (No Overdue):**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 0,
    "overdueInstallments": []
  }
}
```

**Result:** Shows all overdue installments with days overdue and remaining amounts.

---

### Example 4: Calculate Loan Closure Amount

**Scenario:** Customer wants to close loan early, calculate the exact amount needed.

**Request:**
```bash
GET /v1/loans/loan123/closure-details?closureDate=2025-10-03T00:00:00.000Z
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 85234.50,
    "breakdown": {
      "principalOutstanding": 75000,
      "interestOutstanding": 8000,
      "accruedInterest": 2234.50
    }
  }
}
```

**Result:** Shows exact closure amount with breakdown of principal, interest, and accrued interest.

---

### Example 5: Close Loan with Full Payment

**Scenario:** Customer pays the closure amount to close the loan.

**Request:**
```bash
POST /v1/loans/loan123/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer",
    "note": "Full loan closure - early settlement"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "status": "closed",
    "closureDate": "2025-10-03T00:00:00.000Z",
    "totalPaid": 100000,
    "principalPaid": 100000,
    "interestPaid": 12234.50,
    "transactions": [
      {
        "id": "txn999",
        "transactionType": "closure",
        "date": "2025-10-03T00:00:00.000Z",
        "amount": 85234.50,
        "paidBy": "bank transfer",
        "note": "Full loan closure - early settlement"
      }
    ]
  }
}
```

**Result:** Loan is closed, all installments marked as paid, closure date recorded.

---

### Example 6: Process Top-Up

**Scenario:** Customer needs additional ₹50,000 on existing loan.

**Request:**
```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer",
    "note": "Additional loan amount for business expansion"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "loanAmount": 150000,
      "status": "active",
      "totalPaid": 25000,
      "principalPaid": 23000,
      "interestPaid": 2000
    },
    "newSchedule": {
      "id": "schedule124",
      "loanId": "loan123",
      "version": 2,
      "totalPrincipal": 127000,
      "totalInterest": 15240,
      "totalAmount": 142240,
      "schedule": [
        {
          "installmentNumber": 1,
          "dueDate": "2025-11-03T00:00:00.000Z",
          "principalAmount": 25400,
          "interestAmount": 3048,
          "totalAmount": 28448,
          "isPaid": false
        }
      ],
      "isActive": true
    }
  }
}
```

**Result:** Loan amount increased, new payment schedule generated with higher installment amounts.

---

### Example 7: Attempt to Close Already Closed Loan (Error)

**Scenario:** Trying to close a loan that's already closed.

**Request:**
```bash
POST /v1/loans/loan999/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Loan is already closed"
  }
}
```

**Result:** Operation rejected because loan is already in closed status.

---

### Example 8: Top-Up with Amount Mismatch (Error)

**Scenario:** Transaction amount doesn't match top-up amount.

**Request:**
```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 45000,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Transaction amount must match top-up amount"
  }
}
```

**Result:** Validation error because transaction amount (45000) doesn't match top-up amount (50000).

---

### Example 9: Get Closure Details for Future Date

**Scenario:** Calculate closure amount for a future date to plan ahead.

**Request:**
```bash
GET /v1/loans/loan123/closure-details?closureDate=2025-12-01T00:00:00.000Z
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 92456.78,
    "breakdown": {
      "principalOutstanding": 75000,
      "interestOutstanding": 12000,
      "accruedInterest": 5456.78
    }
  }
}
```

**Result:** Shows projected closure amount for future date, including additional accrued interest.

---

### Example 10: Check Overdue on Fully Paid Loan

**Scenario:** Check overdue payments on a loan that's fully paid.

**Request:**
```bash
GET /v1/loans/loan456/overdue-payments
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan456",
    "overdueCount": 0,
    "overdueInstallments": []
  }
}
```

**Result:** No overdue payments because all installments are paid.

---

## Error Codes

### Standard Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed (invalid parameters, missing fields, etc.) |
| `AUTHENTICATION_ERROR` | 401 | User not authenticated or invalid token |
| `FORBIDDEN` | 403 | User doesn't have permission to access this resource |
| `NOT_FOUND` | 404 | Requested resource (loan, transaction, schedule) not found |
| `LOAN_CLOSED` | 422 | Operation not allowed on closed loan |
| `INVALID_TRANSACTION` | 422 | Transaction validation failed (business logic) |
| `SCHEDULE_NOT_FOUND` | 422 | Payment schedule not found for loan |
| `INSUFFICIENT_PAYMENT` | 422 | Payment amount is insufficient |
| `AMOUNT_MISMATCH` | 422 | Provided amount doesn't match calculated amount |
| `INTERNAL_ERROR` | 500 | Server error occurred |

### Payment Endpoint Specific Error Codes

| Code | HTTP Status | Endpoint | Description |
|------|-------------|----------|-------------|
| `SCHEDULE_NOT_FOUND` | 404 | GET /payment-schedule | No active payment schedule found for loan |
| `SCHEDULE_NOT_FOUND` | 404 | GET /next-payment | No payment schedule exists for loan |
| `SCHEDULE_NOT_FOUND` | 404 | GET /overdue-payments | No payment schedule exists for loan |
| `LOAN_CLOSED` | 422 | POST /close | Loan is already closed |
| `LOAN_CLOSED` | 422 | POST /top-up | Cannot top-up a closed loan |
| `AMOUNT_MISMATCH` | 422 | POST /close | Closure amount doesn't match calculated amount |
| `AMOUNT_MISMATCH` | 422 | POST /top-up | Transaction amount doesn't match top-up amount |
| `VALIDATION_ERROR` | 400 | POST /close | Closure amount is required and must be positive |
| `VALIDATION_ERROR` | 400 | POST /top-up | Top-up amount is required and must be positive |
| `INVALID_TRANSACTION` | 422 | POST /close | Transaction validation failed |
| `INVALID_TRANSACTION` | 422 | POST /top-up | Transaction validation failed |

### Error Response Examples

#### Validation Error (400)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Top-up amount is required and must be a positive number"
  }
}
```

#### Authentication Error (401)
```json
{
  "success": false,
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "User not authenticated. Please provide a valid Firebase ID token."
  }
}
```

#### Forbidden Error (403)
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission to access this loan"
  }
}
```

#### Not Found Error (404)
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Loan with id loan123 not found"
  }
}
```

#### Schedule Not Found Error (404)
```json
{
  "success": false,
  "error": {
    "code": "SCHEDULE_NOT_FOUND",
    "message": "Payment schedule not found for loan loan123"
  }
}
```

#### Loan Closed Error (422)
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot process top-up on closed loan loan123"
  }
}
```

#### Amount Mismatch Error (422)
```json
{
  "success": false,
  "error": {
    "code": "AMOUNT_MISMATCH",
    "message": "Closure amount 85000 does not match calculated closure amount 85234.50"
  }
}
```

#### Invalid Transaction Error (422)
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TRANSACTION",
    "message": "Transaction validation failed: transaction date cannot be in the future"
  }
}
```

#### Internal Server Error (500)
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred. Please try again later."
  }
}
```

### Error Response Format

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

---

## Common Response Format

### Success Response

```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Error description"
  }
}
```

---

## Data Types

### Transaction Types

- `loan creation`: Initial loan disbursement
- `interest payment`: Payment toward interest
- `principal payment`: Payment toward principal
- `top-up`: Additional loan amount
- `closure`: Final payment to close loan

### Payment Methods

- `cash`: Cash payment
- `UPI`: UPI payment
- `card`: Card payment
- `bank transfer`: Bank transfer

### Loan Status

- `active`: Loan is active and accepting payments
- `closed`: Loan has been fully paid and closed
- `defaulted`: Loan is in default (future use)

---

## Best Practices

1. **Always authenticate**: Include valid Firebase ID token in Authorization header
2. **Validate before closing**: Call `GET /closure-details` before `POST /close`
3. **Handle partial payments**: Check `isPartiallyPaid` flag in payment schedule
4. **Monitor overdue payments**: Regularly check `GET /overdue-payments` endpoint
5. **Track allocation**: Use allocation details to understand how payments are applied
6. **Version control**: Check schedule version after top-ups to ensure you have latest data
7. **Error handling**: Implement proper error handling for all error codes
8. **Date formats**: Always use ISO 8601 format for dates
9. **Amount precision**: Use appropriate decimal precision for monetary amounts
10. **Tenant isolation**: All data is automatically filtered by tenant ID

---

## Transaction Endpoint Examples

### Example 1: Record a Full Installment Payment

**Scenario:** Customer pays the full amount for the current installment.

**Request:**
```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": 18666.67,
  "paidBy": "UPI",
  "note": "October installment payment"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "allocation": {
      "transactionId": "txn123",
      "totalAmount": 18666.67,
      "allocations": [
        {
          "installmentIndex": 0,
          "principalPaid": 16666.67,
          "interestPaid": 2000,
          "totalPaid": 18666.67,
          "isFullyPaid": true
        }
      ],
      "remainingAmount": 0
    }
  }
}
```

**Result:** Installment 1 is marked as fully paid.

---

### Example 2: Record a Partial Payment

**Scenario:** Customer pays only ₹1000 when the installment requires ₹18666.67 (₹2000 interest + ₹16666.67 principal).

**Request:**
```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": 1000,
  "paidBy": "cash",
  "note": "Partial payment - will pay rest next week"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "allocation": {
      "transactionId": "txn124",
      "totalAmount": 1000,
      "allocations": [
        {
          "installmentIndex": 0,
          "principalPaid": 0,
          "interestPaid": 1000,
          "totalPaid": 1000,
          "isFullyPaid": false
        }
      ],
      "remainingAmount": 0
    },
    "schedule": {
      "schedule": [
        {
          "installmentNumber": 1,
          "isPaid": false,
          "isPartiallyPaid": true,
          "paidAmount": 1000,
          "principalPaid": 0,
          "interestPaid": 1000,
          "principalAmount": 16666.67,
          "interestAmount": 2000
        }
      ]
    }
  }
}
```

**Result:** ₹1000 is applied to interest first. Installment shows ₹1000 interest paid, ₹1000 interest remaining, and full principal outstanding.

---

### Example 3: Record an Overpayment

**Scenario:** Customer pays ₹25000 when only ₹18666.67 is due for current installment.

**Request:**
```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": 25000,
  "paidBy": "bank transfer",
  "note": "Advance payment for multiple installments"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "allocation": {
      "transactionId": "txn125",
      "totalAmount": 25000,
      "allocations": [
        {
          "installmentIndex": 0,
          "principalPaid": 16666.67,
          "interestPaid": 2000,
          "totalPaid": 18666.67,
          "isFullyPaid": true
        },
        {
          "installmentIndex": 1,
          "principalPaid": 4333.33,
          "interestPaid": 2000,
          "totalPaid": 6333.33,
          "isFullyPaid": false
        }
      ],
      "remainingAmount": 0
    }
  }
}
```

**Result:** First installment fully paid (₹18666.67), excess ₹6333.33 applied to second installment (₹2000 interest + ₹4333.33 principal).

---

### Example 4: Handle Payment on Closed Loan (Error)

**Scenario:** Attempting to record payment on a closed loan.

**Request:**
```bash
POST /v1/loans/loan999/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": 5000,
  "paidBy": "UPI"
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot record transaction on closed loan loan999"
  }
}
```

**Result:** Transaction rejected because loan is already closed.

---

### Example 5: Get Transaction History

**Scenario:** Retrieve all transactions for a loan to display payment history.

**Request:**
```bash
GET /v1/loans/loan123/transactions
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "transactions": [
      {
        "id": "txn001",
        "transactionType": "loan creation",
        "date": "2025-09-01T00:00:00.000Z",
        "amount": 100000,
        "paidBy": "bank transfer",
        "note": "Initial loan disbursement",
        "createdAt": "2025-09-01T10:00:00.000Z",
        "createdBy": "user123"
      },
      {
        "id": "txn002",
        "transactionType": "interest payment",
        "date": "2025-10-01T00:00:00.000Z",
        "amount": 18666.67,
        "paidBy": "UPI",
        "note": "First installment",
        "allocation": {
          "installmentsPaid": [1],
          "principalAllocated": 16666.67,
          "interestAllocated": 2000,
          "excessAmount": 0
        },
        "createdAt": "2025-10-01T14:30:00.000Z",
        "createdBy": "user123"
      },
      {
        "id": "txn003",
        "transactionType": "interest payment",
        "date": "2025-10-15T00:00:00.000Z",
        "amount": 1000,
        "paidBy": "cash",
        "note": "Partial payment",
        "allocation": {
          "installmentsPaid": [2],
          "principalAllocated": 0,
          "interestAllocated": 1000,
          "excessAmount": 0
        },
        "createdAt": "2025-10-15T11:20:00.000Z",
        "createdBy": "user123"
      }
    ]
  }
}
```

**Use Case:** Display complete payment history with allocation details for each transaction.

---

### Example 6: Get Specific Transaction Details

**Scenario:** Retrieve details of a specific transaction for receipt generation.

**Request:**
```bash
GET /v1/loans/loan123/transactions/txn002
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "txn002",
    "transactionType": "interest payment",
    "date": "2025-10-01T00:00:00.000Z",
    "amount": 18666.67,
    "paidBy": "UPI",
    "note": "First installment",
    "allocation": {
      "installmentsPaid": [1],
      "principalAllocated": 16666.67,
      "interestAllocated": 2000,
      "excessAmount": 0
    },
    "createdAt": "2025-10-01T14:30:00.000Z",
    "createdBy": "user123"
  }
}
```

**Use Case:** Generate a payment receipt showing exactly how the payment was allocated.

---

### Example 7: Validation Error - Invalid Amount

**Scenario:** Attempting to record a payment with zero or negative amount.

**Request:**
```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2025-10-03T00:00:00.000Z",
  "amount": -500,
  "paidBy": "UPI"
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Transaction validation failed: amount must be a positive number"
  }
}
```

---

### Example 8: Validation Error - Future Date

**Scenario:** Attempting to record a payment with a future date.

**Request:**
```bash
POST /v1/loans/loan123/transactions
Authorization: Bearer <token>
Content-Type: application/json

{
  "transactionType": "interest payment",
  "date": "2026-12-31T00:00:00.000Z",
  "amount": 5000,
  "paidBy": "UPI"
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Transaction date cannot be in the future"
  }
}
```

---

## Transaction Endpoint Error Scenarios

### Common Error Scenarios for Transaction Endpoints

#### 1. Insufficient Permissions

**Scenario:** User tries to access a loan from a different tenant.

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Loan with id loan123 not found"
  }
}
```

**Note:** For security, the system returns 404 instead of 403 to avoid revealing the existence of loans in other tenants.

#### 2. Invalid Transaction Type

**Scenario:** Using an unsupported transaction type.

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Transaction type must be one of: interest payment, principal payment, top-up, loan creation, closure"
  }
}
```

#### 3. Invalid Payment Method

**Scenario:** Using an unsupported payment method.

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Payment method must be one of: cash, UPI, card, bank transfer"
  }
}
```

#### 4. Missing Required Fields

**Scenario:** Request missing required fields.

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Missing required fields: transactionType, date, amount, paidBy"
  }
}
```

#### 5. Payment Schedule Not Found

**Scenario:** Attempting to record payment when payment schedule doesn't exist.

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Payment schedule not found for loan loan123. Please regenerate the schedule."
  }
}
```

**Resolution:** Run the migration script to generate payment schedules for existing loans.

---

## Transaction Endpoint Best Practices

### Recording Payments

1. **Always validate amount**: Ensure amount is positive and reasonable
2. **Use correct transaction type**: 
   - Use "interest payment" for regular installment payments (system allocates automatically)
   - Use "principal payment" only for specific principal-only payments
   - Use "top-up" for additional loan amounts
3. **Include notes**: Add meaningful notes for audit trail and customer reference
4. **Handle errors gracefully**: Implement retry logic for network failures
5. **Verify allocation**: Check the allocation response to confirm payment was applied correctly

### Querying Transactions

1. **Cache transaction list**: Transaction history doesn't change frequently, consider caching
2. **Filter on client side**: For small transaction lists, filter on client rather than waiting for server-side filtering
3. **Use transaction ID**: When displaying specific transaction details, use the transaction ID endpoint
4. **Handle empty lists**: Always handle the case where a loan has no transactions yet

### Error Handling

1. **Retry on 500 errors**: Internal server errors may be transient
2. **Don't retry on 400/422 errors**: These indicate client-side issues that won't resolve with retries
3. **Log all errors**: Maintain client-side logs for debugging
4. **Show user-friendly messages**: Translate error codes to user-friendly messages

### Performance Considerations

1. **Batch operations**: If recording multiple payments, consider doing them sequentially with proper error handling
2. **Avoid concurrent updates**: Don't allow multiple simultaneous payments on the same loan
3. **Use optimistic locking**: Check loan version before recording payment if implementing concurrent access
4. **Monitor response times**: Transaction recording should complete in < 2 seconds

---

## General Examples

### Example 9: Close a Loan

**Step 1: Get closure details**
```bash
GET /v1/loans/loan123/closure-details
Authorization: Bearer <token>
```

**Step 2: Close the loan**
```bash
POST /v1/loans/loan123/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer",
    "note": "Full loan closure"
  }
}
```

### Example 3: Process a Top-Up

```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer",
    "note": "Additional funds needed"
  }
}
```

The system adds ₹50,000 to the outstanding principal and regenerates the payment schedule for the remaining tenure.

---

## Troubleshooting Transaction Endpoints

### Issue: Payment Not Allocated Correctly

**Symptoms:** Payment recorded but allocation doesn't match expectations.

**Possible Causes:**
1. Overdue interest exists and was paid first
2. Partial payments from previous transactions
3. Payment schedule out of sync

**Resolution:**
1. Check payment schedule to see current state of all installments
2. Review all previous transactions to understand cumulative effect
3. Verify overdue installments using the overdue-payments endpoint
4. If schedule is corrupted, contact support to regenerate

### Issue: Cannot Record Payment on Active Loan

**Symptoms:** Receiving "Loan not found" or "Loan closed" error for an active loan.

**Possible Causes:**
1. Loan status changed to 'closed' or 'defaulted'
2. Loan ID is incorrect
3. User doesn't have access to the loan (different tenant)

**Resolution:**
1. Verify loan ID is correct
2. Check loan status using GET /v1/loans/:loanId
3. Verify user is authenticated with correct tenant
4. Check if loan was recently closed

### Issue: Transaction List Empty

**Symptoms:** GET /transactions returns empty array for a loan with payments.

**Possible Causes:**
1. Transactions stored in old format (before migration)
2. Loan created before transaction tracking was implemented
3. Data corruption

**Resolution:**
1. Check loan document directly in Firestore
2. Run migration script if needed
3. Contact support if data appears corrupted

### Issue: Allocation Shows Zero for All Fields

**Symptoms:** Payment recorded but allocation shows 0 for principal and interest.

**Possible Causes:**
1. Payment schedule not found
2. All installments already paid
3. Payment amount is zero (validation should prevent this)

**Resolution:**
1. Verify payment schedule exists using GET /payment-schedule
2. Check if loan is fully paid
3. Regenerate payment schedule if missing

### Issue: Overpayment Not Applied to Next Installment

**Symptoms:** Excess payment not showing in next installment.

**Possible Causes:**
1. Next installment already paid
2. Payment schedule not updated correctly
3. Timing issue (check after a few seconds)

**Resolution:**
1. Refresh payment schedule
2. Check allocation response for remainingAmount
3. Verify next unpaid installment using GET /next-payment

---

## API Versioning

Current API version: **v1**

All endpoints are prefixed with `/v1/`. Future versions will use `/v2/`, `/v3/`, etc.

### Version Support Policy

- Current version (v1) is fully supported
- Previous versions will be supported for 6 months after new version release
- Deprecated endpoints will return warnings in response headers
- Breaking changes will always result in a new version

### Changelog

**v1.0.0** (Current)
- Initial release with transaction and payment management
- Support for payment recording, allocation, and tracking
- Payment schedule generation and management
- Top-up and closure functionality

---

## Support

For questions or issues with the API:

1. **Documentation**: Refer to requirements and design documents in `.kiro/specs/loan-interest-payment-management/`
2. **Troubleshooting**: Check the troubleshooting section above
3. **Bug Reports**: Contact the development team with:
   - Endpoint URL
   - Request payload
   - Response received
   - Expected behavior
   - Loan ID and tenant ID (if applicable)
4. **Feature Requests**: Submit through the appropriate channel with use case details

### Useful Resources

- Requirements Document: `.kiro/specs/loan-interest-payment-management/requirements.md`
- Design Document: `.kiro/specs/loan-interest-payment-management/design.md`
- Migration Guide: `scripts/MIGRATION_README.md`
- Testing Guide: `scripts/TEST_MIGRATION_GUIDE.md`


---

## Payment Endpoint Examples

### Example 1: Get Payment Schedule for Active Loan

**Scenario:** Retrieve the complete payment schedule to display on the loan details page.

**Request:**
```bash
GET /v1/loans/loan123/payment-schedule
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "schedule123",
    "loanId": "loan123",
    "tenantId": "tenant456",
    "version": 1,
    "totalPrincipal": 100000,
    "totalInterest": 12000,
    "totalAmount": 112000,
    "schedule": [
      {
        "installmentNumber": 1,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": true,
        "isPartiallyPaid": false,
        "paidAmount": 18666.67,
        "principalPaid": 16666.67,
        "interestPaid": 2000,
        "paidDate": "2025-09-30T00:00:00.000Z",
        "transactionIds": ["txn789"],
        "isOverdue": false,
        "daysOverdue": 0
      },
      {
        "installmentNumber": 2,
        "dueDate": "2025-11-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": false,
        "isPartiallyPaid": false,
        "paidAmount": 0,
        "principalPaid": 0,
        "interestPaid": 0,
        "transactionIds": [],
        "isOverdue": false,
        "daysOverdue": 0
      }
    ],
    "isActive": true,
    "createdAt": "2025-09-01T10:00:00.000Z",
    "updatedAt": "2025-10-03T10:30:00.000Z"
  }
}
```

**Use Case:** Display payment schedule table showing all installments with their payment status.

---

### Example 2: Get Next Payment Due

**Scenario:** Display the next payment information on the dashboard or loan card.

**Request:**
```bash
GET /v1/loans/loan123/next-payment
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "installmentNumber": 2,
    "dueDate": "2025-11-01T00:00:00.000Z",
    "principalAmount": 16666.67,
    "interestAmount": 2000,
    "totalAmount": 18666.67,
    "isOverdue": false,
    "daysOverdue": 0
  }
}
```

**Use Case:** Show "Next Payment: ₹18,666.67 due on Nov 1, 2025" on loan card.

---

### Example 3: Get Next Payment for Fully Paid Loan

**Scenario:** Check next payment when all installments are paid.

**Request:**
```bash
GET /v1/loans/loan456/next-payment
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": null
}
```

**Use Case:** Display "All payments completed" message when data is null.

---

### Example 4: Get Overdue Payments

**Scenario:** Check for overdue installments to display warnings and follow up with customer.

**Request:**
```bash
GET /v1/loans/loan123/overdue-payments
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 2,
    "overdueInstallments": [
      {
        "installmentNumber": 3,
        "dueDate": "2025-09-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 0,
        "remainingAmount": 18666.67,
        "daysOverdue": 32
      },
      {
        "installmentNumber": 4,
        "dueDate": "2025-10-01T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 5000,
        "remainingAmount": 13666.67,
        "daysOverdue": 2
      }
    ]
  }
}
```

**Use Case:** Display red badge "2 Overdue Payments" on loan card and show detailed list in loan details.

---

### Example 5: Get Overdue Payments - No Overdue

**Scenario:** Check overdue status for a loan with all payments on time.

**Request:**
```bash
GET /v1/loans/loan789/overdue-payments
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan789",
    "overdueCount": 0,
    "overdueInstallments": []
  }
}
```

**Use Case:** Show green checkmark or "All payments on time" status.

---

### Example 6: Get Closure Details

**Scenario:** Customer wants to close the loan early. Calculate the exact amount needed.

**Request:**
```bash
GET /v1/loans/loan123/closure-details
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 85234.50,
    "breakdown": {
      "principalOutstanding": 75000,
      "interestOutstanding": 8000,
      "accruedInterest": 2234.50
    }
  }
}
```

**Use Case:** Display closure breakdown in dialog:
- Principal Outstanding: ₹75,000
- Interest Outstanding: ₹8,000
- Accrued Interest: ₹2,234.50
- **Total Closure Amount: ₹85,234.50**

---

### Example 7: Get Closure Details with Custom Date

**Scenario:** Calculate closure amount for a future date (e.g., customer wants to know amount if they close next week).

**Request:**
```bash
GET /v1/loans/loan123/closure-details?closureDate=2025-10-10T00:00:00.000Z
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 85567.80,
    "breakdown": {
      "principalOutstanding": 75000,
      "interestOutstanding": 8000,
      "accruedInterest": 2567.80
    }
  }
}
```

**Use Case:** Show "If you close on Oct 10, 2025, the amount will be ₹85,567.80"

---

### Example 8: Close Loan Successfully

**Scenario:** Customer pays the closure amount and loan is closed.

**Request:**
```bash
POST /v1/loans/loan123/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer",
    "note": "Full loan closure - early settlement"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "customerId": "cust456",
    "loanAmount": 100000,
    "interestRate": 2,
    "status": "closed",
    "closureDate": "2025-10-03T00:00:00.000Z",
    "totalPaid": 112234.50,
    "principalPaid": 100000,
    "interestPaid": 12234.50,
    "transactions": [
      {
        "id": "txn999",
        "transactionType": "closure",
        "date": "2025-10-03T00:00:00.000Z",
        "amount": 85234.50,
        "paidBy": "bank transfer",
        "note": "Full loan closure - early settlement",
        "createdAt": "2025-10-03T14:00:00.000Z",
        "createdBy": "user123"
      }
    ]
  }
}
```

**Result:** Loan status changed to "closed", all installments marked as paid, collateral can be released.

---

### Example 9: Close Loan - Amount Mismatch Error

**Scenario:** Attempting to close loan with incorrect amount.

**Request:**
```bash
POST /v1/loans/loan123/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 80000,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 80000,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TRANSACTION",
    "message": "Closure amount (80000) does not match calculated closure amount (85234.50)"
  }
}
```

**Result:** Transaction rejected. Must use exact closure amount from closure-details endpoint.

---

### Example 10: Close Already Closed Loan (Error)

**Scenario:** Attempting to close a loan that's already closed.

**Request:**
```bash
POST /v1/loans/loan999/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 85234.50,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 85234.50,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Loan loan999 is already closed"
  }
}
```

**Result:** Operation rejected because loan is already in closed status.

---

### Example 11: Process Top-Up

**Scenario:** Customer needs additional funds. Add ₹50,000 to existing loan.

**Request:**
```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer",
    "note": "Additional loan for business expansion"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "customerId": "cust456",
      "loanAmount": 150000,
      "interestRate": 2,
      "status": "active",
      "totalPaid": 25000,
      "principalPaid": 23000,
      "interestPaid": 2000,
      "transactions": [
        {
          "id": "txn888",
          "transactionType": "top-up",
          "date": "2025-10-03T00:00:00.000Z",
          "amount": 50000,
          "paidBy": "bank transfer",
          "note": "Additional loan for business expansion",
          "createdAt": "2025-10-03T12:00:00.000Z",
          "createdBy": "user123"
        }
      ]
    },
    "newSchedule": {
      "id": "schedule124",
      "loanId": "loan123",
      "version": 2,
      "totalPrincipal": 127000,
      "totalInterest": 15240,
      "totalAmount": 142240,
      "schedule": [
        {
          "installmentNumber": 1,
          "dueDate": "2025-11-03T00:00:00.000Z",
          "principalAmount": 25400,
          "interestAmount": 3048,
          "totalAmount": 28448,
          "isPaid": false,
          "paidAmount": 0
        }
      ],
      "isActive": true,
      "createdAt": "2025-10-03T12:00:00.000Z"
    }
  }
}
```

**Result:** 
- Original loan: ₹100,000
- Paid principal: ₹23,000
- Outstanding principal: ₹77,000
- Top-up: ₹50,000
- **New principal: ₹127,000**
- New schedule generated with version 2
- Remaining tenure adjusted with new installment amounts

---

### Example 12: Top-Up on Closed Loan (Error)

**Scenario:** Attempting to top-up a closed loan.

**Request:**
```bash
POST /v1/loans/loan999/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "LOAN_CLOSED",
    "message": "Cannot top-up a closed loan"
  }
}
```

**Result:** Top-up rejected. Only active loans can be topped up.

---

### Example 13: Top-Up with Invalid Amount (Error)

**Scenario:** Attempting to top-up with zero or negative amount.

**Request:**
```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": -5000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": -5000,
    "paidBy": "bank transfer"
  }
}
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Top-up amount must be a positive number"
  }
}
```

**Result:** Validation error. Top-up amount must be greater than zero.

---

### Example 14: Payment Schedule Not Found (Error)

**Scenario:** Attempting to get payment schedule for a loan that doesn't have one (legacy loan or migration issue).

**Request:**
```bash
GET /v1/loans/loan_old_123/payment-schedule
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Payment schedule not found for loan loan_old_123"
  }
}
```

**Result:** Schedule not found. May need to run migration script to generate schedules for existing loans.

---

### Example 15: Unauthorized Access to Another Tenant's Loan (Error)

**Scenario:** User from tenant A tries to access loan from tenant B.

**Request:**
```bash
GET /v1/loans/loan_tenant_b_123/payment-schedule
Authorization: Bearer <token_tenant_a>
```

**Response:**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Loan with id loan_tenant_b_123 not found"
  }
}
```

**Result:** Returns 404 (not 403) to prevent information leakage about existence of loans in other tenants.

---

## Integration Workflows

### Workflow 1: Complete Loan Lifecycle

1. **Create Loan** → Payment schedule automatically generated
2. **Get Payment Schedule** → Display to customer
3. **Record Payments** → Update schedule as payments come in
4. **Check Overdue** → Monitor and follow up on late payments
5. **Get Closure Details** → Calculate final amount when customer wants to close
6. **Close Loan** → Mark as closed and release collateral

### Workflow 2: Top-Up Scenario

1. **Get Current Loan Details** → Check outstanding balance
2. **Process Top-Up** → Add additional amount
3. **Get New Payment Schedule** → Show updated schedule to customer
4. **Continue Regular Payments** → Resume payment tracking with new amounts

### Workflow 3: Overdue Payment Management

1. **Get Overdue Payments** → Identify late installments
2. **Display Overdue Badge** → Show count and total overdue amount
3. **Record Partial Payment** → Customer pays what they can
4. **Update Overdue Status** → Recalculate remaining overdue amount
5. **Monitor Progress** → Track until all overdue payments cleared

---

## Common Error Scenarios and Solutions

### Error: "Payment schedule not found"

**Cause:** Loan created before payment schedule feature was implemented.

**Solution:** Run the migration script to generate schedules for existing loans:
```bash
node scripts/generateSchedulesForExistingLoans.js
```

### Error: "Closure amount does not match"

**Cause:** Using outdated closure amount or incorrect calculation.

**Solution:** Always call `GET /closure-details` immediately before closing to get the current closure amount.

### Error: "Cannot record transaction on closed loan"

**Cause:** Attempting to record payment on a loan that's already closed.

**Solution:** Check loan status before allowing payment recording. Only allow payments on active loans.

### Error: "Loan not found" (but loan exists)

**Cause:** Attempting to access a loan from a different tenant.

**Solution:** Verify the loan belongs to the authenticated user's tenant. This is a security feature.

---

## Performance Considerations

### Caching Strategies

1. **Payment Schedule**: Cache schedule data on client side, invalidate after payments or top-ups
2. **Next Payment**: Cache for short duration (5 minutes) as it changes infrequently
3. **Overdue Payments**: Recalculate daily, cache until next day
4. **Closure Details**: Never cache, always fetch fresh as it includes accrued interest

### Pagination

Currently, all endpoints return complete data. For loans with many installments (100+), consider:
- Implementing pagination for payment schedule
- Loading installments in chunks (e.g., 20 at a time)
- Showing summary with option to expand full schedule

### Batch Operations

For dashboard views showing multiple loans:
- Fetch overdue counts in batch
- Cache next payment dates
- Use summary endpoints instead of full details

---

## Security Best Practices

1. **Always authenticate**: Include valid Firebase ID token in all requests
2. **Validate amounts**: Verify closure amounts match calculated values
3. **Check loan status**: Ensure loan is active before operations
4. **Audit trail**: All transactions include createdBy and createdAt for accountability
5. **Tenant isolation**: System automatically filters by tenant ID
6. **Input validation**: All amounts, dates, and enums are validated server-side
7. **Error messages**: Generic messages prevent information leakage about other tenants

---

## Testing Checklist

### Payment Schedule Endpoints

- [ ] Get schedule for loan with all paid installments
- [ ] Get schedule for loan with partial payments
- [ ] Get schedule for loan with overdue installments
- [ ] Get schedule for loan after top-up (version 2)
- [ ] Get schedule for non-existent loan (404)
- [ ] Get next payment when installments remain
- [ ] Get next payment when all paid (null)
- [ ] Get overdue payments with multiple overdue
- [ ] Get overdue payments with none overdue

### Closure Endpoints

- [ ] Get closure details for active loan
- [ ] Get closure details with custom date
- [ ] Close loan with correct amount
- [ ] Close loan with incorrect amount (error)
- [ ] Close already closed loan (error)
- [ ] Close loan without authentication (401)

### Top-Up Endpoints

- [ ] Top-up active loan successfully
- [ ] Top-up closed loan (error)
- [ ] Top-up with negative amount (error)
- [ ] Top-up with zero amount (error)
- [ ] Verify new schedule generated after top-up
- [ ] Verify version incremented after top-up

### Cross-Tenant Security

- [ ] Attempt to access another tenant's payment schedule (404)
- [ ] Attempt to close another tenant's loan (404)
- [ ] Attempt to top-up another tenant's loan (404)

---

## Changelog

### Version 1.0 (October 2025)
- Initial release of payment management endpoints
- Payment schedule generation and retrieval
- Transaction recording with intelligent allocation
- Loan closure functionality
- Top-up support
- Overdue payment tracking

### Future Enhancements
- Pagination for large payment schedules
- Bulk payment recording
- Payment reminders and notifications
- Penalty calculation for overdue payments
- Partial closure support
- Payment plan restructuring
- Export payment history to PDF/Excel
- Webhook notifications for payment events

666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "isPaid": false,
        "paidAmount": 0
      }
    ],
    "isActive": true
  }
}
```

**Use Case:** Display payment schedule table on loan details page showing all installments with their payment status.

---

### Example 2: Check Next Payment Due

**Scenario:** Display next payment information on dashboard widget.

**Request:**
```bash
GET /v1/loans/loan123/next-payment
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "installmentNumber": 3,
    "dueDate": "2025-11-15T00:00:00.000Z",
    "principalAmount": 16666.67,
    "interestAmount": 2000,
    "totalAmount": 18666.67,
    "isOverdue": false,
    "daysOverdue": 0
  }
}
```

**Use Case:** Show "Next Payment: ₹18,666.67 due on Nov 15" on dashboard.

---

### Example 3: Get Overdue Payments

**Scenario:** Display overdue payment warnings and calculate total overdue amount.

**Request:**
```bash
GET /v1/loans/loan123/overdue-payments
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "overdueCount": 2,
    "overdueInstallments": [
      {
        "installmentNumber": 2,
        "dueDate": "2025-09-15T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 5000,
        "remainingAmount": 13666.67,
        "daysOverdue": 48
      },
      {
        "installmentNumber": 3,
        "dueDate": "2025-10-15T00:00:00.000Z",
        "principalAmount": 16666.67,
        "interestAmount": 2000,
        "totalAmount": 18666.67,
        "paidAmount": 0,
        "remainingAmount": 18666.67,
        "daysOverdue": 18
      }
    ]
  }
}
```

**Use Case:** Display red badge "2 Overdue Payments - ₹32,333.34" on loan card.

---

### Example 4: Calculate Loan Closure Amount

**Scenario:** Customer wants to close loan early, calculate exact amount needed.

**Request:**
```bash
GET /v1/loans/loan123/closure-details?closureDate=2025-10-03T00:00:00.000Z
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loanId": "loan123",
    "closureAmount": 78456.32,
    "breakdown": {
      "principalOutstanding": 70000,
      "interestOutstanding": 6000,
      "accruedInterest": 2456.32
    }
  }
}
```

**Use Case:** Show closure quotation to customer: "To close this loan on Oct 3, 2025, you need to pay ₹78,456.32 (Principal: ₹70,000 + Interest: ₹6,000 + Accrued: ₹2,456.32)"

---

### Example 5: Close Loan

**Scenario:** Customer pays closure amount and loan is closed.

**Request:**
```bash
POST /v1/loans/loan123/close
Authorization: Bearer <token>
Content-Type: application/json

{
  "closureAmount": 78456.32,
  "transactionInput": {
    "transactionType": "closure",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 78456.32,
    "paidBy": "bank transfer",
    "note": "Full loan closure - early settlement"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan123",
    "customerId": "cust456",
    "loanAmount": 100000,
    "interestRate": 2,
    "status": "closed",
    "closureDate": "2025-10-03T00:00:00.000Z",
    "totalPaid": 100000,
    "principalPaid": 100000,
    "interestPaid": 8456.32,
    "transactions": [
      {
        "id": "txn999",
        "transactionType": "closure",
        "date": "2025-10-03T00:00:00.000Z",
        "amount": 78456.32,
        "paidBy": "bank transfer",
        "note": "Full loan closure - early settlement",
        "createdAt": "2025-10-03T14:30:00.000Z",
        "createdBy": "user123"
      }
    ]
  }
}
```

**Use Case:** Close loan account, mark all installments paid, prevent further transactions, show "Closed" badge.

---

### Example 6: Process Top-Up

**Scenario:** Customer needs additional ₹50,000 on existing loan.

**Request:**
```bash
POST /v1/loans/loan123/top-up
Authorization: Bearer <token>
Content-Type: application/json

{
  "topUpAmount": 50000,
  "transactionInput": {
    "transactionType": "top-up",
    "date": "2025-10-03T00:00:00.000Z",
    "amount": 50000,
    "paidBy": "bank transfer",
    "note": "Additional funds for business expansion"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": {
      "id": "loan123",
      "customerId": "cust456",
      "loanAmount": 150000,
      "interestRate": 2,
      "status": "active",
      "totalPaid": 30000,
      "principalPaid": 28000,
      "interestPaid": 2000,
      "transactions": [
        {
          "id": "txn888",
          "transactionType": "top-up",
          "date": "2025-10-03T00:00:00.000Z",
          "amount": 50000,
          "paidBy": "bank transfer",
          "note": "Additional funds for business expansion",
          "createdAt": "2025-10-03T11:00:00.000Z",
          "createdBy": "user123"
        }
      ]
    },
    "newSchedule": {
      "id": "schedule124",
      "loanId": "loan123",
      "version": 2,
      "totalPrincipal": 122000,
      "totalInterest": 14640,
      "totalAmount": 136640,
      "schedule": [
        {
          "installmentNumber": 1,
          "dueDate": "2025-11-03T00:00:00.000Z",
          "principalAmount": 30500,
          "interestAmount": 3660,
          "totalAmount": 34160,
          "isPaid": false,
          "paidAmount": 0
        }
      ],
      "isActive": true,
      "createdAt": "2025-10-03T11:00:00.000Z"
    }
  }
}
```

**Use Case:** Add funds to existing loan, regenerate payment schedule with higher installments, show new schedule to customer.

---

## Error Codes

### Common Error Codes

| Code | HTTP Status | Description | Resolution |
|------|-------------|-------------|------------|
| `AUTHENTICATION_ERROR` | 401 | User not authenticated or token invalid | Refresh authentication token and retry |
| `AUTHORIZATION_ERROR` | 403 | User doesn't have permission | Contact administrator for access |
| `VALIDATION_ERROR` | 400 | Request validation failed | Check request body/parameters against documentation |
| `NOT_FOUND` | 404 | Resource not found | Verify resource ID exists and user has access |
| `INTERNAL_ERROR` | 500 | Server error | Retry request, contact support if persists |

### Transaction-Specific Error Codes

| Code | HTTP Status | Description | Resolution |
|------|-------------|-------------|------------|
| `LOAN_CLOSED` | 422 | Cannot perform operation on closed loan | Verify loan status before operation |
| `INVALID_TRANSACTION` | 422 | Transaction validation failed | Check transaction details and amounts |
| `INSUFFICIENT_PAYMENT` | 422 | Payment amount insufficient | Verify minimum payment amount required |
| `SCHEDULE_NOT_FOUND` | 404 | Payment schedule not found | Ensure loan has active payment schedule |

### Payment-Specific Error Codes

| Code | HTTP Status | Description | Resolution |
|------|-------------|-------------|------------|
| `CLOSURE_AMOUNT_MISMATCH` | 422 | Provided closure amount doesn't match calculated | Get fresh closure details and use exact amount |
| `TOP_UP_NOT_ALLOWED` | 422 | Top-up not allowed for this loan | Check loan status and eligibility |
| `SCHEDULE_VERSION_CONFLICT` | 409 | Payment schedule version conflict | Refresh schedule and retry operation |

---

## Common Response Format

All API responses follow a consistent format:

### Success Response

```json
{
  "success": true,
  "data": {
    // Response data here
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

---

## Best Practices

### 1. Authentication
- Always include valid Firebase ID token in Authorization header
- Implement token refresh logic before token expires
- Handle 401 errors by redirecting to login

### 2. Error Handling
- Check `success` field in response before processing data
- Display user-friendly error messages from `error.message`
- Log `error.code` for debugging and support
- Implement retry logic for 500 errors with exponential backoff

### 3. Date Handling
- Always use ISO 8601 format for dates: `YYYY-MM-DDTHH:mm:ss.sssZ`
- Store dates in UTC and convert to local timezone for display
- Validate date formats before sending to API

### 4. Amount Handling
- Use number type for amounts (not strings)
- Round to 2 decimal places for currency display
- Handle floating-point precision issues (use libraries like decimal.js if needed)
- Always validate amounts are positive before submission

### 5. Payment Operations
- Always call `GET /closure-details` before closing a loan
- Refresh payment schedule after recording payments or top-ups
- Display payment allocation details to users for transparency
- Implement confirmation dialogs for irreversible operations (closure, top-up)

### 6. Performance
- Cache payment schedules on client side and refresh only after mutations
- Use pagination for transaction lists (when available)
- Implement loading states for all async operations
- Debounce search and filter operations

### 7. User Experience
- Show loading spinners during API calls
- Display success notifications after mutations
- Provide clear error messages with actionable guidance
- Implement optimistic UI updates where appropriate
- Show payment allocation breakdown after recording payments

### 8. Security
- Never log or display full authentication tokens
- Validate all user inputs on client side before API calls
- Implement CSRF protection for state-changing operations
- Use HTTPS for all API communications
- Sanitize user-provided notes and text fields

---

## Rate Limiting & Quotas

### Current Implementation
- No explicit rate limits enforced
- Firebase Firestore quotas apply (50,000 reads/day free tier)

### Recommended Client-Side Limits
- Maximum 100 requests per minute per tenant
- Maximum 10 concurrent requests
- Implement exponential backoff for retries (1s, 2s, 4s, 8s)

### Future Enhancements
- Rate limiting headers in responses
- 429 (Too Many Requests) responses when limits exceeded
- Per-tenant quotas based on subscription tier

---

## Versioning

### Current Version
- API Version: v1
- Base Path: `/v1`

### Version Strategy
- Breaking changes will increment major version (v2, v3, etc.)
- Non-breaking changes (new fields, new endpoints) added to current version
- Deprecated endpoints will be supported for minimum 6 months
- Version specified in URL path

### Deprecation Policy
- Deprecated endpoints marked in documentation
- Deprecation warnings in response headers
- Minimum 6 months notice before removal
- Migration guides provided for breaking changes

---

## Support & Feedback

### Getting Help
- Check this documentation first
- Review error codes and messages
- Check application logs for detailed error information
- Contact support with request ID and error details

### Reporting Issues
Include the following information:
- Endpoint URL and HTTP method
- Request body/parameters (sanitize sensitive data)
- Response status code and body
- Timestamp of request
- User ID and tenant ID (if applicable)
- Steps to reproduce

### Feature Requests
- Submit feature requests through appropriate channels
- Include use case and business justification
- Provide examples of desired behavior
- Consider backward compatibility implications

---

## Changelog

### Version 1.0.0 (October 2025)
- Initial release of Transaction and Payment Management API
- Transaction endpoints: record payment, get transactions, get by ID
- Payment endpoints: schedule, next payment, overdue, closure, top-up
- Payment allocation with intelligent distribution
- Payment schedule versioning for top-ups
- Comprehensive error handling and validation
- Multi-tenant support with tenant isolation
- Audit trail with createdAt/createdBy metadata

---

## Appendix

### A. Transaction Types

| Type | Description | Use Case |
|------|-------------|----------|
| `loan creation` | Initial loan disbursement | Recorded automatically when loan is created |
| `interest payment` | Regular interest payment | Customer pays monthly/periodic interest |
| `principal payment` | Principal repayment | Customer pays toward principal amount |
| `top-up` | Additional loan amount | Customer requests more funds on existing loan |
| `closure` | Final loan closure | Customer pays full outstanding and closes loan |

### B. Payment Methods

| Method | Description |
|--------|-------------|
| `cash` | Cash payment |
| `UPI` | UPI payment (PhonePe, Google Pay, etc.) |
| `card` | Credit/Debit card payment |
| `bank transfer` | NEFT/RTGS/IMPS bank transfer |

### C. Loan Status Values

| Status | Description | Allowed Operations |
|--------|-------------|-------------------|
| `active` | Loan is active and accepting payments | All operations allowed |
| `closed` | Loan is fully paid and closed | No payments allowed (read-only) |
| `defaulted` | Loan is in default | Limited operations (future enhancement) |

### D. Payment Schedule Fields

| Field | Type | Description |
|-------|------|-------------|
| `installmentNumber` | number | Sequential installment number (1, 2, 3...) |
| `dueDate` | ISO 8601 | Date when payment is due |
| `principalAmount` | number | Principal portion of installment |
| `interestAmount` | number | Interest portion of installment |
| `totalAmount` | number | Total installment amount |
| `isPaid` | boolean | Whether installment is fully paid |
| `isPartiallyPaid` | boolean | Whether installment has partial payment |
| `paidAmount` | number | Total amount paid toward this installment |
| `principalPaid` | number | Principal amount paid |
| `interestPaid` | number | Interest amount paid |
| `paidDate` | ISO 8601 | Date when installment was fully paid |
| `transactionIds` | string[] | IDs of transactions that contributed to this installment |
| `isOverdue` | boolean | Whether installment is overdue |
| `daysOverdue` | number | Number of days overdue (0 if not overdue) |

### E. Payment Allocation Logic

Payment allocation follows this priority order:

1. **Overdue Interest**: Interest from past-due installments
2. **Current Interest**: Interest from current installment
3. **Overdue Principal**: Principal from past-due installments
4. **Current Principal**: Principal from current installment
5. **Future Installments**: If overpayment, applied to next installments

This ensures interest is always collected first, protecting lender's revenue.

### F. Interest Calculation Types

| Type | Description | Accrual Method |
|------|-------------|----------------|
| `daywise` | Daily interest calculation | Interest accrues daily |
| `monthly` | Monthly interest calculation | Interest accrues monthly |
| `15-day wise` | Bi-monthly calculation | Interest accrues every 15 days |

### G. Compound vs Simple Interest

- **Simple Interest**: Interest calculated only on principal
- **Compound Interest**: Interest calculated on principal + accrued interest

Specified at loan creation, affects payment schedule and closure calculations.

---

## Quick Reference

### Transaction Endpoints
```
POST   /v1/loans/:loanId/transactions              # Record payment
GET    /v1/loans/:loanId/transactions              # Get all transactions
GET    /v1/loans/:loanId/transactions/:txnId       # Get transaction by ID
```

### Payment Endpoints
```
GET    /v1/loans/:loanId/payment-schedule          # Get payment schedule
GET    /v1/loans/:loanId/next-payment              # Get next payment due
GET    /v1/loans/:loanId/overdue-payments          # Get overdue payments
GET    /v1/loans/:loanId/closure-details           # Get closure amount
POST   /v1/loans/:loanId/close                     # Close loan
POST   /v1/loans/:loanId/top-up                    # Process top-up
```

### Common Headers
```
Authorization: Bearer <firebase-id-token>
Content-Type: application/json
```

### Response Status Codes
```
200 OK                    # Successful GET request
201 Created               # Successful POST request (creation)
400 Bad Request           # Validation error
401 Unauthorized          # Authentication error
403 Forbidden             # Authorization error
404 Not Found             # Resource not found
422 Unprocessable Entity  # Business logic error
500 Internal Server Error # Server error
```

---

**End of API Documentation**
