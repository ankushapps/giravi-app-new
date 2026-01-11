#!/usr/bin/env node

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Initialize Firebase Admin SDK for emulator
process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';

admin.initializeApp({
  projectId: 'giravi-dev'
});

const db = admin.firestore();
const auth = admin.auth();

async function seedFirestore() {
  console.log('🌱 Seeding Firestore with sample data...');
  
  try {
    const seedData = JSON.parse(
      fs.readFileSync(path.join(__dirname, 'firestore-seed.json'), 'utf8')
    );

    // Seed customers
    if (seedData.customers) {
      console.log('📝 Seeding customers...');
      for (const [customerId, customerData] of Object.entries(seedData.customers)) {
        // Convert timestamp objects to Firestore Timestamps
        if (customerData.createdAt && customerData.createdAt._seconds) {
          customerData.createdAt = admin.firestore.Timestamp.fromMillis(
            customerData.createdAt._seconds * 1000
          );
        }
        if (customerData.updatedAt && customerData.updatedAt._seconds) {
          customerData.updatedAt = admin.firestore.Timestamp.fromMillis(
            customerData.updatedAt._seconds * 1000
          );
        }
        
        await db.collection('customers').doc(customerId).set(customerData);
        console.log(`  ✅ Created customer: ${customerData.firstName} ${customerData.lastName}`);
      }
    }

    // Seed loans
    if (seedData.loans) {
      console.log('💰 Seeding loans...');
      for (const [loanId, loanData] of Object.entries(seedData.loans)) {
        // Convert timestamp objects to Firestore Timestamps
        if (loanData.loanDate && loanData.loanDate._seconds) {
          loanData.loanDate = admin.firestore.Timestamp.fromMillis(
            loanData.loanDate._seconds * 1000
          );
        }
        if (loanData.createdAt && loanData.createdAt._seconds) {
          loanData.createdAt = admin.firestore.Timestamp.fromMillis(
            loanData.createdAt._seconds * 1000
          );
        }
        if (loanData.updatedAt && loanData.updatedAt._seconds) {
          loanData.updatedAt = admin.firestore.Timestamp.fromMillis(
            loanData.updatedAt._seconds * 1000
          );
        }
        
        // Convert transaction timestamps
        if (loanData.transactions) {
          loanData.transactions = loanData.transactions.map(transaction => {
            if (transaction.date && transaction.date._seconds) {
              transaction.date = admin.firestore.Timestamp.fromMillis(
                transaction.date._seconds * 1000
              );
            }
            return transaction;
          });
        }
        
        await db.collection('loans').doc(loanId).set(loanData);
        console.log(`  ✅ Created loan: ${loanId} for customer ${loanData.customerId}`);
      }
    }

    console.log('✅ Firestore seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding Firestore:', error);
    process.exit(1);
  }
}

async function seedAuth() {
  console.log('🔐 Seeding Firebase Auth with test users...');
  
  try {
    const authData = JSON.parse(
      fs.readFileSync(path.join(__dirname, 'auth-seed.json'), 'utf8')
    );

    if (authData.users) {
      for (const userData of authData.users) {
        try {
          // Create user with custom claims
          const userRecord = await auth.createUser({
            uid: userData.localId,
            email: userData.email,
            emailVerified: userData.emailVerified,
            displayName: userData.displayName,
            photoURL: userData.photoUrl,
            password: 'password123' // Default password for testing
          });

          // Set custom claims if they exist
          if (userData.customClaims) {
            await auth.setCustomUserClaims(userRecord.uid, userData.customClaims);
          }

          console.log(`  ✅ Created user: ${userData.email} (${userData.displayName})`);
        } catch (error) {
          if (error.code === 'auth/uid-already-exists') {
            console.log(`  ⚠️  User already exists: ${userData.email}`);
            // Update custom claims for existing user
            if (userData.customClaims) {
              await auth.setCustomUserClaims(userData.localId, userData.customClaims);
              console.log(`  ✅ Updated custom claims for: ${userData.email}`);
            }
          } else {
            console.error(`  ❌ Error creating user ${userData.email}:`, error.message);
          }
        }
      }
    }

    console.log('✅ Auth seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding Auth:', error);
    process.exit(1);
  }
}

async function main() {
  console.log('🚀 Starting Giravi emulator data seeding...');
  console.log('📍 Using emulator endpoints:');
  console.log(`   Firestore: ${process.env.FIRESTORE_EMULATOR_HOST}`);
  console.log(`   Auth: ${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
  console.log('');

  try {
    await seedAuth();
    console.log('');
    await seedFirestore();
    console.log('');
    console.log('🎉 All seeding completed successfully!');
    console.log('');
    console.log('📋 Test Accounts:');
    console.log('   business1@giravi.com (password: password123) - Tenant 1');
    console.log('   business2@giravi.com (password: password123) - Tenant 2');
    console.log('   admin@giravi.com (password: password123) - Admin');
    console.log('');
    console.log('🔗 Emulator UI: http://localhost:4000');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run the seeding script
if (require.main === module) {
  main();
}