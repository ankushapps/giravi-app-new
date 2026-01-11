#!/usr/bin/env node

/**
 * Migration script to add per-period interest fields to existing loans
 * This script:
 * 1. Fetches all existing loans
 * 2. For each loan, calculates per-period interest
 * 3. Calculates perPeriodInterestDisplay text
 * 4. Initializes outstandingInterest based on current state
 * 5. Sets lastInterestAccrualDate to loan date or last payment date
 * 6. Calculates nextInterestDueDate
 * 7. Creates initial interest history entry
 * 8. Updates loan document with new fields
 * 
 * Features:
 * - Validation: Validates all calculations before updating
 * - Audit Log: Creates audit log entries for all changes
 * - Backup: Creates backups before migration
 * - Rollback: Can rollback changes if errors occur
 * - Dry Run: Preview changes without updating database
 * 
 * Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 9.1, 9.2, 9.3, 9.4
 * 
 * Usage:
 *   node scripts/migratePerPeriodInterest.js [options]
 * 
 * Options:
 *   --dry-run    Preview changes without updating database
 *   --rollback   Rollback all migrated loans to original state
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const isRollback = args.includes('--rollback');

// Initialize Firebase Admin
const isEmulator = process.env.FIRESTORE_EMULATOR_HOST;

if (isEmulator) {
  console.log(`🔧 Running against Firestore emulator: ${process.env.FIRESTORE_EMULATOR_HOST}`);
  admin.initializeApp({
    projectId: 'demo-test-project'
  });
} else {
  const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || 
    path.join(__dirname, '../service-account-key.json');

  if (!fs.existsSync(serviceAccountPath)) {
    console.error('❌ Service account key not found!');
    console.error(`   Expected at: ${serviceAccountPath}`);
    console.error('   Set GOOGLE_APPLICATION_CREDENTIALS environment variable or place service-account-key.json in project root');
    console.error('   Or set FIRESTORE_EMULATOR_HOST to run against emulator');
    process.exit(1);
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccountPath)
  });
}

const db = admin.firestore();

/**
 * Calculate per-period interest amount
 * Formula: (Principal × Rate) / 100
 */
function calculatePerPeriodInterest(principal, interestRate, calculationType) {
  const perPeriodAmount = (principal * interestRate) / 100;
  
  let periodText;
  let shortText;
  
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
    default:
      throw new Error(`Unsupported calculation type: ${calculationType}`);
  }
  
  return {
    amount: perPeriodAmount,
    displayText: `₹${perPeriodAmount.toFixed(2)} ${periodText}`,
    displayShort: `₹${Math.round(perPeriodAmount)}${shortText}`
  };
}

/**
 * Calculate next due date based on calculation type
 */
function calculateNextDueDate(lastDate, calculationType) {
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
    default:
      throw new Error(`Unsupported calculation type: ${calculationType}`);
  }
  
  return nextDate;
}

/**
 * Get last payment date from transactions
 */
function getLastPaymentDate(transactions) {
  if (!transactions || transactions.length === 0) {
    return null;
  }
  
  // Filter for payment transactions (exclude loan creation)
  const paymentTransactions = transactions.filter(t =>
    t.transactionType === 'interest payment' ||
    t.transactionType === 'principal payment'
  );
  
  if (paymentTransactions.length === 0) {
    return null;
  }
  
  // Sort by date and get the latest
  paymentTransactions.sort((a, b) => {
    const dateA = a.date.toDate ? a.date.toDate() : new Date(a.date);
    const dateB = b.date.toDate ? b.date.toDate() : new Date(b.date);
    return dateB.getTime() - dateA.getTime();
  });
  
  return paymentTransactions[0].date.toDate ? paymentTransactions[0].date.toDate() : new Date(paymentTransactions[0].date);
}

/**
 * Calculate periods elapsed based on calculation type
 */
function calculatePeriodsElapsed(startDate, endDate, calculationType) {
  if (endDate <= startDate) {
    return 0;
  }
  
  const diffMs = endDate.getTime() - startDate.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  switch (calculationType) {
    case 'daywise':
      return diffDays;
    case '15-day wise':
      return Math.floor(diffDays / 15);
    case 'monthly':
      const startYear = startDate.getFullYear();
      const startMonth = startDate.getMonth();
      const endYear = endDate.getFullYear();
      const endMonth = endDate.getMonth();
      return (endYear - startYear) * 12 + (endMonth - startMonth);
    default:
      throw new Error(`Unsupported calculation type: ${calculationType}`);
  }
}

/**
 * Calculate outstanding interest based on current state
 */
function calculateOutstandingInterest(loan, currentPrincipal, lastAccrualDate) {
  const now = new Date();
  const periodsElapsed = calculatePeriodsElapsed(lastAccrualDate, now, loan.interestCalculationType);
  
  if (periodsElapsed <= 0) {
    return 0;
  }
  
  const perPeriodInterest = calculatePerPeriodInterest(
    currentPrincipal,
    loan.interestRate,
    loan.interestCalculationType
  );
  
  return perPeriodInterest.amount * periodsElapsed;
}

/**
 * Validate loan data before migration
 */
function validateLoan(loan) {
  const errors = [];
  
  if (!loan.loanAmount || loan.loanAmount <= 0) {
    errors.push('Invalid loan amount');
  }
  
  if (!loan.interestRate || loan.interestRate <= 0) {
    errors.push('Invalid interest rate');
  }
  
  if (!loan.interestCalculationType) {
    errors.push('Missing interest calculation type');
  }
  
  if (!['daywise', '15-day wise', 'monthly'].includes(loan.interestCalculationType)) {
    errors.push(`Invalid calculation type: ${loan.interestCalculationType}`);
  }
  
  if (!loan.loanDate) {
    errors.push('Missing loan date');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Migrate a single loan
 */
async function migrateLoan(loan, dryRun = false) {
  try {
    // Validate loan data
    const validation = validateLoan(loan);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
    }
    
    // Calculate current principal (original amount - principal paid)
    const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
    
    // Calculate per-period interest
    const perPeriodInterest = calculatePerPeriodInterest(
      currentPrincipal,
      loan.interestRate,
      loan.interestCalculationType
    );
    
    // Determine last interest accrual date
    const loanDate = loan.loanDate.toDate ? loan.loanDate.toDate() : new Date(loan.loanDate);
    const lastPaymentDate = getLastPaymentDate(loan.transactions || []);
    const lastInterestAccrualDate = lastPaymentDate || loanDate;
    
    // Calculate next interest due date
    const nextInterestDueDate = calculateNextDueDate(lastInterestAccrualDate, loan.interestCalculationType);
    
    // Calculate outstanding interest
    const outstandingInterest = calculateOutstandingInterest(loan, currentPrincipal, lastInterestAccrualDate);
    
    // Create initial interest history entry
    const initialHistoryEntry = {
      date: admin.firestore.Timestamp.fromDate(loanDate),
      eventType: 'loan_creation',
      principal: loan.loanAmount,
      perPeriodInterest: calculatePerPeriodInterest(
        loan.loanAmount,
        loan.interestRate,
        loan.interestCalculationType
      ).amount,
      perPeriodInterestDisplay: calculatePerPeriodInterest(
        loan.loanAmount,
        loan.interestRate,
        loan.interestCalculationType
      ).displayText,
      note: 'Initial loan creation'
    };
    
    // Prepare update data
    const updateData = {
      perPeriodInterest: perPeriodInterest.amount,
      perPeriodInterestDisplay: perPeriodInterest.displayText,
      outstandingInterest: outstandingInterest,
      lastInterestAccrualDate: admin.firestore.Timestamp.fromDate(lastInterestAccrualDate),
      nextInterestDueDate: admin.firestore.Timestamp.fromDate(nextInterestDueDate),
      interestHistory: [initialHistoryEntry],
      updatedAt: admin.firestore.Timestamp.now()
    };
    
    // Add last interest payment date if there were payments
    if (lastPaymentDate) {
      updateData.lastInterestPaymentDate = admin.firestore.Timestamp.fromDate(lastPaymentDate);
    }
    
    // Log the changes
    console.log(`   📝 Calculated values:`);
    console.log(`      Current Principal: ₹${currentPrincipal.toFixed(2)}`);
    console.log(`      Per-Period Interest: ${perPeriodInterest.displayText}`);
    console.log(`      Outstanding Interest: ₹${outstandingInterest.toFixed(2)}`);
    console.log(`      Last Accrual Date: ${lastInterestAccrualDate.toISOString().split('T')[0]}`);
    console.log(`      Next Due Date: ${nextInterestDueDate.toISOString().split('T')[0]}`);
    
    if (!dryRun) {
      // Update the loan document
      await db.collection('loans').doc(loan.id).update(updateData);
    }
    
    return {
      success: true,
      loanId: loan.id,
      updateData
    };
    
  } catch (error) {
    throw new Error(`Migration failed: ${error.message}`);
  }
}

/**
 * Create audit log entry
 */
async function createAuditLog(loanId, changes, status) {
  const auditEntry = {
    loanId,
    timestamp: admin.firestore.Timestamp.now(),
    changes,
    status,
    migrationVersion: '1.0.0'
  };
  
  if (!isDryRun) {
    await db.collection('migrationAuditLog').add(auditEntry);
  }
  
  return auditEntry;
}

/**
 * Create backup of loan before migration
 */
async function backupLoan(loan) {
  const backup = {
    loanId: loan.id,
    originalData: loan,
    backupDate: admin.firestore.Timestamp.now(),
    migrationVersion: '1.0.0'
  };
  
  if (!isDryRun) {
    await db.collection('loanBackups').add(backup);
  }
  
  return backup;
}

/**
 * Rollback a single loan to its original state
 */
async function rollbackLoan(loanId) {
  try {
    // Find the backup
    const backupSnapshot = await db.collection('loanBackups')
      .where('loanId', '==', loanId)
      .orderBy('backupDate', 'desc')
      .limit(1)
      .get();
    
    if (backupSnapshot.empty) {
      throw new Error(`No backup found for loan ${loanId}`);
    }
    
    const backup = backupSnapshot.docs[0].data();
    const originalData = backup.originalData;
    
    // Remove the migrated fields
    const rollbackData = {
      updatedAt: admin.firestore.Timestamp.now()
    };
    
    // Use FieldValue.delete() to remove fields
    const FieldValue = admin.firestore.FieldValue;
    rollbackData.perPeriodInterest = FieldValue.delete();
    rollbackData.perPeriodInterestDisplay = FieldValue.delete();
    rollbackData.outstandingInterest = FieldValue.delete();
    rollbackData.lastInterestAccrualDate = FieldValue.delete();
    rollbackData.lastInterestPaymentDate = FieldValue.delete();
    rollbackData.nextInterestDueDate = FieldValue.delete();
    rollbackData.interestHistory = FieldValue.delete();
    
    await db.collection('loans').doc(loanId).update(rollbackData);
    
    // Log the rollback
    await createAuditLog(loanId, { action: 'rollback' }, 'rolled_back');
    
    return { success: true, loanId };
  } catch (error) {
    throw new Error(`Rollback failed for loan ${loanId}: ${error.message}`);
  }
}

/**
 * Rollback all migrated loans
 */
async function rollbackAllLoans() {
  console.log('🔄 Starting rollback process...\n');
  
  let rolledBackCount = 0;
  let errorCount = 0;
  const errors = [];
  
  try {
    // Find all backups
    const backupsSnapshot = await db.collection('loanBackups')
      .where('migrationVersion', '==', '1.0.0')
      .get();
    
    console.log(`   Found ${backupsSnapshot.size} backups\n`);
    
    if (backupsSnapshot.size === 0) {
      console.log('⚠️  No backups found. Nothing to rollback.');
      return;
    }
    
    // Get unique loan IDs
    const loanIds = [...new Set(backupsSnapshot.docs.map(doc => doc.data().loanId))];
    
    for (const loanId of loanIds) {
      try {
        console.log(`🔄 Rolling back loan ${loanId}...`);
        await rollbackLoan(loanId);
        rolledBackCount++;
        console.log(`✅ Successfully rolled back loan ${loanId}\n`);
      } catch (error) {
        errorCount++;
        console.error(`❌ Failed to rollback loan ${loanId}: ${error.message}\n`);
        errors.push({ loanId, error: error.message });
      }
    }
    
    console.log('='.repeat(60));
    console.log('📊 Rollback Summary');
    console.log('='.repeat(60));
    console.log(`Total loans:      ${loanIds.length}`);
    console.log(`Rolled back:      ${rolledBackCount}`);
    console.log(`Errors:           ${errorCount}`);
    console.log('='.repeat(60));
    
    if (errorCount > 0) {
      console.log('\n⚠️  Rollback completed with errors.');
      errors.forEach(({ loanId, error }) => {
        console.log(`   - Loan ${loanId}: ${error}`);
      });
    } else {
      console.log('\n🎉 Rollback completed successfully!');
    }
    
  } catch (error) {
    console.error('❌ Fatal error during rollback:', error);
    throw error;
  }
}

/**
 * Validate calculations before updating
 */
function validateCalculations(loan, updateData) {
  const errors = [];
  
  // Validate per-period interest is positive
  if (updateData.perPeriodInterest <= 0) {
    errors.push('Per-period interest must be positive');
  }
  
  // Validate outstanding interest is non-negative
  if (updateData.outstandingInterest < 0) {
    errors.push('Outstanding interest cannot be negative');
  }
  
  // Validate dates are in correct order
  const loanDate = loan.loanDate.toDate ? loan.loanDate.toDate() : new Date(loan.loanDate);
  const lastAccrualDate = updateData.lastInterestAccrualDate.toDate();
  const nextDueDate = updateData.nextInterestDueDate.toDate();
  
  if (lastAccrualDate < loanDate) {
    errors.push('Last accrual date cannot be before loan date');
  }
  
  if (nextDueDate <= lastAccrualDate) {
    errors.push('Next due date must be after last accrual date');
  }
  
  // Validate display text format
  if (!updateData.perPeriodInterestDisplay.includes('₹')) {
    errors.push('Display text must include currency symbol');
  }
  
  if (!updateData.perPeriodInterestDisplay.includes('per')) {
    errors.push('Display text must include "per" keyword');
  }
  
  // Validate interest history
  if (!updateData.interestHistory || updateData.interestHistory.length === 0) {
    errors.push('Interest history must have at least one entry');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Main migration function
 */
async function migrateLoans() {
  console.log('🚀 Starting per-period interest migration...\n');
  
  if (isDryRun) {
    console.log('🔍 DRY RUN MODE - No changes will be made to the database\n');
  }
  
  let processedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  const errors = [];
  const changes = [];
  
  try {
    // Fetch all loans
    console.log('📥 Fetching all loans...');
    const loansSnapshot = await db.collection('loans').get();
    const totalLoans = loansSnapshot.size;
    
    console.log(`   Found ${totalLoans} loans\n`);
    
    if (totalLoans === 0) {
      console.log('✅ No loans found. Migration complete.');
      return;
    }
    
    // Process each loan
    for (const doc of loansSnapshot.docs) {
      const loan = { id: doc.id, ...doc.data() };
      
      try {
        // Check if loan already has per-period interest fields
        if (loan.perPeriodInterest !== undefined && loan.perPeriodInterestDisplay) {
          console.log(`⏭️  Skipping loan ${loan.id} (already migrated)`);
          skippedCount++;
          continue;
        }
        
        console.log(`🔄 Processing loan ${loan.id}...`);
        
        // Create backup before migration
        if (!isDryRun) {
          await backupLoan(loan);
          console.log(`   ✓ Created backup`);
        }
        
        // Migrate the loan
        const result = await migrateLoan(loan, isDryRun);
        
        // Validate calculations
        const validation = validateCalculations(loan, result.updateData);
        if (!validation.isValid) {
          throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
        }
        console.log(`   ✓ Validated calculations`);
        
        // Create audit log
        if (!isDryRun) {
          await createAuditLog(loan.id, result.updateData, 'migrated');
          console.log(`   ✓ Created audit log`);
        }
        
        processedCount++;
        changes.push(result);
        console.log(`✅ Successfully ${isDryRun ? 'validated' : 'migrated'} loan ${loan.id}\n`);
        
      } catch (error) {
        errorCount++;
        const errorMsg = `Failed to migrate loan ${loan.id}: ${error.message}`;
        console.error(`❌ ${errorMsg}\n`);
        errors.push({ loanId: loan.id, error: error.message });
        
        // If not dry run and error occurred, attempt rollback
        if (!isDryRun) {
          try {
            console.log(`   🔄 Attempting rollback for loan ${loan.id}...`);
            await rollbackLoan(loan.id);
            console.log(`   ✓ Rollback successful\n`);
          } catch (rollbackError) {
            console.error(`   ❌ Rollback failed: ${rollbackError.message}\n`);
          }
        }
      }
    }
    
    // Print summary
    console.log('='.repeat(60));
    console.log('📊 Migration Summary');
    console.log('='.repeat(60));
    console.log(`Total loans:      ${totalLoans}`);
    console.log(`Processed:        ${processedCount}`);
    console.log(`Skipped:          ${skippedCount}`);
    console.log(`Errors:           ${errorCount}`);
    console.log('='.repeat(60));
    
    if (isDryRun && processedCount > 0) {
      console.log('\n📋 Changes that would be made:');
      console.log(`   ${processedCount} loans would be updated with per-period interest fields`);
      console.log(`   Backups would be created for all loans`);
      console.log(`   Audit logs would be created for all changes`);
    }
    
    if (errors.length > 0) {
      console.log('\n❌ Errors encountered:');
      errors.forEach(({ loanId, error }) => {
        console.log(`   - Loan ${loanId}: ${error}`);
      });
    }
    
    if (errorCount > 0) {
      console.log('\n⚠️  Migration completed with errors. Please review and fix manually.');
      console.log('   Use the rollback command to revert changes if needed.');
      process.exit(1);
    } else if (isDryRun && processedCount > 0) {
      console.log('\n✅ Dry run completed successfully!');
      console.log('   Run without --dry-run flag to apply changes.');
    } else {
      console.log('\n🎉 Migration completed successfully!');
      console.log(`   ${processedCount} loans migrated`);
      console.log(`   ${processedCount} backups created`);
      console.log(`   ${processedCount} audit logs created`);
    }
    
  } catch (error) {
    console.error('❌ Fatal error during migration:', error);
    process.exit(1);
  }
}

// Run migration or rollback
if (isRollback) {
  if (isDryRun) {
    console.error('❌ Cannot use --dry-run with --rollback');
    process.exit(1);
  }
  
  rollbackAllLoans()
    .then(() => {
      console.log('\n✅ Rollback script finished');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Rollback script failed:', error);
      process.exit(1);
    });
} else {
  migrateLoans()
    .then(() => {
      console.log('\n✅ Migration script finished');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Migration script failed:', error);
      process.exit(1);
    });
}
