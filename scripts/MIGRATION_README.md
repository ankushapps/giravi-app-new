# Loan Migration Scripts

This directory contains scripts for migrating existing loans to include payment schedules and new status fields.

## Scripts

### 1. generateSchedulesForExistingLoans.js

Main migration script that processes all existing loans and:
- Generates payment schedules for loans without them
- Adds status field (set to 'active')
- Initializes cached payment totals (totalPaid, principalPaid, interestPaid)

**Usage:**

Against production/staging (requires service account key):
```bash
# Set service account credentials
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json

# Run migration
node scripts/generateSchedulesForExistingLoans.js
```

Against emulator (for testing):
```bash
# Start emulator first
npm run emulators:start

# In another terminal, run migration
FIRESTORE_EMULATOR_HOST=localhost:8080 node scripts/generateSchedulesForExistingLoans.js
```

### 2. test-migration.js

Test script that validates the migration logic works correctly. It:
- Creates a test loan
- Runs the migration logic
- Verifies payment schedule was created correctly
- Verifies loan fields were updated correctly
- Validates schedule calculations
- Cleans up test data

**Usage:**

```bash
# Start emulator first
npm run emulators:start

# In another terminal, run tests
node scripts/test-migration.js
```

## Migration Process

### Pre-Migration Checklist

1. ✅ Backup your Firestore database
2. ✅ Test migration on development/staging environment first
3. ✅ Run test-migration.js to validate logic
4. ✅ Review the migration script output
5. ✅ Ensure you have proper Firebase credentials

### Running Migration

1. **Test on Emulator:**
   ```bash
   npm run emulators:start
   FIRESTORE_EMULATOR_HOST=localhost:8080 node scripts/generateSchedulesForExistingLoans.js
   ```

2. **Test on Staging:**
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/staging-service-account.json
   node scripts/generateSchedulesForExistingLoans.js
   ```

3. **Run on Production:**
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/production-service-account.json
   node scripts/generateSchedulesForExistingLoans.js
   ```

### What the Migration Does

For each loan without a payment schedule:

1. **Generates Payment Schedule:**
   - Calculates total interest based on loan parameters
   - Creates installments based on calculation type (monthly/15-day/daily)
   - Distributes principal and interest across installments
   - Initializes payment tracking fields

2. **Updates Loan Document:**
   - Adds `status: 'active'`
   - Adds `totalPaid: 0`
   - Adds `principalPaid: 0`
   - Adds `interestPaid: 0`
   - Updates `updatedAt` timestamp

3. **Creates PaymentSchedule Document:**
   - Stores in `paymentSchedules` collection
   - Links to loan via `loanId`
   - Sets `version: 1` and `isActive: true`
   - Includes all installment details

### Migration Output

The script provides detailed output:

```
🚀 Starting loan migration...

📥 Fetching all loans...
   Found 150 loans

🔄 Processing loan abc-123...
   ✓ Generated payment schedule with 6 installments
   ✓ Updated loan with status and cached totals
✅ Successfully migrated loan abc-123

⏭️  Skipping loan xyz-789 (already has payment schedule)

============================================================
📊 Migration Summary
============================================================
Total loans:      150
Processed:        145
Skipped:          5
Errors:           0
============================================================

🎉 Migration completed successfully!
```

### Troubleshooting

**Error: Service account key not found**
- Set `GOOGLE_APPLICATION_CREDENTIALS` environment variable
- Or place `service-account-key.json` in project root
- Or use emulator: `FIRESTORE_EMULATOR_HOST=localhost:8080`

**Error: Failed to generate schedule**
- Check loan has all required fields (loanAmount, interestRate, tenure, etc.)
- Verify interest calculation parameters are valid
- Review error message for specific issue

**Migration runs but no loans processed**
- All loans may already have payment schedules
- Check if loans have `status` field (indicates already migrated)
- Verify loans exist in database

### Rollback

If you need to rollback the migration:

1. **Remove Payment Schedules:**
   ```javascript
   // Delete all payment schedules created by migration
   const schedules = await db.collection('paymentSchedules')
     .where('version', '==', 1)
     .get();
   
   for (const doc of schedules.docs) {
     await doc.ref.delete();
   }
   ```

2. **Remove Loan Fields:**
   ```javascript
   // Remove added fields from loans
   const loans = await db.collection('loans').get();
   
   for (const doc of loans.docs) {
     await doc.ref.update({
       status: admin.firestore.FieldValue.delete(),
       totalPaid: admin.firestore.FieldValue.delete(),
       principalPaid: admin.firestore.FieldValue.delete(),
       interestPaid: admin.firestore.FieldValue.delete()
     });
   }
   ```

### Post-Migration

After successful migration:

1. ✅ Verify a sample of loans have correct schedules
2. ✅ Test payment recording functionality
3. ✅ Verify frontend displays schedules correctly
4. ✅ Monitor for any errors in production
5. ✅ Update API documentation if needed

## Support

If you encounter issues:
1. Check the error messages in the migration output
2. Review the loan data for any inconsistencies
3. Test on emulator first to debug
4. Contact the development team for assistance
