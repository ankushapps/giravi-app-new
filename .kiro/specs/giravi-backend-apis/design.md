# Design Document

## Overview

The Giravi backend APIs will be implemented as a single Firebase Cloud Function using Express.js to handle multiple RESTful endpoints. This design leverages Firebase's serverless architecture while providing a familiar Express.js development experience. The system will manage customer data, loan records, and financial transactions with integrated file storage capabilities.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    Client[Client Applications] --> CF[Firebase Cloud Function]
    CF --> Express[Express.js Router]
    Express --> Controllers[Route Controllers]
    Controllers --> Services[Business Logic Services]
    Services --> Firestore[(Cloud Firestore)]
    Services --> Storage[(Cloud Storage)]
    
    subgraph "Firebase Cloud Function"
        Express
        Controllers
        Services
        Middleware[Middleware Layer]
    end
```

### Technology Stack

- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js within Firebase Cloud Functions
- **Database**: Cloud Firestore (NoSQL document database)
- **File Storage**: Cloud Storage for Firebase
- **Validation**: Custom validation middleware with Joi or similar
- **Logging**: Firebase Functions Logger
- **File Processing**: Multer for multipart/form-data handling

## Components and Interfaces

### 1. Express Application Structure

```typescript
// Main function structure
export const api = onRequest((req, res) => {
  return app(req, res);
});

// Express app with middleware
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', apiRouter);
```

### 2. Route Controllers

#### Customer Controller
- `POST /api/customers` - Create customer with document upload
- `GET /api/customers/:id` - Retrieve customer by ID

#### Loan Controller  
- `POST /api/loans` - Create loan with items and images
- `GET /api/loans/:id` - Retrieve loan with all related data

#### Transaction Controller
- `POST /api/loans/:loanId/transactions` - Add transaction to existing loan

### 3. Service Layer Architecture

#### Customer Service
```typescript
interface CustomerService {
  createCustomer(customerData: CustomerInput, files: FileUploads): Promise<Customer>;
  getCustomerById(id: string): Promise<Customer | null>;
  uploadDocuments(files: FileUploads): Promise<DocumentUrls>;
}
```

#### Loan Service
```typescript
interface LoanService {
  createLoan(loanData: LoanInput): Promise<Loan>;
  getLoanById(id: string): Promise<Loan | null>;
  calculateTotalAmount(items: Item[]): number;
  createInitialTransaction(loanAmount: number): Transaction;
}
```

#### Transaction Service
```typescript
interface TransactionService {
  addTransaction(loanId: string, transaction: TransactionInput): Promise<Loan>;
  validateTransaction(transaction: TransactionInput): ValidationResult;
}
```

### 4. File Upload Service

```typescript
interface FileUploadService {
  uploadFile(file: Buffer, fileName: string, folder: string): Promise<string>;
  validateFileType(file: Express.Multer.File): boolean;
  generateFileName(originalName: string): string;
}
```

## Data Models

### Customer Model
```typescript
interface Customer {
  id: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  address: string;
  mobile: string;
  alternateNumber?: string;
  email?: string;
  aadharCardUrl: string;
  panCardUrl: string;
  note?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Loan Model
```typescript
interface Loan {
  id: string;
  customerId: string;
  loanDate: Timestamp;
  tenureType: 'days' | 'months';
  tenure: number;
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
  interestRate: number;
  interestType: 'simple' | 'compound';
  items: Item[];
  transactions: Transaction[];
  totalAmount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Item Model
```typescript
interface Item {
  itemName: string;
  itemType: string;
  loanAmount: number;
  netWeight: number; // in grams
  grossWeight: number; // in grams
  imageUrl: string;
}
```

### Transaction Model
```typescript
interface Transaction {
  id: string;
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation';
  date: Timestamp;
  amount: number;
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string;
}
```

## Error Handling

### Error Response Structure
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}
```

### Success Response Structure
```typescript
interface SuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
}
```

### HTTP Status Code Mapping
- `200` - Successful GET requests
- `201` - Successful POST requests (resource created)
- `400` - Bad Request (validation errors, malformed data)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error (unexpected server errors)

### Custom Error Classes
```typescript
class ValidationError extends Error {
  constructor(message: string, public field: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}
```

## File Upload Strategy

### Storage Organization
```
/customers/{customerId}/
  ├── aadhar-card.{ext}
  └── pan-card.{ext}

/loans/{loanId}/items/
  ├── item-1-{timestamp}.{ext}
  ├── item-2-{timestamp}.{ext}
  └── ...
```

### File Validation Rules
- **Allowed formats**: JPEG, PNG, PDF
- **Maximum file size**: 5MB per file
- **File naming**: UUID-based with timestamp to prevent conflicts
- **Security**: Validate file headers, not just extensions

### Upload Process Flow
1. Validate file type and size
2. Generate unique filename with timestamp
3. Upload to Cloud Storage with appropriate folder structure
4. Return secure download URL
5. Store URL in Firestore document

## Security Considerations

### Firestore Security Rules
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Customers collection - authenticated users only
    match /customers/{customerId} {
      allow read, write: if request.auth != null;
    }
    
    // Loans collection - authenticated users only
    match /loans/{loanId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Cloud Storage Security Rules
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Input Validation Strategy
- Sanitize all input data before processing
- Validate required fields and data types
- Check string lengths and numeric ranges
- Validate email formats and phone numbers
- Prevent SQL injection (though using NoSQL, still validate)

## Testing Strategy

### Unit Testing
- Test individual service methods with mocked dependencies
- Validate data transformation and business logic
- Test error handling scenarios
- Mock Firebase services for isolated testing

### Integration Testing
- Test complete API endpoints with test Firestore instance
- Validate file upload workflows
- Test error responses and status codes
- Verify data persistence and retrieval

### Test Data Management
- Use Firebase Emulator Suite for local testing
- Create test fixtures for consistent test data
- Implement cleanup procedures for test data
- Use separate Firebase projects for testing environments

### Testing Tools
- **Jest** for unit and integration testing
- **Supertest** for HTTP endpoint testing
- **Firebase Emulator Suite** for local development
- **Firebase Test SDK** for Firestore testing

## Performance Considerations

### Database Optimization
- Use composite indexes for complex queries
- Implement pagination for large result sets
- Cache frequently accessed data
- Optimize document structure to minimize reads

### Function Optimization
- Minimize cold start times with proper dependency management
- Use connection pooling for external services
- Implement request caching where appropriate
- Monitor function execution time and memory usage

### File Upload Optimization
- Implement client-side file compression
- Use resumable uploads for large files
- Validate files before upload to prevent unnecessary processing
- Implement progress tracking for better user experience

## Monitoring and Logging

### Logging Strategy
- Log all API requests with request ID for tracing
- Log business logic operations (customer creation, loan processing)
- Log errors with full context and stack traces
- Use structured logging for better searchability

### Monitoring Metrics
- Function execution time and memory usage
- API response times and error rates
- File upload success/failure rates
- Database read/write operations count

### Alerting
- Set up alerts for high error rates
- Monitor function timeout occurrences
- Track unusual patterns in API usage
- Alert on storage quota approaching limits