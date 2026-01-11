# Implementation Plan

- [x] 1. Set up Express.js infrastructure and dependencies

  - Install required npm packages (express, cors, multer, joi, uuid)
  - Configure TypeScript interfaces for all data models
  - Create basic Express app structure within Firebase Function
  - Set up CORS and JSON parsing middleware
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 2. Create core data models and validation utilities
  - Define TypeScript interfaces for Customer, Loan, Item, and Transaction models
  - Create validation schemas using Joi for input validation
  - Implement custom error classes (ValidationError, NotFoundError)
  - Create response wrapper utilities for consistent API responses
  - _Requirements: 5.3, 6.3, 6.1_

- [x] 3. Implement file upload service with Cloud Storage integration
  - Create FileUploadService class with file validation methods
  - Implement file type and size validation logic
  - Create file upload functionality to Cloud Storage with organized folder structure
  - Generate secure download URLs for uploaded files
  - Write unit tests for file upload service methods
  - _Requirements: 1.2, 1.3, 2.3, 5.4_

- [x] 4. Build customer management functionality

  - [x] 4.1 Create CustomerService class with Firestore integration
    - Implement createCustomer method with document upload handling
    - Implement getCustomerById method for customer retrieval
    - Add customer data validation and sanitization
    - Write unit tests for CustomerService methods
    - _Requirements: 1.1, 1.4, 1.5_

  - [x] 4.2 Implement customer API endpoints and controller
    - Create CustomerController with POST /api/customers endpoint
    - Create CustomerController with GET /api/customers/:id endpoint
    - Create CustomerController with GET /api/customers endpoint to get all customers
    - Integrate multer middleware for handling multipart form data
    - Add error handling and response formatting
    - Write integration tests for customer endpoints
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 5. Build loan management functionality

  - [x] 5.1 Create LoanService class with business logic
    - Implement createLoan method with item processing and image uploads
    - Implement getLoanById method for complete loan retrieval
    - Create calculateTotalAmount utility for summing item loan amounts
    - Create createInitialTransaction method for automatic loan creation transaction
    - Write unit tests for LoanService methods
    - _Requirements: 2.1, 2.4, 2.5, 2.6_

  - [x] 5.2 Implement loan API endpoints and controller
    - Create LoanController with POST /api/loans endpoint
    - Create LoanController with GET /api/loans/:id endpoint
    - Handle multiple item image uploads in loan creation
    - Add comprehensive error handling for loan operations
    - Write integration tests for loan endpoints
    - _Requirements: 2.1, 2.2, 2.3, 2.6_

- [x] 6. Build transaction management functionality

  - [x] 6.1 Create TransactionService class
    - Implement addTransaction method to append transactions to existing loans
    - Create transaction validation logic for all supported transaction types
    - Add validation for payment methods and transaction amounts
    - _Requirements: 3.1, 3.2, 3.3, 3.5_

  - [x] 6.2 Implement transaction API endpoint and controller
    - Create TransactionController with POST /api/loans/:loanId/transactions endpoint
    - Integrate transaction validation and loan updating logic
    - Add error handling for invalid loan IDs and transaction data
    - _Requirements: 3.1, 3.4, 3.5_

- [x] 7. Implement comprehensive error handling and middleware

  - Create global error handling middleware for Express app
  - Implement request logging middleware with structured logging
  - Add input sanitization middleware for security
  - Create validation middleware that uses Joi schemas
  - _Requirements: 6.1, 6.2, 6.4, 6.5_

- [x] 8. Implement Firebase Authentication middleware and multi-tenancy



  - Create authentication middleware to verify Firebase ID tokens from mobile app requests
  - Extract Authorization header and validate Bearer token format (Bearer <token>)
  - Use Firebase Admin SDK to verify ID tokens and extract user information
  - Implement tenant ID extraction strategy (using user UID as tenant ID or custom claims)
  - Add tenant ID validation and extraction utilities
  - Update all API endpoints to require authentication via middleware
  - Create tenant-based data isolation patterns
  - Handle authentication errors and return appropriate HTTP status codes (401, 403)
  - _Requirements: 5.1, 5.2_

- [x] 8.1 Create mobile app authentication integration utilities

  - Create TypeScript interfaces for authenticated request context
  - Add request extension to include authenticated user and tenant information
  - Create utility functions to extract tenant ID from different authentication strategies
  - Document the expected mobile app authentication flow and token format
  - Create example requests showing how mobile app should send authenticated requests
  - _Requirements: 5.1, 5.2_

- [x] 9. Update data models and services for multi-tenancy



  - Add tenantId field to Customer, Loan, and Transaction data models
  - Update CustomerService to filter and save data by tenant ID
  - Update LoanService to filter and save data by tenant ID
  - Update TransactionService to filter and save data by tenant ID
  - Modify all database queries to include tenant ID filtering
  - _Requirements: 1.1, 2.1, 3.1, 5.1_




- [ ] 10. Update controllers for tenant-aware operations
  - Modify CustomerController to extract tenant ID from authenticated user
  - Modify LoanController to extract tenant ID from authenticated user
  - Modify TransactionController to extract tenant ID from authenticated user

  - Add tenant ID validation in all controller methods
  - Update error handling for tenant-related authorization issues
  - _Requirements: 1.1, 2.1, 3.1, 5.1_

- [ ] 11. Update file upload service for tenant-based storage
  - Modify FileUploadService to organize files by tenant ID



  - Update Cloud Storage folder structure to include tenant isolation

  - Update file upload paths for customer documents and loan item images
  - Ensure tenant-based access control for uploaded files
  - _Requirements: 1.2, 1.3, 2.3, 5.2_

- [ ] 12. Enhance customer document upload functionality
  - Integrate FileUploadService with CustomerController for Aadhar and PAN card uploads
  - Update customer creation endpoint to handle multipart form data with document files
  - Add document URL fields to customer data model storage
  - Test document upload workflow with proper file validation and tenant isolation
  - _Requirements: 1.2, 1.3, 5.4_

- [x] 13. Implement interest calculation and payment scheduling



  - Create InterestCalculationService to handle different interest calculation types
  - Implement payment schedule generation based on tenure and interest calculation type
  - Add methods to calculate next payment dates and amounts
  - Integrate interest calculations with loan creation process
  - Ensure tenant isolation for interest calculation data
  - _Requirements: 2.7_


- [ ] 14. Set up Firebase security rules for multi-tenant architecture
  - Create infra/firestore.rules with tenant-based access control rules
  - Create infra/storage.rules with tenant-based file access rules
  - Create infra/firestore.indexes.json for optimized multi-tenant queries
  - Update firebase.json configuration to reference infra/ files
  - Configure Firebase emulator to use the new rules structure
  - Test security rules with Firebase Emulator Suite for multi-tenant scenarios
  - Validate that users can only access their tenant's data
  - _Requirements: 5.1, 5.2_

- [ ] 15. Set up emulator seed data and local development environment
  - Create emulator-seed/firestore-seed.json with sample multi-tenant data
  - Create emulator-seed/auth-seed.json with test users for different tenants
  - Create emulator-seed/storage-seed/ directory with sample files
  - Write JavaScript/TypeScript scripts to populate emulator with seed data
  - Configure Firebase emulator to automatically load seed data on startup
  - Create npm scripts for resetting and reseeding emulator data
  - Document local development setup and data seeding process

  - _Requirements: 4.5, 6.4_

- [ ] 15.1 Create comprehensive test suite with authentication
  - Set up Jest testing framework with Firebase Test SDK and authentication mocking
  - Create mock Firebase ID tokens for testing different tenant scenarios
  - Create test fixtures and mock data for multi-tenant testing scenarios
  - Write integration tests for all API endpoints with proper Authorization headers
  - Test authentication middleware with valid and invalid tokens
  - Create end-to-end tests that validate tenant isolation between different users
  - Set up Firebase Emulator Suite for local testing with authentication
  - Test mobile app authentication flow integration
  - _Requirements: 4.5, 6.4_

- [x] 16. Restructure project into monorepo architecture



  - Create new monorepo root structure with proper workspace configuration
  - Move existing giravi-backend/functions to apps/functions in monorepo
  - Set up root-level package.json with workspace management (npm workspaces or yarn workspaces)
  - Create apps/web directory structure for future React/Next.js UI
  - Move Firebase configuration files (.firebaserc, firebase.json) to monorepo root
  - Create infra/ directory with firestore.rules, storage.rules, firestore.indexes.json
  - Set up emulator-seed/ directory with JSON/JS scripts for local data seeding


  - Update all import paths and build configurations for monorepo structure
  - _Requirements: 4.1, 4.2_


- [ ] 17. Configure monorepo tooling and development workflow
  - Set up shared TypeScript configuration across workspaces
  - Configure ESLint and Prettier for consistent code formatting across apps
  - Set up shared dependencies and dev dependencies at root level




  - Create npm scripts for building, testing, and deploying from monorepo root
  - Configure Firebase CLI to work with monorepo structure
  - Set up development scripts for running emulators and local development
  - Create documentation for monorepo development workflow
  - _Requirements: 4.1, 4.2_

- [ ] 18. Integrate all components and finalize multi-tenant API function
  - Wire all controllers and services into main Express app with authentication
  - Update main index.ts to export the complete authenticated API function
  - Add comprehensive logging for all operations including tenant context
  - Perform final integration testing with all endpoints and tenant isolation
  - Deploy and test in Firebase environment with authentication from monorepo
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2_