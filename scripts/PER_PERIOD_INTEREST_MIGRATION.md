# Per-Period Interest Migration Guide

This guide explains how to migrate existing loans to include per-period interest tracking fields.

## Overview

The migration script adds the following fields to existing loan documents:
- `perPeriodInterest`: Cached per-period interest amount
- `perPeriodInterestDisplay`: Formatted display text (e.g., "₹50.00 per day")
- `outstandingInterest`: Total accrued interest not yet paid
- `lastInterestAccrualDate`: Last date interest was added
- `lastInterestPaymentDate`: Last date interest was paid (if applicable)
- `nextInterestDueDate`: Next date interest will be added
- `interestHistory`: Array of historical interest changes

## Features

### ✅ Validation
- Validates loan data before migration
- Validates calculations after migration
- Ensures data integrity

### 📝 Audit Logging
- Creates audit log entries for all changes
- Tracks migration status and timestamp
- Provides full audit trail

### 💾 Backup
- Creates backups of original loan data before migration
- Stored in `loanBackups` collection
- Used for rollback if needed

### 🔄 Rollback Capability
- Can rollback individual loans or all loans
- Restores original state from backups
- Logs rollback actions

### 🔍 Dry Run Mode
- Preview changes without updating database
- Validates all calculations
- Shows summary of changes that would be made

## Prerequisites

1. **Firebase Admin SDK**: Ensure Firebase Admin is initialized
2. **Service Account Key**: Required for production (or use emulator)
3. **Node.js**: Version 14 or higher

## Usage

### 1. Dry Run (Preview Changes)

Preview what changes would be made without updating the database:

```bash
node scripts/migratePerPeriodInterest.js --dry-run
```

This will:
- Fetch all loans
- Calculate per-period interest fields
- Validate calculations
- Show summary of changes
- **NOT** update the database

### 2. Run Migration

Execute the migration and update the database:

```bash
node scripts/migratePerPeriodInterest.js
```

This will:
- Create backups for all loans
- Calculate and add per-period interest fields
- Validate all calculations
- Create audit log entries
- Update loan documents
- Show summary of results

### 3. Rollback Migration

If you need to revert the changes:

```bash
node scripts/migratePerPeriodInterest.js --rollback
```

This will:
- Find all backups
- Restore original loan data
- Remove migrated fields
- Log rollback actions

## Environment Setup

### Using Firebase Emulator

```bash
export FIRESTORE_EMULATOR_HOST="localhost:8080"
node scripts/migratePerPeriodInterest.js --dry-run
```

### Using Production

```bash
export GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account-key.json"
node scripts/migratePerPeriodInterest.js --dry-run
```

## Migration Process

### Step 1: Backup Current Data

Before running the migration, ensure you have a backup of your Firestore data.

### Step 2: Test with Dry Run

```bash
node scripts/migratePerPeriodInterest.js --dry-run
```

Review the output carefully:
- Check calculated values
- Verify no validation errors
- Confirm number of loans to be migrated

### Step 3: Run on Test Environment

If using emulator or test environment:

```bash
export FIRESTORE_EMULATOR_HOST="localhost:8080"
node scripts/migratePerPeriodInterest.js
```

Verify the results:
- Check a few loans manually
- Verify calculations are correct
- Test rollback functionality

### Step 4: Run on Production

```bash
export GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account-key.json"
node scripts/migratePerPeriodInterest.js
```

Monitor the output for any errors.

### Step 5: Verify Results

After migration:
1. Check a sample of loans in Firestore
2. Verify per-period interest calculations
3. Check audit logs in `migrationAuditLog` collection
4. Verify backups in `loanBackups` collection

## Output Examples

### Dry Run Output

```
🚀 Starting per-period interest migration...

🔍 DRY RUN MODE - No changes will be made to the database

📥 Fetching all loans...
   Found 10 loans

🔄 Processing loan loan123...
   📝 Calculated values:
      Current Principal: ₹2,500.00
      Per-Period Interest: ₹50.00 per day
      Outstanding Interest: ₹350.00
      Last Accrual Date: 2025-10-01
      Next Due Date: 2025-10-02
✅ Successfully validated loan loan123

============================================================
📊 Migration Summary
============================================================
Total loans:      10
Processed:        10
Skipped:          0
Errors:           0
============================================================

📋 Changes that would be made:
   10 loans would be updated with per-period interest fields
   Backups would be created for all loans
   Audit logs would be created for all changes

✅ Dry run completed successfully!
   Run without --dry-run flag to apply changes.
```

### Migration Output

```
🚀 Starting per-period interest migration...

📥 Fetching all loans...
   Found 10 loans

🔄 Processing loan loan123...
   ✓ Created backup
   📝 Calculated values:
      Current Principal: ₹2,500.00
      Per-Period Interest: ₹50.00 per day
      Outstanding Interest: ₹350.00
      Last Accrual Date: 2025-10-01
      Next Due Date: 2025-10-02
   ✓ Validated calculations
   ✓ Created audit log
✅ Successfully migrated loan loan123

============================================================
📊 Migration Summary
============================================================
Total loans:      10
Processed:        10
Skipped:          0
Errors:           0
============================================================

🎉 Migration completed successfully!
   10 loans migrated
   10 backups created
   10 audit logs created
```

## Error Handling

### Validation Errors

If validation fails, the script will:
1. Log the error
2. Skip the loan
3. Continue with other loans
4. Show summary of errors at the end

### Migration Errors

If migration fails for a loan:
1. Error is logged
2. Automatic rollback is attempted for that loan
3. Migration continues with other loans
4. Summary shows all errors

### Rollback Errors

If rollback fails:
1. Error is logged
2. Manual intervention may be required
3. Check backups in `loanBackups` collection

## Troubleshooting

### Issue: "Service account key not found"

**Solution**: Set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable or use the emulator.

### Issue: "Validation failed: Per-period interest must be positive"

**Solution**: Check the loan data. Ensure `loanAmount` and `interestRate` are valid positive numbers.

### Issue: "No backup found for loan"

**Solution**: The loan may not have been migrated yet, or the backup was deleted. Check the `loanBackups` collection.

### Issue: Migration completed with errors

**Solution**: 
1. Review the error messages
2. Fix the underlying data issues
3. Re-run the migration (it will skip already migrated loans)

## Collections Created

### migrationAuditLog

Stores audit trail of all migrations:
```javascript
{
  loanId: "loan123",
  timestamp: Timestamp,
  changes: { /* update data */ },
  status: "migrated" | "rolled_back",
  migrationVersion: "1.0.0"
}
```

### loanBackups

Stores backups of original loan data:
```javascript
{
  loanId: "loan123",
  originalData: { /* original loan document */ },
  backupDate: Timestamp,
  migrationVersion: "1.0.0"
}
```

## Best Practices

1. **Always run dry-run first**: Preview changes before applying
2. **Test on emulator**: Test the migration on local emulator first
3. **Backup your data**: Ensure you have a Firestore backup
4. **Monitor the output**: Watch for errors during migration
5. **Verify results**: Check a sample of loans after migration
6. **Keep backups**: Don't delete the `loanBackups` collection immediately

## Support

If you encounter issues:
1. Check the error messages in the output
2. Review the audit logs in `migrationAuditLog` collection
3. Check the backups in `loanBackups` collection
4. Use the rollback feature if needed

## Requirements Covered

This migration script addresses the following requirements:
- **1.1, 1.2, 1.3**: Per-period interest calculation
- **2.1, 2.2, 2.3**: Display formatting
- **9.1, 9.2, 9.3, 9.4**: Validation and error handling
