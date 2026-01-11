# 🚀 Quick Debug Steps

## 1. Deploy Updated Functions
```bash
# From project root
cd apps/functions
npm run build
firebase deploy --only functions --project giravi-prod
```

## 2. Test Debug Endpoint
```bash
# Get your auth token from browser dev tools (Application > Local Storage > firebase:authUser)
# Or from Network tab in any authenticated request

curl -X POST https://us-central1-giravi-prod.cloudfunctions.net/api/v1/customers/debug \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

## 3. Test Actual Customer Creation
```bash
curl -X POST https://us-central1-giravi-prod.cloudfunctions.net/api/v1/customers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Test",
    "lastName": "User", 
    "address": "123 Test Street, Test City, Test State",
    "mobile": "9876543210",
    "email": "test@example.com"
  }'
```

## 4. Check Function Logs
```bash
firebase functions:log --project giravi-prod
```

## 5. Local Testing (Alternative)
```bash
# Start emulators
npm run emulators:start

# Update .env.local
VITE_USE_FIREBASE_EMULATOR=true

# Test locally
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers/debug \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

## What to Look For

### In Function Logs:
- "=== CREATE CUSTOMER DEBUG ===" 
- Request body content
- Validation results
- Any error messages

### In Response:
- Success/error status
- Detailed error messages
- Validation failure details

## Common Fixes

### If Mobile Validation Fails:
- Use format: "9876543210" (10 digits)
- Or: "+1234567890" (with country code)

### If Address Validation Fails:
- Ensure address is at least 10 characters
- Use: "123 Test Street, Test City"

### If Auth Fails:
- Check token is valid
- Verify user is logged in
- Check token format: "Bearer <token>"