# Customer Data Denormalization in Loans

## Problem
Firestore doesn't support SQL-style joins. Fetching customer details for each loan requires additional reads, increasing costs significantly.

## Solution: Denormalization
Store essential customer data directly in loan documents to eliminate extra reads.

## Changes Made

### 1. Updated Loan Interface (`apps/functions/src/types/index.ts`)
Added denormalized customer fields:
```typescript
export interface Loan {
  // ... existing fields
  customerId: string;
  customerName: string;      // NEW: Full name (firstName + lastName)
  customerMobile: string;    // NEW: Mobile number
  // ... rest of fields
}
```

### 2. Updated LoanService (`apps/functions/src/services/LoanService.ts`)

#### On Loan Creation:
- Fetches customer data once
- Stores `customerName` and `customerMobile` in loan document
- No extra reads needed when listing loans

#### On Loan Listing (`getAllLoans`):
- Search now uses denormalized data
- **Zero extra customer reads** - all data is in loan document
- Can search by loan ID, customer name, or mobile number

**Before (with extra reads):**
```typescript
// Had to fetch customers separately
const customerIds = [...new Set(loans.map(loan => loan.customerId))];
// Multiple batched queries to get customer data
```

**After (no extra reads):**
```typescript
// Search directly on denormalized data
allLoans = loans.filter(loan => {
  return (
    loan.id.toLowerCase().includes(searchTerm) ||
    loan.customerName.toLowerCase().includes(searchTerm) ||
    loan.customerMobile.includes(searchTerm)
  );
});
```

### 3. Updated CustomerService (`apps/functions/src/services/CustomerService.ts`)

#### New Method: `updateCustomer()`
- Updates customer basic info
- Automatically syncs changes to all related loans

#### New Method: `syncCustomerDataInLoans()` (private)
- Finds all loans for a customer
- Updates denormalized data using batch writes
- Maintains data consistency across documents

### 4. Added CustomerController Endpoint
**PUT /v1/customers/:id**
- Updates customer information
- Automatically syncs to all loans
- Maintains consistency

## Cost Savings

### Before (with joins):
- List 10 loans: **10 loan reads + up to 10 customer reads = 20 reads**
- Search loans: **All loan reads + customer reads for matches**

### After (denormalized):
- List 10 loans: **10 loan reads only = 10 reads** ✅
- Search loans: **Only loan reads needed** ✅
- **50% cost reduction on loan listing!**

## Trade-offs

### Pros:
✅ 50% fewer reads when listing/searching loans
✅ Faster queries (no secondary lookups)
✅ Better performance at scale
✅ Lower Firestore costs

### Cons:
⚠️ Slightly more complex updates (need to sync)
⚠️ Small storage overhead (2 extra fields per loan)
⚠️ Need to maintain consistency

## Data Consistency

When customer name or mobile changes:
1. Customer document is updated
2. All related loans are automatically updated via batch write
3. Consistency is maintained

## Usage Example

```typescript
// Create loan - customer data is automatically denormalized
const loan = await loanService.createLoan(loanData, tenantId, userId);
// loan.customerName and loan.customerMobile are populated

// List loans - no extra reads needed!
const { loans } = await loanService.getAllLoans(tenantId, 1, 10);
// Each loan already has customerName and customerMobile

// Search by customer name - uses denormalized data
const { loans } = await loanService.getAllLoans(tenantId, 1, 10, 'John');
// Searches loan.customerName directly

// Update customer - syncs to all loans automatically
await customerService.updateCustomer(customerId, tenantId, {
  firstName: 'Jane',
  lastName: 'Smith'
});
// All loans for this customer now show "Jane Smith"
```

## Migration Note

Existing loans in the database won't have `customerName` and `customerMobile` fields. You may need to run a one-time migration script to populate these fields for existing loans.

## Best Practices

1. **Always use denormalized data for display** - Don't fetch customer separately
2. **Update through CustomerService** - Ensures sync happens automatically
3. **Keep denormalized data minimal** - Only store what's needed for listing/search
4. **Monitor consistency** - Log sync operations for debugging
