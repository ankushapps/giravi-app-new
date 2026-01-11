# Giravi Admin UI - Design Document

## Overview

The Giravi Admin UI is a modern React-based web application built with Vite, TypeScript, and Tailwind CSS. It provides a comprehensive dashboard for loan officers to manage customers, loans, and transactions with seamless integration to the Firebase-based backend API.

## Architecture

### Technology Stack
- **Frontend Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS for utility-first styling
- **Routing**: React Router DOM for client-side navigation
- **State Management**: React Query for server state and React Hook Form for form state
- **Authentication**: Firebase Auth SDK
- **HTTP Client**: Axios for API communication
- **UI Components**: Custom components with Lucide React icons
- **Notifications**: React Hot Toast for user feedback

### Application Structure
```
src/
├── components/          # Reusable UI components
│   ├── ui/             # Base UI components (Button, Input, etc.)
│   ├── forms/          # Form components
│   ├── layout/         # Layout components (Header, Sidebar, etc.)
│   └── features/       # Feature-specific components
├── pages/              # Page components
├── hooks/              # Custom React hooks
├── services/           # API services and utilities
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
├── contexts/           # React contexts
└── assets/             # Static assets
```

## Components and Interfaces

### Core Components

#### 1. Authentication Components
- **LoginForm**: Firebase authentication with email/password
- **AuthGuard**: Route protection component
- **AuthProvider**: Authentication context provider

#### 2. Layout Components
- **DashboardLayout**: Main application layout with bottom navigation like mobile and header
- **bottom navigation**: Navigation menu with active state management
- **Header**: branding with user logout

#### 3. UI Components
- **Button**: Configurable button with variants and loading states
- **Input**: Form input with validation styling
- **Modal**: Reusable modal component
- **Table**: Data table with sorting and pagination
- **Card**: Content container component
- **Badge**: Status and category indicators
- **LoadingSpinner**: Loading state indicator

#### 4. Feature Components
- **CustomerList**: Customer management table
- **CustomerForm**: Customer creation/editing form
- **LoanList**: Loan management table
- **LoanForm**: Loan creation form with items and calculations
- **TransactionList**: Transaction history display
- **TransactionForm**: Transaction recording form
- **Dashboard**: Analytics and metrics overview

### Data Models

#### Customer Interface
```typescript
interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
  aadharCard?: string;
  panCard?: string;
  createdAt: string;
  updatedAt: string;
}
```

#### Loan Interface
```typescript
interface Loan {
  id: string;
  customerId: string;
  customer?: Customer;
  loanAmount: number;
  interestRate: number;
  tenure: number;
  tenureType: 'days' | 'months';
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
  interestType: 'simple' | 'compound';
  items: LoanItem[];
  transactions: Transaction[];
  paymentSchedule?: PaymentSchedule[];
  status: 'active' | 'closed' | 'defaulted';
  createdAt: string;
  updatedAt: string;
}
```

#### Transaction Interface
```typescript
interface Transaction {
  id: string;
  loanId: string;
  type: 'payment' | 'interest' | 'penalty' | 'adjustment';
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'cheque' | 'upi';
  note?: string;
  date: string;
  createdAt: string;
}
```

## Error Handling

### Error Boundaries
- **GlobalErrorBoundary**: Catches and displays application-level errors
- **PageErrorBoundary**: Handles page-specific errors with retry options

### API Error Handling
- **Network Errors**: Retry mechanism with exponential backoff
- **Authentication Errors**: Automatic token refresh and re-authentication
- **Validation Errors**: Form-level error display with field highlighting
- **Server Errors**: User-friendly error messages with support contact

### User Feedback
- **Toast Notifications**: Success, error, and info messages
- **Loading States**: Skeleton loaders and spinners
- **Empty States**: Helpful messages when no data is available
- **Confirmation Dialogs**: For destructive actions

## Testing Strategy

### Unit Testing
- **Component Testing**: React Testing Library for component behavior
- **Hook Testing**: Custom hooks with mock data
- **Utility Testing**: Pure function testing with Jest
- **Service Testing**: API service mocking and error scenarios

### Integration Testing
- **User Flow Testing**: Complete user journeys from login to data management
- **API Integration**: End-to-end testing with backend API
- **Authentication Flow**: Login, logout, and protected route testing
- **Form Submission**: Complete form workflows with validation

### E2E Testing
- **Critical Paths**: Customer creation, loan processing, transaction recording
- **Cross-browser Testing**: Chrome, Firefox, Safari compatibility
- **Mobile Testing**: Responsive design validation
- **Performance Testing**: Load times and user interaction responsiveness

## Security Considerations

### Authentication Security
- **Token Management**: Secure storage and automatic refresh
- **Route Protection**: All admin routes require authentication
- **Session Management**: Proper logout and session cleanup
- **CSRF Protection**: Token-based request authentication

### Data Security
- **Input Validation**: Client-side validation with server-side verification
- **XSS Prevention**: Proper data sanitization and encoding
- **File Upload Security**: Type and size validation for document uploads
- **API Security**: Proper error handling without information leakage

## Performance Optimization

### Code Splitting
- **Route-based Splitting**: Lazy loading for page components
- **Component Splitting**: Dynamic imports for heavy components
- **Library Splitting**: Separate chunks for third-party libraries

### Caching Strategy
- **API Caching**: React Query for intelligent data caching
- **Asset Caching**: Browser caching for static assets
- **Image Optimization**: Lazy loading and responsive images

### Bundle Optimization
- **Tree Shaking**: Unused code elimination
- **Minification**: Production build optimization
- **Compression**: Gzip compression for assets

## Accessibility

### WCAG Compliance
- **Keyboard Navigation**: Full keyboard accessibility
- **Screen Reader Support**: Proper ARIA labels and roles
- **Color Contrast**: WCAG AA compliant color schemes
- **Focus Management**: Visible focus indicators and logical tab order

### Responsive Design
- **Mobile First**: Progressive enhancement from mobile to desktop
- **Touch Targets**: Minimum 44px touch targets for mobile
- **Viewport Optimization**: Proper viewport meta tags and responsive breakpoints

## Deployment and DevOps

### Build Process
- **Development**: Vite dev server with hot module replacement
- **Production**: Optimized build with code splitting and minification
- **Environment Configuration**: Environment-specific API endpoints and settings

### Hosting
- **Firebase Hosting**: Static site hosting with CDN
- **Custom Domain**: Production domain configuration
- **SSL/TLS**: Automatic HTTPS with Firebase hosting

### CI/CD Pipeline
- **Build Automation**: Automated builds on code changes
- **Testing**: Automated test execution in CI pipeline
- **Deployment**: Automated deployment to staging and production environments
- **Monitoring**: Error tracking and performance monitoring