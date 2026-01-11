# API Endpoint Debugging Design

## Overview

This design outlines a systematic approach to debug and fix API endpoint accessibility issues. The focus is on ensuring that the newly created file upload and customer creation endpoints are properly registered, accessible, and functional.

## Architecture

### Current API Structure
```
Firebase Functions App
├── /health (unprotected)
├── /test (unprotected)
└── /v1/* (protected with authentication)
    └── /customers
        ├── GET / (list customers)
        ├── POST / (create customer with files)
        ├── GET /:id (get customer)
        ├── POST /debug (debug endpoint)
        ├── POST /simple (create without files)
        ├── POST /test-upload (test multipart)
        ├── POST /upload-file (NEW - single file upload)
        ├── POST /create-with-urls (NEW - create with URLs)
        └── PUT /:id/documents (update documents)
```

### Debugging Strategy
1. **Route Registration Verification**: Ensure routes are properly mounted
2. **Endpoint Testing**: Test each endpoint individually
3. **Authentication Flow**: Verify auth middleware is working
4. **Error Analysis**: Analyze specific error patterns

## Components and Interfaces

### 1. Route Debugging Component
```typescript
interface RouteDebugger {
  listRegisteredRoutes(): RouteInfo[]
  testEndpoint(url: string, method: string): TestResult
  validateAuthentication(token: string): AuthResult
}
```

### 2. API Testing Service
```typescript
interface APITester {
  testHealthEndpoint(): Promise<boolean>
  testFileUpload(file: File): Promise<UploadResult>
  testCustomerCreation(data: CustomerInput, urls?: DocumentUrls): Promise<CustomerResult>
}
```

### 3. Error Analysis Component
```typescript
interface ErrorAnalyzer {
  analyzeRouteError(error: any): ErrorDiagnosis
  suggestFixes(diagnosis: ErrorDiagnosis): Fix[]
}
```

## Data Models

### Route Information
```typescript
interface RouteInfo {
  method: string
  path: string
  handler: string
  middleware: string[]
  isProtected: boolean
}
```

### Test Result
```typescript
interface TestResult {
  success: boolean
  statusCode?: number
  response?: any
  error?: string
  timing: number
}
```

### Error Diagnosis
```typescript
interface ErrorDiagnosis {
  type: 'ROUTE_NOT_FOUND' | 'AUTH_ERROR' | 'SERVER_ERROR' | 'NETWORK_ERROR'
  message: string
  possibleCauses: string[]
  suggestedFixes: string[]
}
```

## Error Handling

### Common API Issues and Solutions

1. **Route Not Found (404)**
   - Cause: Route not properly registered
   - Fix: Verify route registration in customerRoutes.ts and routes/index.ts

2. **Authentication Error (401)**
   - Cause: Missing or invalid Firebase token
   - Fix: Ensure proper token generation and header setting

3. **CORS Error**
   - Cause: Frontend domain not allowed
   - Fix: Update CORS configuration in main app

4. **Function Not Deployed**
   - Cause: Functions not built or deployed to emulator
   - Fix: Rebuild and restart emulator

## Testing Strategy

### 1. Manual Testing Approach
```bash
# Test health endpoint (unprotected)
curl http://localhost:5001/giravi-dev/us-central1/api/health

# Test protected endpoint with auth
curl -H "Authorization: Bearer <token>" \
     http://localhost:5001/giravi-dev/us-central1/api/v1/customers/debug
```

### 2. Automated Testing Component
Create a test component that systematically tests all endpoints and reports results.

### 3. Frontend Integration Testing
Use the existing hooks and services to test the complete workflow.

## Implementation Plan

### Phase 1: Route Verification
1. Create route listing utility
2. Verify all routes are registered
3. Check middleware application

### Phase 2: Endpoint Testing
1. Test unprotected endpoints first
2. Test protected endpoints with authentication
3. Test new file upload endpoints specifically

### Phase 3: Error Analysis
1. Analyze any failures from Phase 2
2. Implement fixes based on error types
3. Re-test to verify fixes

### Phase 4: Integration Testing
1. Test frontend service calls
2. Test complete workflow with hooks
3. Verify error handling in UI

## Debugging Tools

### 1. Route Inspector
A utility to list all registered Express routes and their configuration.

### 2. API Test Suite
A comprehensive test suite that can be run to validate all endpoints.

### 3. Error Logger Enhancement
Enhanced logging to capture more detailed information about API failures.

### 4. Network Inspector
Tools to inspect network requests and responses between frontend and backend.

## Success Criteria

1. All API endpoints return expected responses
2. File upload workflow completes successfully
3. Customer creation with URLs works end-to-end
4. Error messages are clear and actionable
5. Frontend integration works without issues