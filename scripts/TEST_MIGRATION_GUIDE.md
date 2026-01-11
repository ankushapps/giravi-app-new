# Testing the Migration Script

This guide explains how to test the loan migration script before running it on production data.

## Prerequisites

1. Node.js installed
2. Firebase emulator running
3. Project dependencies installed (`npm install`)

## Quick Test

The easiest way to test the migration is using the automated test script:

```bash
# Terminal 1: Start the emulator
npm run emulators:start

# Terminal 2: Run the test
node scripts/test-migration.js
```

## What the Test Does

The test script (`test-migration.js`) performs the following steps:

1. **Creates Test Loan** - Creates a sample loan with:
   - Principal: ₹10,000
   - Interest Rate: 2% per month
   - Tenure: 6 months
   - Calculation Type: Monthly
   - Interest Type: Simple

2. **Runs Migration Logic** - Executes the same logic as the main migration script

3. **Verifies Payment Schedule** - Checks that:
   - Payment schedule was created
   - Schedule has correct number of installments (6)
   - All required fields are present
   - Structure is valid

4. **Verifies Loan Updates** - Checks that:
   - `status` field is set to 'active'
   - `totalPaid` is initialized to 0
   - `principalPaid` is initialized to 0
   - `interestPaid` is initialized to 0

5. **Validates Calculations** - Verifies:
   - Total principal: ₹10,000
   - Total interest: ₹1,200 (10,000 × 2% × 6)
   - Total amount: ₹11,200

6. **Cleans Up** - Removes test data

## Expected Output

```
🔍 Checking if Firestore emulator is running...
✅ Firestore emulator is running

🧪 Starting migration tests...

📝 Step 1: Creating test loan...
✅ Created test loan: test-loan-1234567890

🚀 Step 2: Running migration logic...
🔄 Running migration logic...
✅ Migration logic completed

🔍 Step 3: Verifying payment schedule...
✅ Payment schedule found with 6 installments
✅ Schedule structure is valid

🔍 Step 4: Verifying loan updates...
✅ Loan fields updated correctly

🔍 Step 5: Verifying schedule calculations...
✅ Schedule calculations are correct

🧹 Cleaning up test data...
✅ Test data cleaned up

============================================================
🎉 All tests passed!
============================================================

✅ Migration script is working correctly
✅ Schedules are generated correctly
✅ Loan documents are updated correctly
✅ No errors encountered
```

## Manual Testing

If you want to manually verify the migration:

### 1. Start Emulator and Create Test Data

```bash
# Start emulator
npm run emulators:start

# In another terminal, create a test loan via API or emulator UI
```

### 2. Run Migration

```bash
FIRESTORE_EMULATOR_HOST=localhost:8080 node scripts/generateSchedulesForExistingLoans.js
```

### 3. Verify in Emulator UI

1. Open http://localhost:4000
2. Go to Firestore tab
3. Check `paymentSchedules` collection for new documents
4. Check `loans` collection to verify updated fields

### 4. Verify via API

```bash
# Get loan details (should include payment schedule)
curl http://localhost:5001/api/v1/loans/{loanId}
```

## Testing Different Loan Types

To test various loan configurations, modify the test loan in `test-migration.js`:

### Monthly Compound Interest
```javascript
const testLoan = {
  // ... other fields
  interestCalculationType: 'monthly',
  interestType: 'compound',
  interestRate: 2,
  tenure: 6,
  tenureType: 'months'
};
```

### 15-Day Wise Simple Interest
```javascript
const testLoan = {
  // ... other fields
  interestCalculationType: '15-day wise',
  interestType: 'simple',
  interestRate: 1.5,
  tenure: 3,
  tenureType: 'months'
};
```

### Daily Simple Interest
```javascript
const testLoan = {
  // ... other fields
  interestCalculationType: 'daywise',
  interestType: 'simple',
  interestRate: 0.1,
  tenure: 90,
  tenureType: 'days'
};
```

## Troubleshooting

### Emulator Not Running

**Error:** `❌ Firestore emulator is not running!`

**Solution:** Start the emulator first:
```bash
npm run emulators:start
```

### Test Fails

**Error:** Test fails with specific error message

**Solution:**
1. Check the error message for details
2. Verify emulator is running properly
3. Check if there are any existing test loans that weren't cleaned up
4. Try restarting the emulator

### Cleanup Fails

If test data isn't cleaned up properly:

```javascript
// Manually clean up via emulator UI or run:
const admin = require('firebase-admin');
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
admin.initializeApp({ projectId: 'demo-test-project' });
const db = admin.firestore();

// Delete test loans
const loans = await db.collection('loans')
  .where('id', '>=', 'test-loan-')
  .where('id', '<', 'test-loan-~')
  .get();

for (const doc of loans.docs) {
  await doc.ref.delete();
}

// Delete test schedules
const schedules = await db.collection('paymentSchedules')
  .where('loanId', '>=', 'test-loan-')
  .where('loanId', '<', 'test-loan-~')
  .get();

for (const doc of schedules.docs) {
  await doc.ref.delete();
}
```

## Next Steps

After successful testing:

1. ✅ Review test output to ensure all checks pass
2. ✅ Test on staging environment with real data
3. ✅ Backup production database
4. ✅ Run migration on production
5. ✅ Verify production data

## Additional Resources

- [Migration README](./MIGRATION_README.md) - Full migration documentation
- [Firebase Emulator Docs](https://firebase.google.com/docs/emulator-suite)
- [Firestore Admin SDK](https://firebase.google.com/docs/firestore/server/start)
