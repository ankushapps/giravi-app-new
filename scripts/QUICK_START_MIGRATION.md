# Quick Start: Loan Migration

## TL;DR

```bash
# Test it first
npm run emulators:start
node scripts/test-migration.js

# Run on production
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
node scripts/generateSchedulesForExistingLoans.js
```

## What It Does

Adds payment schedules to existing loans that don't have them.

## Before You Run

1. ✅ Backup your database
2. ✅ Test on emulator/staging first
3. ✅ Have service account credentials ready

## Test First

```bash
# Terminal 1
npm run emulators:start

# Terminal 2
node scripts/test-migration.js
```

Expected: All tests pass ✅

## Run Migration

### On Emulator
```bash
FIRESTORE_EMULATOR_HOST=localhost:8080 node scripts/generateSchedulesForExistingLoans.js
```

### On Production
```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
node scripts/generateSchedulesForExistingLoans.js
```

## What to Expect

```
🚀 Starting loan migration...
📥 Fetching all loans...
   Found 150 loans

🔄 Processing loan abc-123...
   ✓ Generated payment schedule with 6 installments
   ✓ Updated loan with status and cached totals
✅ Successfully migrated loan abc-123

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

## Verify

1. Check Firestore UI for `paymentSchedules` collection
2. Check loans have `status: 'active'`
3. Test payment recording in the app

## If Something Goes Wrong

1. Check error messages in output
2. Review [MIGRATION_README.md](./MIGRATION_README.md) for troubleshooting
3. Script is idempotent - safe to run again

## Need More Details?

- [MIGRATION_README.md](./MIGRATION_README.md) - Full documentation
- [TEST_MIGRATION_GUIDE.md](./TEST_MIGRATION_GUIDE.md) - Testing guide
- [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) - Implementation details
