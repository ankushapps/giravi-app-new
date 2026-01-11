#!/usr/bin/env node

/**
 * Migration script to generate payment schedules for existing loans
 * This script:
 * 1. Fetches all active loans without payment schedules
 * 2. Generates payment schedule for each
 * 3. Saves to paymentSchedules collection
 * 4. Updates loan with cached totals (set to 0 initially)
 * 5. Adds status field (set to 'active')
 * 
 * Requirements: 10.1, 10.2
 */

const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Initialize Firebase Admin
// Check if running against emulator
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

// Import InterestCalculationService logic (simplified version for migration)
class InterestCalculationService {
  generatePaymentSchedule(loan) {
    const { loanAmount, interestRate, tenure, tenureType, interestType, interestCalculationType, loanDate } = loan;
    
    // Convert tenure to days
    const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;
    
    // Calculate total interest
    const totalInterest = this.calculateInterest(
      loanAmount,
      interestRate,
      tenure,
      tenureType,
      interestType,
      interestCalculationType
    );
    
    // Generate schedule based on calculation type
    let schedule = [];
    
    if (interestCalculationType === 'monthly') {
      schedule = this.generateMonthlySchedule(loanAmount, totalInterest, tenure, loanDate);
    } else if (interestCalculationType === '15-day wise') {
      schedule = this.generate15DaySchedule(loanAmount, totalInterest, tenure, tenureType, loanDate);
    } else if (interestCalculationType === 'daywise') {
      schedule = this.generateDailySchedule(loanAmount, totalInterest, tenureInDays, loanDate);
    }
    
    return {
      totalPrincipal: loanAmount,
      totalInterest: totalInterest,
      totalAmount: loanAmount + totalInterest,
      schedule
    };
  }
  
  calculateInterest(principal, rate, tenure, tenureType, interestType, calculationType) {
    const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;
    
    if (interestType === 'simple') {
      if (calculationType === 'daywise') {
        return (principal * rate * tenureInDays) / (100 * 365);
      } else if (calculationType === '15-day wise') {
        const periods = tenureType === 'months' ? tenure * 2 : Math.ceil(tenureInDays / 15);
        return (principal * rate * periods) / 100;
      } else if (calculationType === 'monthly') {
        const months = tenureType === 'months' ? tenure : Math.ceil(tenureInDays / 30);
        return (principal * rate * months) / 100;
      }
    } else if (interestType === 'compound') {
      if (calculationType === 'monthly') {
        const months = tenureType === 'months' ? tenure : Math.ceil(tenureInDays / 30);
        const amount = principal * Math.pow(1 + rate / 100, months);
        return amount - principal;
      } else if (calculationType === '15-day wise') {
        const periods = tenureType === 'months' ? tenure * 2 : Math.ceil(tenureInDays / 15);
        const amount = principal * Math.pow(1 + rate / 100, periods);
        return amount - principal;
      } else if (calculationType === 'daywise') {
        const amount = principal * Math.pow(1 + rate / (100 * 365), tenureInDays);
        return amount - principal;
      }
    }
    
    return 0;
  }
  
  generateMonthlySchedule(principal, totalInterest, tenure, loanDate) {
    const schedule = [];
    const principalPerMonth = principal / tenure;
    const interestPerMonth = totalInterest / tenure;
    const startDate = loanDate.toDate ? loanDate.toDate() : new Date(loanDate);
    
    for (let i = 0; i < tenure; i++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i + 1);
      
      schedule.push({
        dueDate,
        principalAmount: principalPerMonth,
        interestAmount: interestPerMonth,
        totalAmount: principalPerMonth + interestPerMonth
      });
    }
    
    return schedule;
  }
  
  generate15DaySchedule(principal, totalInterest, tenure, tenureType, loanDate) {
    const periods = tenureType === 'months' ? tenure * 2 : Math.ceil(tenure / 15);
    const schedule = [];
    const principalPerPeriod = principal / periods;
    const interestPerPeriod = totalInterest / periods;
    const startDate = loanDate.toDate ? loanDate.toDate() : new Date(loanDate);
    
    for (let i = 0; i < periods; i++) {
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + (i + 1) * 15);
      
      schedule.push({
        dueDate,
        principalAmount: principalPerPeriod,
        interestAmount: interestPerPeriod,
        totalAmount: principalPerPeriod + interestPerPeriod
      });
    }
    
    return schedule;
  }
  
  generateDailySchedule(principal, totalInterest, tenureInDays, loanDate) {
    const schedule = [];
    const principalPerDay = principal / tenureInDays;
    const interestPerDay = totalInterest / tenureInDays;
    const startDate = loanDate.toDate ? loanDate.toDate() : new Date(loanDate);
    
    for (let i = 0; i < tenureInDays; i++) {
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + i + 1);
      
      schedule.push({
        dueDate,
        principalAmount: principalPerDay,
        interestAmount: interestPerDay,
        totalAmount: principalPerDay + interestPerDay
      });
    }
    
    return schedule;
  }
}

const interestService = new InterestCalculationService();

/**
 * Generate UUID for payment schedule IDs
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Check if a payment schedule exists for a loan
 */
async function hasPaymentSchedule(loanId) {
  const snapshot = await db.collection('paymentSchedules')
    .where('loanId', '==', loanId)
    .where('isActive', '==', true)
    .limit(1)
    .get();
  
  return !snapshot.empty;
}

/**
 * Generate and save payment schedule for a loan
 */
async function generateScheduleForLoan(loan) {
  try {
    // Generate schedule using InterestCalculationService
    const generatedSchedule = interestService.generatePaymentSchedule(loan);
    
    // Create PaymentSchedule document
    const scheduleId = generateUUID();
    const now = admin.firestore.Timestamp.now();
    
    const paymentSchedule = {
      id: scheduleId,
      loanId: loan.id,
      tenantId: loan.tenantId,
      version: 1,
      totalPrincipal: generatedSchedule.totalPrincipal,
      totalInterest: generatedSchedule.totalInterest,
      totalAmount: generatedSchedule.totalAmount,
      schedule: generatedSchedule.schedule.map((item, index) => ({
        installmentNumber: index + 1,
        dueDate: admin.firestore.Timestamp.fromDate(item.dueDate),
        principalAmount: item.principalAmount,
        interestAmount: item.interestAmount,
        totalAmount: item.totalAmount,
        isPaid: false,
        isPartiallyPaid: false,
        paidAmount: 0,
        principalPaid: 0,
        interestPaid: 0,
        transactionIds: [],
        isOverdue: false,
        daysOverdue: 0
      })),
      createdAt: now,
      updatedAt: now,
      isActive: true
    };
    
    // Save to Firestore
    await db.collection('paymentSchedules').doc(scheduleId).set(paymentSchedule);
    
    return paymentSchedule;
  } catch (error) {
    throw new Error(`Failed to generate schedule: ${error.message}`);
  }
}

/**
 * Update loan with status and cached totals
 */
async function updateLoanFields(loanId) {
  try {
    const updateData = {
      status: 'active',
      totalPaid: 0,
      principalPaid: 0,
      interestPaid: 0,
      updatedAt: admin.firestore.Timestamp.now()
    };
    
    await db.collection('loans').doc(loanId).update(updateData);
  } catch (error) {
    throw new Error(`Failed to update loan fields: ${error.message}`);
  }
}

/**
 * Main migration function
 */
async function migrateLoans() {
  console.log('🚀 Starting loan migration...\n');
  
  let processedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  const errors = [];
  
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
        // Check if loan already has a payment schedule
        const hasSchedule = await hasPaymentSchedule(loan.id);
        
        if (hasSchedule) {
          console.log(`⏭️  Skipping loan ${loan.id} (already has payment schedule)`);
          skippedCount++;
          continue;
        }
        
        // Check if loan already has status field
        if (loan.status) {
          console.log(`⏭️  Skipping loan ${loan.id} (already migrated)`);
          skippedCount++;
          continue;
        }
        
        console.log(`🔄 Processing loan ${loan.id}...`);
        
        // Generate payment schedule
        const schedule = await generateScheduleForLoan(loan);
        console.log(`   ✓ Generated payment schedule with ${schedule.schedule.length} installments`);
        
        // Update loan fields
        await updateLoanFields(loan.id);
        console.log(`   ✓ Updated loan with status and cached totals`);
        
        processedCount++;
        console.log(`✅ Successfully migrated loan ${loan.id}\n`);
        
      } catch (error) {
        errorCount++;
        const errorMsg = `Failed to migrate loan ${loan.id}: ${error.message}`;
        console.error(`❌ ${errorMsg}\n`);
        errors.push({ loanId: loan.id, error: error.message });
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
    
    if (errors.length > 0) {
      console.log('\n❌ Errors encountered:');
      errors.forEach(({ loanId, error }) => {
        console.log(`   - Loan ${loanId}: ${error}`);
      });
    }
    
    if (errorCount > 0) {
      console.log('\n⚠️  Migration completed with errors. Please review and fix manually.');
      process.exit(1);
    } else {
      console.log('\n🎉 Migration completed successfully!');
    }
    
  } catch (error) {
    console.error('❌ Fatal error during migration:', error);
    process.exit(1);
  }
}

// Run migration
migrateLoans()
  .then(() => {
    console.log('\n✅ Migration script finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration script failed:', error);
    process.exit(1);
  });
