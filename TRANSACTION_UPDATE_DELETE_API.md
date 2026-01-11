# Transaction Update and Delete APIs

This document describes the new APIs for updating and deleting transactions with automatic recalculation of outstanding amounts.

## Overview

The system now supports updating and deleting transactions. When a transaction is modified or removed, the system automatically recalculates:
- Outstanding principal
- Outstanding interest
- Principal paid
- Interest paid
- Total paid
- Per-period interest (based on current outstanding principal)

## API Endpoints

### 1. Update Transaction

**Endpoint:** `PUT /v1/loans/:loanId/transactions/:transactionId`

**Description:** Updates an existing transaction and recalculates all outstanding amounts.

**Request Parameters:**
- `loanId` (path) - The loan ID
- `transactionId` (path) - The transaction ID to update

**Request Body:**
```json
{
  "transactionType": "interest payment" | "principal payment" | "top-up",
  "date": "2024-01-15T10:00:00Z",
  "amount": 5000,
  "paidBy": "cash" | "UPI" | "card" | "bank transfer",
  "note": "Updated payment details"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": { /* Updated loan object with recalculated outstandings */ },
    "transaction": { /* Updated transaction object */ },
    "message": "Transaction updated successfully"
  }
}
```

**Restrictions:**
- Cannot update "loan creation" transactions
- Transaction must belong to the authenticated tenant
- All validation rules apply (amount > 0, date not in future, etc.)

---

### 2. Delete Transaction

**Endpoint:** `DELETE /v1/loans/:loanId/transactions/:transactionId`

**Description:** Deletes a transaction and recalculates all outstanding amounts.

**Request Parameters:**
- `loanId` (path) - The loan ID
- `transactionId` (path) - The transaction ID to delete

**Response:**
```json
{
  "success": true,
  "data": {
    "loan": { /* Updated loan object with recalculated outstandings */ },
    "message": "Transaction deleted successfully"
  }
}
```

**Restrictions:**
- Cannot delete "loan creation" transactions
- Transaction must belong to the authenticated tenant

---

## How Outstanding Recalculation Works

When a transaction is updated or deleted, the system:

1. **Removes the old transaction's impact** (for updates) or **removes the transaction** (for deletes)

2. **Recalculates from scratch** by processing all remaining transactions:
   - Starts with initial loan amount as outstanding principal
   - For each "interest payment": adds to `interestPaid`
   - For each "principal payment": adds to `principalPaid`
   - For each "top-up": increases `outstandingPrinciple`

3. **Updates calculated fields:**
   - `principalPaid` = sum of all principal payments
   - `interestPaid` = sum of all interest payments
   - `totalPaid` = principalPaid + interestPaid
   - `outstandingPrinciple` = loanAmount + topUps - principalPaid
   - `perPeriodInterest` = recalculated based on current outstanding principal
   - `outstandingInterest` = calculated from last payment date to now

4. **Saves the updated loan** with all recalculated values

## Example Usage

### Update a Transaction

```bash
curl -X PUT https://your-api.com/v1/loans/loan-123/transactions/txn-456 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "transactionType": "principal payment",
    "date": "2024-01-15T10:00:00Z",
    "amount": 10000,
    "paidBy": "UPI",
    "note": "Corrected payment amount"
  }'
```

### Delete a Transaction

```bash
curl -X DELETE https://your-api.com/v1/loans/loan-123/transactions/txn-456 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Error Handling

Both endpoints return appropriate error responses:

- `400 Bad Request` - Validation errors (invalid amount, date, etc.)
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Loan or transaction not found, or doesn't belong to tenant
- `422 Unprocessable Entity` - Cannot modify loan creation transaction
- `500 Internal Server Error` - Unexpected server error

## Notes

- All operations are tenant-aware - users can only modify transactions for their own tenant's loans
- The system maintains transaction history with `updatedAt` and `updatedBy` fields for audit purposes
- Outstanding interest is dynamically calculated based on periods elapsed since last payment
- Per-period interest is automatically adjusted when principal changes
