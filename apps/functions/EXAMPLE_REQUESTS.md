# API Request Examples

This document provides examples of how to make authenticated requests to the Giravi Backend API.

## 🔐 Authentication

All `/v1/*` endpoints require Firebase Authentication. Include the Firebase ID token in the Authorization header:

```
Authorization: Bearer <firebase-id-token>
```

## 📋 Example Requests

### 1. Health Check (No Authentication Required)

```bash
curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/health"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "service": "giravi-backend-api",
    "version": "1.0.0",
    "environment": "development",
    "authentication": "Firebase Auth Required for /v1/* endpoints"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 2. Create Customer (Authentication Required)

#### Option A: Create Customer with JSON Data Only
```bash
curl -X POST "http://localhost:5001/giravi-dev/us-central1/api/v1/customers" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "address": "123 Main Street, Bangalore, Karnataka 560001",
    "mobile": "9876543210",
    "email": "john.doe@example.com",
    "note": "New customer from mobile app"
  }'
```

#### Option B: Create Customer with Document Uploads
```bash
curl -X POST "http://localhost:5001/giravi-dev/us-central1/api/v1/customers" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -F "firstName=John" \
  -F "lastName=Doe" \
  -F "address=123 Main Street, Bangalore, Karnataka 560001" \
  -F "mobile=9876543210" \
  -F "email=john.doe@example.com" \
  -F "note=New customer with documents" \
  -F "aadharCard=@/path/to/aadhar.jpg" \
  -F "panCard=@/path/to/pan.pdf"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "customer-uuid-here",
    "firstName": "John",
    "lastName": "Doe",
    "address": "123 Main Street, Bangalore, Karnataka 560001",
    "mobile": "9876543210",
    "email": "john.doe@example.com",
    "note": "New customer from mobile app",
    "aadharCardUrl": "https://storage.googleapis.com/bucket/tenants/tenant-id/customers/customer-id/aadhar-card.jpg",
    "panCardUrl": "https://storage.googleapis.com/bucket/tenants/tenant-id/customers/customer-id/pan-card.pdf",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 3. Get All Customers (Authentication Required)

```bash
curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/v1/customers?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "customers": [
      {
        "id": "customer-uuid-here",
        "firstName": "John",
        "lastName": "Doe",
        "address": "123 Main Street, Bangalore, Karnataka 560001",
        "mobile": "9876543210",
        "email": "john.doe@example.com",
        "createdAt": "2024-01-15T10:30:00.000Z",
        "updatedAt": "2024-01-15T10:30:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalItems": 1,
      "itemsPerPage": 10,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 4. Create Loan (Authentication Required)

```bash
curl -X POST "http://localhost:5001/giravi-dev/us-central1/api/v1/loans" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "customer-uuid-here",
    "loanDate": "2024-01-15T00:00:00.000Z",
    "tenureType": "months",
    "tenure": 12,
    "interestCalculationType": "monthly",
    "interestRate": 2.5,
    "interestType": "simple",
    "loanAmount": 50000,
    "items": [
      {
        "itemName": "Gold Chain",
        "itemType": "Jewelry",
        "itemWorth": 55000,
        "netWeight": 25.5,
        "grossWeight": 26.0
      }
    ]
  }'
```

### 5. Update Customer Documents (Authentication Required)

```bash
curl -X PUT "http://localhost:5001/giravi-dev/us-central1/api/v1/customers/CUSTOMER_ID/documents" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -F "aadharCard=@/path/to/updated_aadhar.jpg" \
  -F "panCard=@/path/to/updated_pan.pdf"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "customer-uuid-here",
    "tenantId": "tenant-id",
    "firstName": "John",
    "lastName": "Doe",
    "aadharCardUrl": "https://storage.googleapis.com/bucket/tenants/tenant-id/customers/customer-id/aadhar-card.jpg",
    "panCardUrl": "https://storage.googleapis.com/bucket/tenants/tenant-id/customers/customer-id/pan-card.pdf",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  },
  "timestamp": "2024-01-15T11:00:00.000Z"
}
```

### 6. Get Loan Details with Interest Information (Authentication Required)

```bash
curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/v1/loans/LOAN_ID/details" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "loan-uuid-here",
    "tenantId": "tenant-id",
    "customerId": "customer-id",
    "loanAmount": 50000,
    "interestRate": 2.5,
    "paymentSchedule": {
      "totalPrincipal": 50000,
      "totalInterest": 15000,
      "totalAmount": 65000,
      "schedule": [
        {
          "dueDate": "2024-02-15T00:00:00.000Z",
          "principalAmount": 4166.67,
          "interestAmount": 1250,
          "totalAmount": 5416.67,
          "isPaid": true,
          "paidDate": "2024-02-15T10:30:00.000Z",
          "paidAmount": 5416.67
        }
      ]
    },
    "nextPaymentDue": {
      "dueDate": "2024-03-15T00:00:00.000Z",
      "amount": 5416.67
    },
    "outstandingBalance": {
      "principalOutstanding": 45833.33,
      "interestOutstanding": 13750,
      "totalOutstanding": 59583.33,
      "paidPrincipal": 4166.67,
      "paidInterest": 1250,
      "totalPaid": 5416.67
    },
    "overduePayments": []
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 7. Get Payment Schedule (Authentication Required)

```bash
curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/v1/loans/LOAN_ID/schedule" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN"
```

### 8. Calculate Interest (Utility Endpoint)

```bash
curl -X POST "http://localhost:5001/giravi-dev/us-central1/api/v1/loans/calculate-interest" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "principal": 50000,
    "interestRate": 2.5,
    "tenure": 12,
    "tenureType": "months",
    "interestType": "simple",
    "calculationType": "monthly"
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalInterest": 15000,
    "totalAmount": 65000,
    "dailyInterest": 3.42,
    "monthlyInterest": 104.17,
    "effectiveRate": 30.0
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 9. Add Transaction to Loan (Authentication Required)

```bash
curl -X POST "http://localhost:5001/giravi-dev/us-central1/api/v1/loans/LOAN_ID/transactions" \
  -H "Authorization: Bearer YOUR_FIREBASE_ID_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "transactionType": "interest payment",
    "date": "2024-01-15T10:30:00.000Z",
    "amount": 1250,
    "paidBy": "UPI",
    "note": "Monthly interest payment"
  }'
```

## 🚫 Error Responses

### Authentication Errors

**Missing Authorization Header:**
```json
{
  "success": false,
  "error": {
    "code": "MISSING_AUTH_HEADER",
    "message": "Authorization header is required"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Invalid Token Format:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_AUTH_FORMAT",
    "message": "Authorization header must be in format: Bearer <token>"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Expired Token:**
```json
{
  "success": false,
  "error": {
    "code": "TOKEN_EXPIRED",
    "message": "Authentication token has expired"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

**Invalid Token:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Invalid authentication token"
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## 🧪 Testing with Firebase Emulator

### 1. Start the Emulators
```bash
npm run emulators:start
```

### 2. Seed Test Data
```bash
npm run emulators:seed
```

### 3. Get Test Token (Development Only)

You can use the Firebase Auth Emulator to get test tokens:

1. Go to http://localhost:4000 (Emulator UI)
2. Navigate to Authentication
3. Sign in with test user: `business1@giravi.com` / `password123`
4. Copy the ID token from the user details

### 4. Test API with Token

```bash
# Replace YOUR_TEST_TOKEN with the actual token from step 3
curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/v1/customers" \
  -H "Authorization: Bearer YOUR_TEST_TOKEN"
```

## 📱 Mobile App Integration

### JavaScript/React Native Example

```javascript
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const auth = getAuth();

// Sign in and get token
const signInAndGetToken = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const idToken = await userCredential.user.getIdToken();
    return idToken;
  } catch (error) {
    console.error('Authentication failed:', error);
    throw error;
  }
};

// Make authenticated API request with JSON data
const createCustomer = async (customerData) => {
  const idToken = await auth.currentUser?.getIdToken();
  
  const response = await fetch('http://localhost:5001/giravi-dev/us-central1/api/v1/customers', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(customerData)
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Request failed');
  }
  
  return response.json();
};

// Create customer with document uploads
const createCustomerWithDocuments = async (customerData, aadharFile, panFile) => {
  const idToken = await auth.currentUser?.getIdToken();
  
  const formData = new FormData();
  
  // Add customer data
  Object.keys(customerData).forEach(key => {
    formData.append(key, customerData[key]);
  });
  
  // Add document files
  if (aadharFile) {
    formData.append('aadharCard', aadharFile);
  }
  if (panFile) {
    formData.append('panCard', panFile);
  }
  
  const response = await fetch('http://localhost:5001/giravi-dev/us-central1/api/v1/customers', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${idToken}`
      // Don't set Content-Type for FormData - browser will set it with boundary
    },
    body: formData
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Request failed');
  }
  
  return response.json();
};

// Update customer documents
const updateCustomerDocuments = async (customerId, aadharFile, panFile) => {
  const idToken = await auth.currentUser?.getIdToken();
  
  const formData = new FormData();
  
  if (aadharFile) {
    formData.append('aadharCard', aadharFile);
  }
  if (panFile) {
    formData.append('panCard', panFile);
  }
  
  const response = await fetch(`http://localhost:5001/giravi-dev/us-central1/api/v1/customers/${customerId}/documents`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${idToken}`
    },
    body: formData
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Request failed');
  }
  
  return response.json();
};
```

## 🔒 Security Notes

1. **Token Expiration**: Firebase ID tokens expire after 1 hour. Implement automatic token refresh in your mobile app.

2. **Tenant Isolation**: Each authenticated user can only access their own data. The API automatically filters all data by the user's tenant ID.

3. **HTTPS in Production**: Always use HTTPS in production environments.

4. **Token Storage**: Store tokens securely in your mobile app using secure storage mechanisms.

5. **Error Handling**: Implement proper error handling for authentication failures and token expiration.