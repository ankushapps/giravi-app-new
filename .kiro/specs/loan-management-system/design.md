# Design Document

## Overview

The loan management system consists of two main components: a loan list page for viewing existing loans and an add loan page for creating new loans. The system will integrate with the existing customer management system and provide a comprehensive interface for loan operations.

## Architecture

### Frontend Architecture
- **Loan List Page**: `/loans` - Displays paginated list of loans with search functionality
- **Add Loan Page**: `/loans/add` - Form-based loan creation with customer selection and item management
- **Loan Service**: API client for loan-related operations
- **Loan Components**: Reusable components for loan display and form elements

### Backend Integration
- Utilizes existing `LoanController` and `LoanService`
- Integrates with customer service for customer selection
- Supports file upload for item images
- Maintains tenant isolation for multi-tenancy

## Components and Interfaces

### 1. Loan List Page (`/loans`)
```typescript
interface LoansPageProps {}

interface LoanListItem {
  id: string
  customerName: string
  loanAmount: number
  interestRate: number
  status: 'active' | 'closed' | 'defaulted'
  loanDate: string
  tenure: number
  tenureType: 'days' | 'months'
}
```

**Features:**
- Paginated loan list with search functionality
- Loan cards showing key information
- Navigation to loan details
- Filter by status
- Search by customer name or loan ID

### 2. Add Loan Page (`/loans/add`)
```typescript
interface AddLoanPageProps {}

interface LoanFormData {
  customerId: string
  loanDate: string
  tenureType: 'days' | 'months'
  tenure: number
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly'
  interestRate: number
  interestType: 'simple' | 'compound'
  loanAmount: number
  items: LoanItemInput[]
}

interface LoanItemInput {
  itemName: string
  itemType: string
  itemWorth: number
  netWeight: number
  grossWeight: number
  image?: File
}
```

**Form Sections:**
1. **Customer Selection**: Dropdown with search functionality
2. **Loan Details**: Date, tenure, interest settings, loan amount
3. **Items Section**: Dynamic list of items with image upload
4. **Submit Button**: With validation and loading states

### 3. Loan Service
```typescript
interface LoanService {
  getLoans(page: number, limit: number, search?: string): Promise<ApiResponse<PaginatedLoansResponse>>
  createLoan(loanData: LoanFormData, itemImages: File[]): Promise<ApiResponse<Loan>>
  getLoanById(id: string): Promise<ApiResponse<Loan>>
}
```

### 4. Type Alignment
Update frontend types to match backend structure:

```typescript
// Updated frontend types to match backend
export interface Loan {
  id: string
  tenantId: string
  customerId: string
  loanDate: string
  tenureType: 'days' | 'months'
  tenure: number
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly'
  interestRate: number
  interestType: 'simple' | 'compound'
  items: LoanItem[]
  transactions: Transaction[]
  loanAmount: number
  createdAt: string
  updatedAt: string
}

export interface LoanItem {
  itemName: string
  itemType: string
  itemWorth: number
  netWeight: number
  grossWeight: number
  imageUrl: string
}
```

## Data Models

### Loan Creation Flow
1. **Customer Selection**: Load customers from existing customer service
2. **Form Validation**: Client-side validation with real-time feedback
3. **Item Management**: Dynamic item addition/removal with image upload
4. **Submission**: Multi-part form data with loan details and item images
5. **Response Handling**: Success/error feedback with navigation

### Validation Rules
- **Customer**: Required selection from existing customers
- **Loan Date**: Required, defaults to today, cannot be future date
- **Tenure**: Required positive integer, max 120 for months, max 3650 for days
- **Interest Rate**: Required, 0.1% to 100%
- **Loan Amount**: Required positive number, min ₹100
- **Items**: At least one item required
- **Item Fields**: All fields required, weights must be positive numbers

## Error Handling

### Client-Side Validation
- Real-time field validation with error messages
- Form-level validation before submission
- Clear error state indicators

### API Error Handling
- Network error handling with retry options
- Validation error display from backend
- Success/failure toast notifications
- Loading states during API calls

## Testing Strategy

### Unit Tests
- Form validation logic
- Loan service API calls
- Component rendering and interactions
- Type safety verification

### Integration Tests
- End-to-end loan creation flow
- Customer selection integration
- File upload functionality
- API response handling

### User Acceptance Tests
- Complete loan creation workflow
- Form validation scenarios
- Error handling scenarios
- Mobile responsiveness

## Performance Considerations

### Optimization Strategies
- Lazy loading for customer dropdown
- Image compression for item uploads
- Debounced search functionality
- Pagination for large loan lists
- Memoization for expensive calculations

### Loading States
- Skeleton loaders for loan list
- Progress indicators for form submission
- Image upload progress feedback
- Disabled states during API calls

## Security Considerations

### Data Protection
- Tenant isolation for all loan operations
- Input sanitization and validation
- Secure file upload handling
- Authentication required for all operations

### Access Control
- User authentication verification
- Tenant-based data filtering
- Role-based access if implemented
- Audit logging for loan operations