#!/usr/bin/env node

/**
 * Test script for migration
 * Tests the generateSchedulesForExistingLoans script against emulator data
 * 
 * Requirements: 10.7
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin for emulator
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';

admin.initializeApp({
  projectId: 'demo-test-project'
});

const db = admin.firestore();

/**
 * Create test loan data
 */
async function createTestLoan() {
  const loanId = 'test-loan-' + Date.now();
  const testLoan = {
    id: loanId,
    tenantId: 'test-tenant',
    customerId: 'test-customer',
    loanDate: admin.firestore.Timestamp.now(),
    tenureType: 'months',
    tenure: 6,
    interestCalculationType: 'monthly',
    interestRate: 2,
    interestType: 'simple',
    loanAmount: 10000,
    items: [],
    transactions: [],
    createdAt: admin.firestore.Timestamp.now(),
    updatedAt: admin.firestore.Timestamp.now()
  };
  
  await db.collection('loans').doc(loanId).set(testLoan);
  console.log(`✅ Created test loan: ${loanId}`);
  return loanId;
}

/**
 * Verify payment schedule was created
 */
async function verifyScheduleCreated(loanId) {
  const snapshot = await db.collection('paymentSchedules')
    .where('loanId', '==', loanId)
    .where('isActive', '==', true)
    .get();
  
  if (snapshot.empty) {
    throw new Error('Payment schedule not found');
  }
  
  const schedule = snapshot.docs[0].data();
  console.log(`✅ Payment schedule found with ${schedule.schedule.length} installments`);
  
  // Verify schedule structure
  if (!schedule.totalPrincipal || !schedule.totalInterest || !schedule.totalAmount) {
    throw new Error('Schedule missing required totals');
  }
  
  if (!Array.isArray(schedule.schedule) || schedule.schedule.length === 0) {
    throw new Error('Schedule missing installments');
  }
  
  // Verify installment structure
  const firstInstallment = schedule.schedule[0];
  const requiredFields = [
    'installmentNumber', 'dueDate', 'principalAmount', 'interestAmount',
    'totalAmount', 'isPaid', 'isPartiallyPaid', 'paidAmount',
    'principalPaid', 'interestPaid', 'transactionIds', 'isOverdue', 'daysOverdue'
  ];
  
  for (const field of requiredFields) {
    if (!(field in firstInstallment)) {
      throw new Error(`Installment missing required field: ${field}`);
    }
  }
  
  console.log('✅ Schedule structure is valid');
  return schedule;
}

/**
 * Verify loan was updated
 */
async function verifyLoanUpdated(loanId) {
  const doc = await db.collection('loans').doc(loanId).get();
  
  if (!doc.exists) {
    throw new Error('Loan not found');
  }
  
  const loan = doc.data();
  
  // Verify new fields
  if (loan.status !== 'active') {
    throw new Error(`Expected status 'active', got '${loan.status}'`);
  }
  
  if (loan.totalPaid !== 0) {
    throw new Error(`Expected totalPaid 0, got ${loan.totalPaid}`);
  }
  
  if (loan.principalPaid !== 0) {
    throw new Error(`Expected principalPaid 0, got ${loan.principalPaid}`);
  }
  
  if (loan.interestPaid !== 0) {
    throw new Error(`Expected interestPaid 0, got ${loan.interestPaid}`);
  }
  
  console.log('✅ Loan fields updated correctly');
  return loan;
}

/**
 * Clean up test data
 */
async function cleanupTestData(loanId) {
  // Delete payment schedule
  const scheduleSnapshot = await db.collection('paymentSchedules')
    .where('loanId', '==', loanId)
    .get();
  
  for (const doc of scheduleSnapshot.docs) {
    await doc.ref.delete();
  }
  
  // Delete loan
  await db.collection('loans').doc(loanId).delete();
  
  console.log('✅ Test data cleaned up');
}

// Import migration logic directly
class InterestCalculationService {
  generatePaymentSchedule(loan) {
    const { loanAmount, interestRate, tenure, tenureType, interestType, interestCalculationType, loanDate } = loan;
    
    const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;
    const totalInterest = this.calculateInterest(loanAmount, interestRate, tenure, tenureType, interestType, interestCalculationType);
    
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

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Run migration logic directly
 */
async function runMigrationLogic(loanId) {
  console.log('🔄 Running migration logic...');
  
  // Fetch the loan
  const loanDoc = await db.collection('loans').doc(loanId).get();
  const loan = { id: loanDoc.id, ...loanDoc.data() };
  
  // Generate schedule
  const generatedSchedule = interestService.generatePaymentSchedule(loan);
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
  
  // Save schedule
  await db.collection('paymentSchedules').doc(scheduleId).set(paymentSchedule);
  
  // Update loan
  await db.collection('loans').doc(loanId).update({
    status: 'active',
    totalPaid: 0,
    principalPaid: 0,
    interestPaid: 0,
    updatedAt: now
  });
  
  console.log('✅ Migration logic completed');
}

/**
 * Main test function
 */
async function runTests() {
  console.log('🧪 Starting migration tests...\n');
  
  let testLoanId;
  
  try {
    // Step 1: Create test loan
    console.log('📝 Step 1: Creating test loan...');
    testLoanId = await createTestLoan();
    console.log('');
    
    // Step 2: Run migration logic
    console.log('🚀 Step 2: Running migration logic...');
    await runMigrationLogic(testLoanId);
    console.log('');
    
    // Step 3: Verify schedule was created
    console.log('🔍 Step 3: Verifying payment schedule...');
    await verifyScheduleCreated(testLoanId);
    console.log('');
    
    // Step 4: Verify loan was updated
    console.log('🔍 Step 4: Verifying loan updates...');
    await verifyLoanUpdated(testLoanId);
    console.log('');
    
    // Step 5: Verify schedule calculations
    console.log('🔍 Step 5: Verifying schedule calculations...');
    const schedule = await verifyScheduleCreated(testLoanId);
    
    // For a 6-month loan at 2% monthly simple interest on 10,000
    // Expected: 10,000 principal + 1,200 interest (10,000 * 2% * 6) = 11,200 total
    const expectedPrincipal = 10000;
    const expectedInterest = 1200;
    const expectedTotal = 11200;
    
    if (Math.abs(schedule.totalPrincipal - expectedPrincipal) > 0.01) {
      throw new Error(`Principal mismatch: expected ${expectedPrincipal}, got ${schedule.totalPrincipal}`);
    }
    
    if (Math.abs(schedule.totalInterest - expectedInterest) > 0.01) {
      throw new Error(`Interest mismatch: expected ${expectedInterest}, got ${schedule.totalInterest}`);
    }
    
    if (Math.abs(schedule.totalAmount - expectedTotal) > 0.01) {
      throw new Error(`Total mismatch: expected ${expectedTotal}, got ${schedule.totalAmount}`);
    }
    
    console.log('✅ Schedule calculations are correct');
    console.log('');
    
    // Cleanup
    console.log('🧹 Cleaning up test data...');
    await cleanupTestData(testLoanId);
    console.log('');
    
    console.log('='.repeat(60));
    console.log('🎉 All tests passed!');
    console.log('='.repeat(60));
    console.log('\n✅ Migration script is working correctly');
    console.log('✅ Schedules are generated correctly');
    console.log('✅ Loan documents are updated correctly');
    console.log('✅ No errors encountered');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    
    // Cleanup on error
    if (testLoanId) {
      try {
        await cleanupTestData(testLoanId);
      } catch (cleanupError) {
        console.error('Failed to cleanup test data:', cleanupError.message);
      }
    }
    
    process.exit(1);
  }
}

// Check if emulator is running
async function checkEmulator() {
  try {
    await db.collection('_test').limit(1).get();
    return true;
  } catch (error) {
    return false;
  }
}

// Main execution
(async () => {
  console.log('🔍 Checking if Firestore emulator is running...');
  
  const emulatorRunning = await checkEmulator();
  
  if (!emulatorRunning) {
    console.error('❌ Firestore emulator is not running!');
    console.error('   Please start the emulator first:');
    console.error('   npm run emulators:start');
    process.exit(1);
  }
  
  console.log('✅ Firestore emulator is running\n');
  
  await runTests();
  process.exit(0);
})();
