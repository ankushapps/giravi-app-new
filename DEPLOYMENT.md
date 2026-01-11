# Giravi Backend API - Deployment Guide

This guide covers the deployment of the complete Giravi Backend API with multi-tenant architecture, authentication, and file upload capabilities.

## 🏗️ Architecture Overview

The Giravi Backend API is built as a Firebase Cloud Function with the following components:

- **Express.js Server**: RESTful API with comprehensive middleware
- **Firebase Authentication**: JWT token-based authentication with tenant isolation
- **Firestore Database**: Multi-tenant data storage with automatic isolation
- **Cloud Storage**: Tenant-based file organization for documents and images
- **Interest Calculation Service**: Multiple calculation types with payment scheduling
- **Comprehensive Logging**: Structured logging with tenant context
- **Error Handling**: Global error handling with detailed error responses

## 🚀 Pre-deployment Checklist

### 1. Firebase Project Setup
- [ ] Firebase project created
- [ ] Firebase CLI installed and authenticated
- [ ] Project configured in `.firebaserc`
- [ ] Firebase services enabled:
  - [ ] Authentication
  - [ ] Firestore Database
  - [ ] Cloud Storage
  - [ ] Cloud Functions

### 2. Environment Configuration
- [ ] Node.js 18+ installed
- [ ] Firebase Admin SDK credentials configured
- [ ] Project ID set in Firebase configuration
- [ ] Storage bucket configured

### 3. Code Quality
- [ ] All tests passing (`npm run test:all`)
- [ ] Linting passes (`npm run lint`)
- [ ] TypeScript compilation successful (`npm run build`)
- [ ] Integration verification passes (`npm run verify`)

## 📦 Deployment Steps

### 1. Install Dependencies
```bash
# Install root dependencies
npm install

# Install function dependencies
cd apps/functions
npm install
```

### 2. Build and Test
```bash
# From apps/functions directory
npm run build
npm run test:all
npm run lint
```

### 3. Verify Integration
```bash
# Run integration verification
npm run verify
```

### 4. Deploy to Firebase
```bash
# From project root
firebase deploy --only functions

# Or deploy everything (functions, firestore rules, storage rules)
firebase deploy
```

### 5. Post-deployment Verification
```bash
# Verify deployment
cd apps/functions
npm run verify:integration

# Test endpoints
curl https://your-region-your-project.cloudfunctions.net/api/health
curl https://your-region-your-project.cloudfunctions.net/api/test
```

## 🔧 Configuration

### Firebase Configuration
The deployment uses the following Firebase services:

```json
{
  "functions": {
    "source": "apps/functions",
    "runtime": "nodejs18"
  },
  "firestore": {
    "rules": "infra/firestore.rules",
    "indexes": "infra/firestore.indexes.json"
  },
  "storage": {
    "rules": "infra/storage.rules"
  },
  "emulators": {
    "functions": {
      "port": 5001
    },
    "firestore": {
      "port": 8080
    },
    "storage": {
      "port": 9199
    },
    "auth": {
      "port": 9099
    },
    "ui": {
      "enabled": true,
      "port": 4000
    }
  }
}
```

### Environment Variables
The following environment variables are automatically configured by Firebase:

- `GOOGLE_APPLICATION_CREDENTIALS`: Firebase Admin SDK credentials
- `GCLOUD_PROJECT`: Firebase project ID
- `FIREBASE_CONFIG`: Firebase configuration object

## 🔐 Security Configuration

### Firestore Security Rules
Multi-tenant security rules are configured in `infra/firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Multi-tenant isolation - users can only access their own tenant data
    match /customers/{customerId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    
    match /loans/{loanId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    
    match /transactions/{transactionId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
  }
}
```

### Cloud Storage Security Rules
Tenant-based file access rules are configured in `infra/storage.rules`:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Tenant-based file access
    match /customers/{tenantId}/{customerId}/{fileName} {
      allow read, write: if request.auth != null && 
                        request.auth.uid == tenantId;
    }
    
    match /loans/{tenantId}/{loanId}/{fileName} {
      allow read, write: if request.auth != null && 
                        request.auth.uid == tenantId;
    }
  }
}
```

## 📊 API Endpoints

### Unprotected Endpoints
- `GET /health` - Service health check
- `GET /test` - API information and connectivity test

### Protected Endpoints (Require Authentication)
All `/v1/*` endpoints require Firebase Authentication with `Authorization: Bearer <token>` header.

#### Customer Management
- `POST /v1/customers` - Create customer with optional document uploads
- `GET /v1/customers` - List all customers for authenticated tenant
- `GET /v1/customers/:id` - Get specific customer
- `PUT /v1/customers/:id/documents` - Update customer documents

#### Loan Management
- `POST /v1/loans` - Create loan with items and optional images
- `GET /v1/loans/:id` - Get loan with complete details
- `GET /v1/loans/:id/details` - Get loan with interest calculations
- `GET /v1/loans/:id/schedule` - Get payment schedule
- `POST /v1/loans/calculate-interest` - Calculate interest for given parameters

#### Transaction Management
- `POST /v1/loans/:loanId/transactions` - Add transaction to existing loan

## 🔍 Monitoring and Logging

### Structured Logging
All operations include structured logging with tenant context:

```typescript
logger.info('Operation completed', {
  operation: 'createCustomer',
  tenantId: 'user-123',
  userId: 'user-123',
  customerId: 'customer-456',
  duration: '150ms',
  timestamp: '2024-01-01T12:00:00Z'
});
```

### Error Tracking
Comprehensive error handling with detailed error responses:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "name",
        "message": "Name is required"
      }
    ]
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Health Monitoring
Use the health endpoint to monitor service status:

```bash
curl https://your-region-your-project.cloudfunctions.net/api/health
```

## 🧪 Testing

### Unit Tests
```bash
npm run test:unit
```

### Integration Tests
```bash
npm run test:integration
```

### All Tests
```bash
npm run test:all
```

### Manual Testing
Use the provided example requests in `apps/functions/EXAMPLE_REQUESTS.md` for manual testing.

## 🔄 Local Development

### Start Emulators
```bash
# From project root
firebase emulators:start

# Or with auto-reload
npm run dev
```

### Seed Test Data
```bash
# Load seed data into emulators
npm run seed:emulators
```

## 📈 Performance Considerations

### Database Optimization
- Firestore indexes are configured for multi-tenant queries
- Pagination is implemented for list endpoints
- Efficient query patterns with tenant filtering

### File Upload Optimization
- File size limits: 5MB per file
- Supported formats: JPEG, PNG, PDF
- Tenant-based storage organization
- Secure signed URLs for file access

### Caching Strategy
- Firebase Functions automatically cache code
- Firestore queries are optimized for performance
- File uploads use efficient streaming

## 🚨 Troubleshooting

### Common Issues

#### Authentication Errors
```
Error: MISSING_AUTH_HEADER
Solution: Ensure Authorization header is included with Bearer token
```

#### Tenant Access Denied
```
Error: TENANT_ACCESS_DENIED
Solution: Verify user is accessing their own tenant data
```

#### File Upload Errors
```
Error: FILE_SIZE_ERROR
Solution: Ensure files are under 5MB limit
```

#### Database Connection Issues
```
Error: INTERNAL_SERVER_ERROR
Solution: Check Firebase project configuration and permissions
```

### Debug Commands
```bash
# View function logs
firebase functions:log

# Test specific endpoint
curl -H "Authorization: Bearer <token>" \
     https://your-region-your-project.cloudfunctions.net/api/v1/customers

# Verify integration
npm run verify
```

## 📚 Additional Resources

- [Firebase Functions Documentation](https://firebase.google.com/docs/functions)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Cloud Storage Security Rules](https://firebase.google.com/docs/storage/security)
- [Firebase Authentication](https://firebase.google.com/docs/auth)

## 🎯 Next Steps

After successful deployment:

1. **Mobile App Integration**: Use the API endpoints in your mobile application
2. **Monitoring Setup**: Configure alerts and monitoring dashboards
3. **Performance Optimization**: Monitor and optimize based on usage patterns
4. **Feature Expansion**: Add additional features as needed
5. **Security Audit**: Regular security reviews and updates

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the logs using `firebase functions:log`
3. Run integration verification: `npm run verify`
4. Check the example requests in `EXAMPLE_REQUESTS.md`

---

**Deployment Status**: ✅ Ready for Production
**Last Updated**: $(date)
**Version**: 1.0.0