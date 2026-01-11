# Firebase Authentication Integration Guide

This document explains how mobile applications should integrate with the Giravi Backend API using Firebase Authentication.

## 🔐 Authentication Flow

### 1. Mobile App Authentication
The mobile app authenticates users using Firebase Auth SDK:

```javascript
// Example: Email/Password authentication
import { signInWithEmailAndPassword } from 'firebase/auth';

const signIn = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Get ID token for API requests
    const idToken = await user.getIdToken();
    return idToken;
  } catch (error) {
    console.error('Authentication failed:', error);
    throw error;
  }
};
```

### 2. API Request Authentication
Include the Firebase ID token in all API requests:

```javascript
// Example API request with authentication
const createCustomer = async (customerData, idToken) => {
  const response = await fetch('https://your-api-url/v1/customers', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${idToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(customerData)
  });
  
  if (!response.ok) {
    throw new Error(`API request failed: ${response.statusText}`);
  }
  
  return response.json();
};
```

## 🏢 Multi-Tenancy Model

### Tenant Isolation Strategy
- **Tenant ID**: Each authenticated user's UID serves as their tenant ID
- **Data Isolation**: All data is automatically filtered by tenant ID
- **File Storage**: Files are organized by tenant ID in Cloud Storage

### Tenant Context
When a user authenticates, the API automatically:
1. Extracts the tenant ID from the user's UID
2. Filters all database queries by tenant ID
3. Organizes file uploads by tenant ID
4. Ensures users can only access their own data

## 📱 Mobile App Implementation

### 1. Initialize Firebase Auth
```javascript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  // Your Firebase configuration
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

### 2. Authentication State Management
```javascript
import { onAuthStateChanged } from 'firebase/auth';

// Listen for authentication state changes
onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User is signed in
    const idToken = await user.getIdToken();
    // Store token for API requests
    setAuthToken(idToken);
  } else {
    // User is signed out
    setAuthToken(null);
  }
});
```

### 3. Token Refresh
```javascript
// Refresh token before it expires
const refreshToken = async () => {
  const user = auth.currentUser;
  if (user) {
    const idToken = await user.getIdToken(true); // Force refresh
    setAuthToken(idToken);
    return idToken;
  }
  return null;
};

// Set up automatic token refresh
setInterval(refreshToken, 50 * 60 * 1000); // Refresh every 50 minutes
```

### 4. API Service with Authentication
```javascript
class ApiService {
  constructor() {
    this.baseUrl = 'https://your-api-url';
    this.authToken = null;
  }

  setAuthToken(token) {
    this.authToken = token;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    // Add authentication header if token is available
    if (this.authToken) {
      headers.Authorization = `Bearer ${this.authToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (response.status === 401) {
      // Token expired, try to refresh
      const newToken = await refreshToken();
      if (newToken) {
        headers.Authorization = `Bearer ${newToken}`;
        // Retry the request with new token
        return fetch(url, { ...options, headers });
      } else {
        // Redirect to login
        throw new Error('Authentication required');
      }
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'API request failed');
    }

    return response.json();
  }

  // API methods
  async createCustomer(customerData) {
    return this.request('/v1/customers', {
      method: 'POST',
      body: JSON.stringify(customerData)
    });
  }

  async getCustomers(page = 1, limit = 10) {
    return this.request(`/v1/customers?page=${page}&limit=${limit}`);
  }

  async createLoan(loanData, itemImages = []) {
    const formData = new FormData();
    
    // Add loan data
    Object.keys(loanData).forEach(key => {
      if (key === 'items') {
        formData.append(key, JSON.stringify(loanData[key]));
      } else {
        formData.append(key, loanData[key]);
      }
    });

    // Add item images
    itemImages.forEach((image, index) => {
      formData.append('itemImages', image);
    });

    return this.request('/v1/loans', {
      method: 'POST',
      body: formData,
      headers: {} // Don't set Content-Type for FormData
    });
  }
}

export const apiService = new ApiService();
```

## 🔒 Security Considerations

### Token Security
- **Never store tokens in plain text**: Use secure storage mechanisms
- **Token expiration**: Firebase ID tokens expire after 1 hour
- **Automatic refresh**: Implement automatic token refresh
- **Logout handling**: Clear tokens on logout

### Error Handling
```javascript
const handleApiError = (error) => {
  if (error.message.includes('Authentication required')) {
    // Redirect to login screen
    navigateToLogin();
  } else if (error.message.includes('Token expired')) {
    // Try to refresh token
    refreshToken();
  } else {
    // Handle other errors
    showErrorMessage(error.message);
  }
};
```

## 🧪 Testing Authentication

### Test Users (Development)
For development and testing, use these test accounts:

```javascript
// Test accounts (emulator only)
const testAccounts = [
  {
    email: 'business1@giravi.com',
    password: 'password123',
    tenantId: 'tenant-1',
    role: 'business_owner'
  },
  {
    email: 'business2@giravi.com',
    password: 'password123',
    tenantId: 'tenant-2',
    role: 'business_owner'
  }
];
```

### Testing API Endpoints
```bash
# Get ID token from Firebase Auth
# Then test API endpoints

curl -X GET "http://localhost:5001/giravi-dev/us-central1/api/v1/customers" \
  -H "Authorization: Bearer YOUR_ID_TOKEN" \
  -H "Content-Type: application/json"
```

## 📋 API Response Format

### Success Response
```json
{
  "success": true,
  "data": {
    // Response data
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed: First name is required",
    "details": {
      "field": "firstName"
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Authentication Error Codes
- `MISSING_AUTH_HEADER`: Authorization header not provided
- `INVALID_AUTH_FORMAT`: Invalid Authorization header format
- `TOKEN_EXPIRED`: Firebase ID token has expired
- `INVALID_TOKEN`: Invalid Firebase ID token
- `AUTH_VERIFICATION_FAILED`: Token verification failed
- `TENANT_EXTRACTION_FAILED`: Could not determine tenant context
- `TENANT_ACCESS_DENIED`: Access denied for requested tenant

## 🚀 Production Deployment

### Environment Configuration
```javascript
const config = {
  development: {
    apiUrl: 'http://localhost:5001/giravi-dev/us-central1/api',
    firebaseConfig: {
      // Development Firebase config
    }
  },
  production: {
    apiUrl: 'https://us-central1-giravi-prod.cloudfunctions.net/api',
    firebaseConfig: {
      // Production Firebase config
    }
  }
};
```

### Security Rules
The API automatically enforces tenant-based security:
- Users can only access their own tenant's data
- All database queries are filtered by tenant ID
- File uploads are organized by tenant ID
- Cross-tenant access is prevented

This ensures complete data isolation between different business users of the application.