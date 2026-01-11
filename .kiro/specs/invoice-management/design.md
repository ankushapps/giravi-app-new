# Invoice Management System - Design Document

## Overview

The Invoice Management System is a standalone feature that enables users to create, manage, and store invoices independently from the existing loan management system. The system will use a separate Firestore collection and provide a dedicated UI for invoice creation with support for multiple line items, weight-based pricing calculations, and automatic total computation.

This design follows the existing application architecture patterns, utilizing:
- React with TypeScript for the frontend
- Material-UI (MUI) for UI components
- Firebase Firestore for data storage
- Firebase Functions for backend API endpoints
- Multi-tenancy support for data isolation

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  Invoice Page    │  │  Invoice List    │                │
│  │  (Create/Edit)   │  │  (View/Manage)   │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                     │                            │
│           └──────────┬──────────┘                            │
│                      │                                       │
│           ┌──────────▼──────────┐                           │
│           │  Invoice Service    │                           │
│           │  (API Client)       │                           │
│           └──────────┬──────────┘                           │
└──────────────────────┼──────────────────────────────────────┘
                       │
                       │ HTTPS
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                  Backend (Firebase Functions)                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ Invoice          │  │  Invoice         │                │
│  │ Controller       │  │  Service         │                │
│  └────────┬─────────┘  └────────┬─────────┘                │
│           │                     │                            │
│           └──────────┬──────────┘                            │
│                      │                                       │
│           ┌──────────▼──────────┐                           │
│           │   Firestore DB      │                           │
│           │  (invoices)         │                           │
│           └─────────────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. User fills out invoice form in the React frontend
2. User adds multiple items with weight, rate, and description
3. Frontend calculates item totals (weight × rate) in real-time
4. Frontend calculates grand total automatically
5. On submit, frontend sends invoice data to backend API
6. Backend validates data and stores in Firestore
7. Backend returns success/error response
8. Frontend displays confirmation or error message

## Components and Interfaces

### Frontend Components

#### 1. InvoicePage Component
**Location:** `apps/web/src/pages/InvoicePage.tsx`

**Purpose:** Main page for creating and managing invoices

**State Management:**
```typescript
interface InvoiceFormState {
  invoiceNumber: string
  date: Date
  customerName: string
  address: string
  mobile: string
  items: InvoiceItem[]
}

interface InvoiceItem {
  id: string // temporary ID for UI management
  description: string
  weight: number
  rate: number
  total: number // calculated: weight × rate
}
```

**Key Features:**
- Form validation for all required fields
- Dynamic item addition/removal
- Real-time total calculation
- Mobile number validation
- Date picker integration
- Responsive layout

#### 2. InvoiceItemRow Component
**Location:** `apps/web/src/components/invoice/InvoiceItemRow.tsx`

**Purpose:** Reusable component for each invoice item row

**Props:**
```typescript
interface InvoiceItemRowProps {
  item: InvoiceItem
  onUpdate: (id: string, field: keyof InvoiceItem, value: any) => void
  onRemove: (id: string) => void
  readOnly?: boolean
}
```

**Features:**
- Input fields for description, weight, and rate
- Auto-calculation of total
- Remove button
- Validation feedback

#### 3. InvoiceService
**Location:** `apps/web/src/services/invoiceService.ts`

**Purpose:** API client for invoice operations

**Methods:**
```typescript
class InvoiceService {
  async createInvoice(invoice: InvoiceInput): Promise<Invoice>
  async getInvoiceById(id: string): Promise<Invoice>
  async getAllInvoices(page?: number, limit?: number): Promise<PaginatedInvoicesResponse>
  async updateInvoice(id: string, updates: Partial<InvoiceInput>): Promise<Invoice>
  async deleteInvoice(id: string): Promise<void>
}
```

### Backend Components

#### 1. InvoiceController
**Location:** `apps/functions/src/controllers/InvoiceController.ts`

**Purpose:** HTTP request handler for invoice endpoints

**Endpoints:**
```typescript
POST   /api/invoices          - Create new invoice
GET    /api/invoices/:id      - Get invoice by ID
GET    /api/invoices          - Get all invoices (paginated)
PUT    /api/invoices/:id      - Update invoice
DELETE /api/invoices/:id      - Delete invoice
```

**Responsibilities:**
- Request validation
- Authentication/authorization
- Error handling
- Response formatting

#### 2. InvoiceService
**Location:** `apps/functions/src/services/InvoiceService.ts`

**Purpose:** Business logic for invoice operations

**Methods:**
```typescript
class InvoiceService {
  async createInvoice(data: InvoiceInput, tenantId: string, userId: string): Promise<Invoice>
  async getInvoiceById(id: string, tenantId: string): Promise<Invoice | null>
  async getAllInvoices(tenantId: string, page: number, limit: number): Promise<PaginatedInvoices>
  async updateInvoice(id: string, tenantId: string, updates: Partial<InvoiceInput>): Promise<Invoice>
  async deleteInvoice(id: string, tenantId: string): Promise<void>
  private validateInvoiceData(data: InvoiceInput): ValidationResult
  private calculateInvoiceTotal(items: InvoiceItemInput[]): number
}
```

## Data Models

### Invoice Model (Firestore)

**Collection:** `invoices`

**Document Structure:**
```typescript
interface Invoice {
  id: string                    // Auto-generated UUID
  tenantId: string              // Multi-tenancy support
  invoiceNumber: string         // User-provided invoice number
  date: Timestamp               // Invoice date
  customerName: string          // Customer full name
  address: string               // Customer address
  mobile: string                // Customer mobile number
  items: InvoiceItemData[]      // Array of invoice items
  totalAmount: number           // Calculated total (sum of all item totals)
  createdAt: Timestamp          // Auto-generated
  updatedAt: Timestamp          // Auto-updated
  createdBy: string             // User ID who created
  updatedBy?: string            // User ID who last updated (optional)
}

interface InvoiceItemData {
  description: string           // Item description
  weight: number                // Weight in grams or kg (as per user input)
  rate: number                  // Rate per unit weight
  total: number                 // Calculated: weight × rate
}
```

**Indexes Required:**
```javascript
// firestore.indexes.json
{
  "indexes": [
    {
      "collectionGroup": "invoices",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "tenantId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "invoices",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "tenantId", "order": "ASCENDING" },
        { "fieldPath": "invoiceNumber", "order": "ASCENDING" }
      ]
    }
  ]
}
```

### Type Definitions

**Backend Types** (`apps/functions/src/types/index.ts`):
```typescript
export interface Invoice {
  id: string
  tenantId: string
  invoiceNumber: string
  date: Timestamp
  customerName: string
  address: string
  mobile: string
  items: InvoiceItemData[]
  totalAmount: number
  createdAt: Timestamp
  updatedAt: Timestamp
  createdBy: string
  updatedBy?: string
}

export interface InvoiceItemData {
  description: string
  weight: number
  rate: number
  total: number
}

export interface InvoiceInput {
  invoiceNumber: string
  date: string // ISO date string
  customerName: string
  address: string
  mobile: string
  items: InvoiceItemInput[]
}

export interface InvoiceItemInput {
  description: string
  weight: number
  rate: number
}
```

**Frontend Types** (`apps/web/src/types/index.ts`):
```typescript
export interface Invoice {
  id: string
  tenantId: string
  invoiceNumber: string
  date: string
  customerName: string
  address: string
  mobile: string
  items: InvoiceItem[]
  totalAmount: number
  createdAt: string
  updatedAt: string
}

export interface InvoiceItem {
  description: string
  weight: number
  rate: number
  total: number
}

export interface InvoiceInput {
  invoiceNumber: string
  date: string
  customerName: string
  address: string
  mobile: string
  items: InvoiceItemInput[]
}

export interface InvoiceItemInput {
  description: string
  weight: number
  rate: number
}

export interface PaginatedInvoicesResponse {
  invoices: Invoice[]
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}
```

## Error Handling

### Validation Errors

**Frontend Validation:**
- Invoice number: Required, non-empty string
- Date: Required, valid date
- Customer name: Required, non-empty string
- Address: Required, non-empty string
- Mobile: Required, valid phone number format (10 digits)
- Items: At least one item required
- Item description: Required for each item
- Item weight: Required, positive number
- Item rate: Required, positive number

**Backend Validation:**
- All frontend validations repeated
- Tenant ID validation
- User authentication check
- Duplicate invoice number check (optional)

### Error Response Format

```typescript
interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: {
      field?: string
      value?: any
    }
  }
  timestamp: string
}
```

**Error Codes:**
- `VALIDATION_ERROR`: Input validation failed
- `NOT_FOUND`: Invoice not found
- `UNAUTHORIZED`: User not authenticated
- `FORBIDDEN`: User not authorized for tenant
- `DUPLICATE_INVOICE`: Invoice number already exists
- `INTERNAL_ERROR`: Server error

## Testing Strategy

### Unit Tests

**Frontend:**
- InvoicePage component rendering
- Form validation logic
- Item addition/removal
- Total calculation
- InvoiceService API calls

**Backend:**
- InvoiceService business logic
- Data validation
- Total calculation
- Firestore operations
- Error handling

### Integration Tests

- End-to-end invoice creation flow
- API endpoint testing
- Authentication/authorization
- Multi-tenancy isolation
- Error scenarios

### Test Data

```typescript
const mockInvoiceInput: InvoiceInput = {
  invoiceNumber: "INV-001",
  date: "2025-01-15",
  customerName: "John Doe",
  address: "123 Main St, City",
  mobile: "9876543210",
  items: [
    {
      description: "Gold Ring",
      weight: 10,
      rate: 5000,
      // total: 50000 (calculated)
    },
    {
      description: "Silver Chain",
      weight: 25,
      rate: 80,
      // total: 2000 (calculated)
    }
  ]
  // totalAmount: 52000 (calculated)
}
```

## Security Considerations

### Authentication
- All API endpoints require Firebase Authentication
- User must be logged in to create/view invoices

### Authorization
- Tenant-based access control
- Users can only access invoices from their own tenant
- Invoice creation associates with user's tenantId

### Data Validation
- Server-side validation for all inputs
- SQL injection prevention (N/A for Firestore)
- XSS prevention through React's built-in escaping
- Input sanitization for text fields

### Firestore Security Rules

```javascript
// infra/firestore.rules
match /invoices/{invoiceId} {
  // Allow read if user belongs to the same tenant
  allow read: if request.auth != null && 
                 request.auth.token.tenantId == resource.data.tenantId;
  
  // Allow create if user is authenticated and tenantId matches
  allow create: if request.auth != null && 
                   request.auth.token.tenantId == request.resource.data.tenantId &&
                   request.resource.data.createdBy == request.auth.uid;
  
  // Allow update if user belongs to the same tenant
  allow update: if request.auth != null && 
                   request.auth.token.tenantId == resource.data.tenantId;
  
  // Allow delete if user belongs to the same tenant
  allow delete: if request.auth != null && 
                   request.auth.token.tenantId == resource.data.tenantId;
}
```

## UI/UX Design

### Invoice Form Layout

```
┌─────────────────────────────────────────────────────────┐
│  Invoice Creation                                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Invoice Number: [____________]    Date: [DD/MM/YYYY]  │
│                                                         │
│  Customer Name:  [_________________________________]    │
│                                                         │
│  Address:        [_________________________________]    │
│                  [_________________________________]    │
│                                                         │
│  Mobile:         [__________]                          │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Items                                                  │
├─────────────────────────────────────────────────────────┤
│  Description    Weight    Rate    Total      [Remove]  │
│  [__________]   [____]   [____]   ₹5,000     [  X  ]  │
│  [__________]   [____]   [____]   ₹2,000     [  X  ]  │
│                                                         │
│  [+ Add Item]                                          │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                    Total: ₹7,000       │
│                                                         │
│  [Cancel]                          [Create Invoice]    │
└─────────────────────────────────────────────────────────┘
```

### Responsive Design
- Mobile-first approach
- Stack form fields vertically on mobile
- Horizontal scrolling for items table on small screens
- Touch-friendly buttons and inputs
- Appropriate font sizes for readability

### Accessibility
- Proper ARIA labels
- Keyboard navigation support
- Focus management
- Error announcements for screen readers
- Sufficient color contrast

## Performance Considerations

### Frontend Optimization
- Debounce calculation updates
- Memoize expensive calculations
- Lazy load invoice list
- Pagination for large datasets
- Optimistic UI updates

### Backend Optimization
- Firestore query optimization with indexes
- Batch operations where applicable
- Caching for frequently accessed data
- Efficient pagination implementation

### Database Design
- Denormalized data structure for fast reads
- Composite indexes for common queries
- Limit document size (Firestore 1MB limit)

## Future Enhancements

### Phase 2 Features (Not in Current Scope)
- Invoice PDF generation
- Email invoice to customer
- Invoice templates
- Tax calculations
- Discount support
- Payment tracking
- Invoice status (draft, sent, paid)
- Search and filtering
- Invoice numbering automation
- Bulk operations
- Export to Excel/CSV
- Invoice analytics and reports

## Migration and Deployment

### Database Migration
- No migration needed (new collection)
- Deploy Firestore indexes before deployment
- Test indexes in emulator first

### Deployment Steps
1. Deploy Firestore indexes
2. Update Firestore security rules
3. Deploy backend functions
4. Deploy frontend application
5. Verify functionality in production

### Rollback Plan
- Keep previous deployment artifacts
- Firestore data persists (no data loss)
- Can revert to previous function/frontend versions
- Remove indexes if needed

## Monitoring and Logging

### Metrics to Track
- Invoice creation success/failure rate
- API response times
- Firestore read/write operations
- User engagement metrics
- Error rates by type

### Logging Strategy
- Log all API requests
- Log validation errors
- Log authentication failures
- Log Firestore operations
- Structured logging with context

### Alerting
- High error rates
- Slow API responses
- Authentication failures
- Firestore quota limits
