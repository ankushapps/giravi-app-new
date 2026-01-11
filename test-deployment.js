// Quick test script for deployed API
const https = require('https');

const API_URL = 'https://us-central1-giravi-dev.cloudfunctions.net/api';

function testEndpoint(path, callback) {
  const url = `${API_URL}${path}`;
  console.log(`\n🧪 Testing: ${url}`);
  
  https.get(url, (res) => {
    let data = '';
    
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log(`✅ Status: ${res.statusCode}`);
      try {
        const json = JSON.parse(data);
        console.log('📄 Response:', JSON.stringify(json, null, 2));
      } catch (e) {
        console.log('📄 Response:', data);
      }
      if (callback) callback();
    });
  }).on('error', (err) => {
    console.log(`❌ Error: ${err.message}`);
    if (callback) callback();
  });
}

console.log('🚀 Testing Giravi Backend API Deployment');
console.log('=========================================');

// Test health endpoint
testEndpoint('/health', () => {
  // Test info endpoint
  testEndpoint('/test', () => {
    // Test protected endpoint (should return 401)
    testEndpoint('/v1/customers', () => {
      console.log('\n🎉 Basic API tests complete!');
      console.log('\n📋 Next Steps:');
      console.log('1. Set up Firebase Authentication users');
      console.log('2. Get Firebase ID tokens for testing protected endpoints');
      console.log('3. Test customer, loan, and transaction operations');
      console.log('4. Integrate with your mobile application');
      console.log('\n📖 See DEPLOY_AND_TEST.md for detailed testing instructions');
    });
  });
});