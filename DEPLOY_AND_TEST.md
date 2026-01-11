# Deploy and Test Giravi Backend API

## 🚀 Deployment Steps

### 1. Pre-deployment Check
Before deploying, ensure everything is ready:

```bash
# Build the project
cd apps/functions
npm run build

# Run tests
npm run test

# Lint code
npm run lint
```

### 2. Deploy to Firebase
Deploy the functions to your `giravi-dev` project:

```bash
# From project root
firebase deploy --only functions

# Or deploy everything (functions + rules)
firebase deploy
```

### 3. Get Your API URL
After deployment, Firebase will provide your function URL. It will look like:
```
https://us-central1-giravi-dev.cloudfunctions.net/api
```

## 🧪 Testing the Deployed API

### Test Unprotected Endpoints

#### Health Check
```bash
curl https://us-central1-giravi-dev.cloudfunctions.net/api/health
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "service": "giravi-backend-api",
    "version": "1.0.0",
    "features": {
      "multiTenant": true,
      "fileUpload": true,
      "interestCalculation": true,
      "documentManagement": true
    }
  }
}
```

#### API Information
```bash
curl https://us-central1-giravi-dev.cloudfunctions.net/api/test
```

### Test Protected Endpoints (Require Authentication)

#### 1. Create a Test User in Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your `giravi-dev` project
3. Go to Authentication → Users
4. Click "Add user"
5. Create a test user (e.g., test@example.com)

#### 2. Get Firebase ID Token
You'll need to get a Firebase ID token. For testing, you can:

**Option A: Use Firebase Auth REST API**
```bash
# Replace YOUR_API_KEY with your Firebase Web API Key
curl -X POST \
  'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=YOUR_API_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "test@example.com",
    "password": "your-password",
    "returnSecureToken": true
  }'
```

**Option B: Use Firebase SDK in a test script**
Create a simple Node.js script to get the token.

#### 3. Test Protected Endpoints
Once you have the ID token, test the protected endpoints:

```bash
# Replace YOUR_ID_TOKEN with the actual token
export TOKEN="YOUR_ID_TOKEN"

# Test customer creation
curl -X POST \
  https://us-central1-giravi-dev.cloudfunctions.net/api/v1/customers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "phone": "1234567890",
    "address": "123 Main St",
    "email": "john@example.com"
  }'

# Test customer listing
curl -X GET \
  https://us-central1-giravi-dev.cloudfunctions.net/api/v1/customers \
  -H "Authorization: Bearer $TOKEN"
```

## 🔧 Firebase Console Configuration

### Enable Required Services
Make sure these services are enabled in your Firebase Console:

#### 1. Authentication
- Go to Authentication → Sign-in method
- Enable Email/Password provider
- Create test users in Users tab

#### 2. Firestore Database
- Go to Firestore Database
- Create database in test mode
- The API will automatically create collections when needed

#### 3. Storage
- Go to Storage
- Initialize storage
- The API will create tenant-based folders automatically

### 4. Security Rules
Deploy the security rules:

```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Storage rules  
firebase deploy --only storage
```

## 📊 Monitoring and Logs

### View Function Logs
```bash
# View all logs
firebase functions:log

# View logs for specific function
firebase functions:log --only api

# Follow logs in real-time
firebase functions:log --only api --follow
```

### Firebase Console Monitoring
1. Go to Firebase Console → Functions
2. Click on your `api` function
3. View metrics, logs, and performance data

## 🧪 Complete Test Script

Create a test script to verify all functionality:

```bash
#!/bin/bash

API_URL="https://us-central1-giravi-dev.cloudfunctions.net/api"
TOKEN="YOUR_ID_TOKEN_HERE"

echo "🧪 Testing Giravi Backend API"
echo "=============================="

# Test health endpoint
echo "1. Testing health endpoint..."
curl -s "$API_URL/health" | jq .

# Test info endpoint
echo "2. Testing info endpoint..."
curl -s "$API_URL/test" | jq .

# Test protected endpoint without auth (should fail)
echo "3. Testing protected endpoint without auth..."
curl -s "$API_URL/v1/customers" | jq .

# Test customer creation with auth
echo "4. Testing customer creation..."
CUSTOMER_RESPONSE=$(curl -s -X POST \
  "$API_URL/v1/customers" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Customer",
    "phone": "1234567890",
    "address": "123 Test St",
    "email": "test@example.com"
  }')

echo $CUSTOMER_RESPONSE | jq .

# Extract customer ID for further tests
CUSTOMER_ID=$(echo $CUSTOMER_RESPONSE | jq -r '.data.customer.id')

# Test customer retrieval
echo "5. Testing customer retrieval..."
curl -s "$API_URL/v1/customers/$CUSTOMER_ID" \
  -H "Authorization: Bearer $TOKEN" | jq .

# Test loan creation
echo "6. Testing loan creation..."
curl -s -X POST \
  "$API_URL/v1/loans" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"customerId\": \"$CUSTOMER_ID\",
    \"loanAmount\": 10000,
    \"interestRate\": 12,
    \"tenure\": 12,
    \"interestCalculationType\": \"reducing\",
    \"items\": [
      {
        \"name\": \"Gold Ring\",
        \"description\": \"22k gold ring\",
        \"loanAmount\": 10000
      }
    ]
  }" | jq .

echo "✅ API testing complete!"
```

## 🚨 Troubleshooting

### Common Issues

#### "Function not found" error
- Ensure deployment was successful
- Check function name in Firebase Console
- Verify the URL format

#### "CORS" errors
- CORS is configured in the API
- Ensure you're using the correct headers

#### "Authentication required" errors
- Verify your ID token is valid and not expired
- Check the Authorization header format: `Bearer <token>`

#### "Permission denied" errors
- Ensure Firestore and Storage rules are deployed
- Check that the user has proper permissions

### Debug Commands
```bash
# Check deployment status
firebase functions:list

# View function configuration
firebase functions:config:get

# Test function locally
firebase functions:shell
```

## 🎯 Next Steps

After successful deployment and testing:

1. **Mobile App Integration**: Use the API endpoints in your mobile app
2. **Production Deployment**: Deploy to `giravi-prod` when ready
3. **Monitoring Setup**: Set up alerts and monitoring
4. **Performance Optimization**: Monitor and optimize based on usage
5. **Security Review**: Regular security audits and updates

## 📞 Support

If you encounter issues:
1. Check the function logs: `firebase functions:log`
2. Verify Firebase Console configuration
3. Test with the provided curl commands
4. Check the troubleshooting section above

---

**Ready for Production**: ✅  
**API URL**: `https://us-central1-giravi-dev.cloudfunctions.net/api`  
**Documentation**: See `EXAMPLE_REQUESTS.md` for detailed API usage