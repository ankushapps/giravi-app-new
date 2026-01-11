# 🔐 Tenant Authentication & API Integration Guide

## How Authentication & Tenant Isolation Works

### 🔄 Complete Authentication Flow

```mermaid
sequenceDiagram
    participant Client as Web App
    participant Firebase as Firebase Auth
    participant API as Cloud Functions
    participant DB as Firestore

    Client->>Firebase: Login (email/password or Google)
    Firebase-->>Client: ID Token (JWT)
    
    Client->>API: API Request + Bearer Token
    API->>Firebase: Verify Token
    Firebase-->>API: Decoded Token (uid, email, etc.)
    
    API->>API: Extract Tenant ID (user.uid)
    API->>DB: Query with tenantId filter
    DB-->>API: Tenant-specific data only
    API-->>Client: Response with user's data
```

## 🏢 Multi-Tenant Architecture

### **Tenant Strategy: User = Tenant**
- Each authenticated user becomes their own tenant
- User's `uid` from Firebase becomes the `tenantId`
- All data is automatically scoped to the user's tenant

### **Automatic Data Isolation**
```typescript
// In your Cloud Functions - this happens automatically
const tenantId = req.user.tenantId // User's Firebase UID

// All database queries are automatically filtered
const customers = await db.collection('customers')
  .where('tenantId', '==', tenantId) // Only user's data
  .get()
```

## 🔑 Client-Side Authentication

### **1. Login Process**
```typescript
// User logs in (email/password or Google)
const { login, loginWithGoogle } = useAuth()

// Email/Password
await login('user@example.com', 'password')

// Google OAuth
await loginWithGoogle()
```

### **2. Automatic Token Management**
```typescript
// Your API service automatically includes the token
api.interceptors.request.use(async (config) => {
  const { auth } = await import('../config/firebase')
  if (auth.currentUser) {
    const token = await auth.currentUser.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
```

### **3. Making API Calls**
```typescript
// All these calls are automatically authenticated and tenant-scoped
import { customerService } from './services/customerService'

// Get customers (only returns current user's customers)
const customers = await customerService.getCustomers()

// Create customer (automatically assigned to current user's tenant)
const newCustomer = await customerService.createCustomer({
  name: 'John Doe',
  phone: '+1234567890',
  address: '123 Main St'
})
```

## 🛡️ Server-Side Security (Your Functions)

### **1. Authentication Middleware**
```typescript
// apps/functions/src/middleware/auth.ts
export const authenticateUser = async (req, res, next) => {
  // Extract Bearer token
  const authHeader = req.headers.authorization
  const token = authHeader.match(/^Bearer\s+(.+)$/)[1]
  
  // Verify Firebase ID token
  const decodedToken = await admin.auth().verifyIdToken(token)
  
  // Extract tenant information
  req.user = {
    uid: decodedToken.uid,
    email: decodedToken.email,
    tenantId: decodedToken.uid, // User's UID becomes tenant ID
    customClaims: decodedToken.customClaims
  }
  
  next()
}
```

### **2. Automatic Tenant Filtering**
```typescript
// All protected routes automatically filter by tenant
app.get('/v1/customers', authenticateUser, async (req, res) => {
  // req.user.tenantId is automatically available
  const customers = await db.collection('customers')
    .where('tenantId', '==', req.user.tenantId)
    .get()
  
  res.json({ success: true, data: customers })
})
```

### **3. Data Creation with Tenant**
```typescript
app.post('/v1/customers', authenticateUser, async (req, res) => {
  const customerData = {
    ...req.body,
    tenantId: req.user.tenantId, // Automatically assigned
    createdAt: admin.firestore.Timestamp.now(),
    updatedAt: admin.firestore.Timestamp.now()
  }
  
  const docRef = await db.collection('customers').add(customerData)
  res.json({ success: true, data: { id: docRef.id, ...customerData } })
})
```

## 🔒 Firestore Security Rules

### **Database-Level Security**
```javascript
// infra/firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Customers - users can only access their own tenant data
    match /customers/{customerId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    
    // Loans - tenant isolation
    match /loans/{loanId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    
    // Transactions - tenant isolation
    match /transactions/{transactionId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
  }
}
```

## 📡 API Endpoints & Usage

### **Unprotected Endpoints**
```typescript
// No authentication required
GET /health          // Service health check
GET /test           // API information
```

### **Protected Endpoints** (Require Authentication)
```typescript
// Customer Management (tenant-filtered)
GET    /v1/customers              // List user's customers
GET    /v1/customers/:id          // Get specific customer
POST   /v1/customers              // Create customer
PUT    /v1/customers/:id/documents // Update documents

// Loan Management (tenant-filtered)  
GET    /v1/loans                  // List user's loans
GET    /v1/loans/:id              // Get specific loan
GET    /v1/loans/:id/details      // Get loan with calculations
POST   /v1/loans                  // Create loan
POST   /v1/loans/calculate-interest // Calculate interest

// Transaction Management (tenant-filtered)
POST   /v1/loans/:loanId/transactions // Add transaction
```

## 🧪 Testing Authentication

### **1. Test API Connection**
```typescript
import { checkApiHealth } from './services/api'

// Test unprotected endpoint
const isHealthy = await checkApiHealth()
console.log('API Health:', isHealthy)
```

### **2. Test Protected Endpoints**
```typescript
import { customerService } from './services/customerService'

// This will automatically include your auth token
const customers = await customerService.getCustomers()
console.log('My customers:', customers)
```

### **3. Verify Tenant Isolation**
```typescript
// Create a customer - it will be assigned to your tenant
const customer = await customerService.createCustomer({
  name: 'Test Customer',
  phone: '+1234567890',
  address: '123 Test St'
})

// Only you can see this customer, other users cannot
console.log('Created customer:', customer)
```

## 🔍 Debugging Authentication

### **Client-Side Debugging**
```typescript
// Check if user is authenticated
import { auth } from './config/firebase'

console.log('Current user:', auth.currentUser)
console.log('User UID (Tenant ID):', auth.currentUser?.uid)

// Get current token
const token = await auth.currentUser?.getIdToken()
console.log('Current token:', token)
```

### **Server-Side Debugging**
```typescript
// In your functions - check middleware logs
logger.info('User authenticated', {
  uid: req.user.uid,
  email: req.user.email,
  tenantId: req.user.tenantId,
  path: req.path
})
```

## 🚀 Key Benefits

### **1. Automatic Security**
- ✅ No manual tenant checks needed
- ✅ Impossible to access other users' data
- ✅ Database-level security rules as backup

### **2. Simple Development**
- ✅ Just make API calls - authentication is automatic
- ✅ No need to pass tenant IDs manually
- ✅ Clean, simple code

### **3. Scalable Architecture**
- ✅ Each user is isolated
- ✅ Easy to add role-based permissions later
- ✅ Firebase handles all token management

## 🎯 Next Steps

1. **Test the API**: Use the test component in your app
2. **Create Customers**: Try creating and retrieving customers
3. **Add Loans**: Test the loan creation workflow
4. **File Uploads**: Test document and image uploads
5. **Error Handling**: Test with invalid data to see error responses

Your authentication system is now fully integrated with automatic tenant isolation! 🎉