# 🚀 Deployment Checklist

## Pre-Deployment ✅

- [x] Firebase projects created (`giravi-dev`, `giravi-prod`)
- [x] Firebase CLI authenticated (`firebase login`)
- [x] Active project set (`firebase use giravi-dev`)
- [ ] Code built successfully (`npm run build`)
- [ ] Tests passing (`npm run test`)
- [ ] Linting clean (`npm run lint`)

## Firebase Console Setup ✅

### Authentication
- [ ] Go to Firebase Console → Authentication
- [ ] Enable Email/Password sign-in method
- [ ] Create test user for testing

### Firestore Database
- [ ] Go to Firestore Database
- [ ] Create database (start in test mode for dev)
- [ ] Database will auto-create collections on first use

### Storage
- [ ] Go to Storage
- [ ] Initialize storage bucket
- [ ] Bucket will auto-create folders on first upload

## Deployment Commands 🚀

```bash
# 1. Build and test
cd apps/functions
npm run build
npm run test
npm run lint

# 2. Deploy functions
cd ../..
firebase deploy --only functions

# 3. Deploy security rules (optional, but recommended)
firebase deploy --only firestore:rules,storage

# 4. Get your API URL (will be shown after deployment)
# Format: https://us-central1-giravi-dev.cloudfunctions.net/api
```

## Post-Deployment Testing 🧪

### 1. Test Unprotected Endpoints
```bash
# Replace with your actual API URL
API_URL="https://us-central1-giravi-dev.cloudfunctions.net/api"

# Health check
curl "$API_URL/health"

# API info
curl "$API_URL/test"
```

### 2. Get Firebase ID Token
You need a Firebase ID token to test protected endpoints:

**Option A: Firebase Console**
1. Go to Firebase Console → Authentication → Users
2. Create a test user
3. Use Firebase Auth REST API to get token

**Option B: Use provided test script**
```bash
# Make script executable
chmod +x scripts/test-api.sh

# Run basic tests (no auth)
./scripts/test-api.sh "YOUR_API_URL"

# Run full tests with auth
./scripts/test-api.sh "YOUR_API_URL" "YOUR_ID_TOKEN"
```

### 3. Test Protected Endpoints
```bash
# Set your token
export TOKEN="your-firebase-id-token"

# Test customer creation
curl -X POST "$API_URL/v1/customers" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Customer",
    "phone": "1234567890",
    "address": "123 Test St",
    "email": "test@example.com"
  }'
```

## Verification Steps ✅

- [ ] Health endpoint returns 200
- [ ] Test endpoint shows API information
- [ ] Protected endpoints require authentication (401 without token)
- [ ] Customer creation works with valid token
- [ ] Loan creation works with valid token
- [ ] Transaction creation works with valid token
- [ ] Multi-tenant isolation working (users only see their data)
- [ ] File uploads working (if testing with files)
- [ ] Interest calculations working
- [ ] Error handling working (try invalid requests)

## Monitoring Setup 📊

### Firebase Console
- [ ] Go to Functions → api function
- [ ] Check metrics and logs
- [ ] Set up alerts if needed

### Command Line Monitoring
```bash
# View logs
firebase functions:log --only api

# Follow logs in real-time
firebase functions:log --only api --follow
```

## Production Deployment 🏭

When ready for production:

```bash
# Switch to production project
firebase use giravi-prod

# Deploy to production
firebase deploy --only functions

# Update security rules for production
firebase deploy --only firestore:rules,storage
```

## Security Checklist 🔐

- [ ] Firestore security rules deployed
- [ ] Storage security rules deployed
- [ ] Authentication required for all protected endpoints
- [ ] Multi-tenant isolation verified
- [ ] No sensitive data in logs
- [ ] CORS properly configured
- [ ] File upload limits enforced

## Performance Checklist ⚡

- [ ] Function cold start time acceptable
- [ ] Database queries optimized
- [ ] File upload size limits set
- [ ] Error handling doesn't leak sensitive info
- [ ] Logging level appropriate for environment

## Documentation ✅

- [ ] API endpoints documented
- [ ] Authentication flow documented
- [ ] Error codes documented
- [ ] Mobile app integration guide ready

## Rollback Plan 🔄

If issues occur:
```bash
# View previous deployments
firebase functions:list

# Rollback if needed (manual process)
# Redeploy previous version from git
```

## Success Criteria 🎯

✅ **Deployment Successful When:**
- Health endpoint returns 200
- All protected endpoints require authentication
- Customer, loan, and transaction operations work
- Multi-tenant isolation verified
- File uploads work (if applicable)
- Interest calculations work
- Error handling works properly
- Logs show proper tenant context

## Next Steps 🚀

After successful deployment:
1. **Mobile App Integration**: Update mobile app with API URL
2. **Monitoring**: Set up alerts and monitoring
3. **Performance Testing**: Load test the API
4. **Security Audit**: Review security configuration
5. **Documentation**: Update mobile app documentation
6. **Production Deployment**: Deploy to `giravi-prod` when ready

---

**Deployment Status**: 🟡 Ready to Deploy  
**Environment**: Development (`giravi-dev`)  
**API Version**: 1.0.0