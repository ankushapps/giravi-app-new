# Implementation Plan

- [x] 1. Set up backend types and data models





  - Add Invoice, InvoiceInput, InvoiceItemData, and InvoiceItemInput interfaces to `apps/functions/src/types/index.ts`
  - Add PaginatedInvoices interface for pagination support
  - _Requirements: 1.2, 1.3_

- [x] 2. Create InvoiceService for business logic





  - Create `apps/functions/src/services/InvoiceService.ts`
  - Implement createInvoice method with validation and Firestore storage
  - Implement getInvoiceById method with tenant validation
  - Implement getAllInvoices method with pagination
  - Implement calculateInvoiceTotal helper method
  - Implement validateInvoiceData helper method
  - _Requirements: 1.1, 1.4, 1.5, 6.2, 6.3_

- [x] 3. Create InvoiceController for API endpoints





  - Create `apps/functions/src/controllers/InvoiceController.ts`
  - Implement POST /api/invoices endpoint for creating invoices
  - Implement GET /api/invoices/:id endpoint for fetching invoice by ID
  - Implement GET /api/invoices endpoint for listing invoices with pagination
  - Add authentication middleware integration
  - Add error handling and response formatting
  - _Requirements: 2.1, 2.3, 6.2, 6.4, 6.5_

- [x] 4. Register invoice routes in Express app





  - Update `apps/functions/src/index.ts` to register invoice routes
  - Ensure authentication middleware is applied
  - _Requirements: 2.1_

- [x] 5. Add frontend type definitions





  - Add Invoice, InvoiceItem, InvoiceInput, InvoiceItemInput interfaces to `apps/web/src/types/index.ts`
  - Add PaginatedInvoicesResponse interface
  - _Requirements: 3.1, 4.1_

- [x] 6. Create InvoiceService API client





  - Create `apps/web/src/services/invoiceService.ts`
  - Implement createInvoice API call
  - Implement getInvoiceById API call
  - Implement getAllInvoices API call with pagination
  - Add error handling and response parsing
  - _Requirements: 6.2, 6.5_

- [x] 7. Create InvoiceItemRow component





  - Create `apps/web/src/components/invoice/InvoiceItemRow.tsx`
  - Add input fields for description, weight, and rate
  - Implement auto-calculation of total (weight × rate)
  - Add remove button functionality
  - Add validation feedback display
  - _Requirements: 4.2, 4.3, 4.7_

- [x] 8. Create InvoicePage component





  - Create `apps/web/src/pages/InvoicePage.tsx`
  - Add form fields for invoice number, date, customer name, address, and mobile
  - Implement date picker for invoice date
  - Add items section with dynamic item management
  - Implement "Add Item" functionality
  - Implement item removal functionality
  - Add real-time total calculation display
  - _Requirements: 2.2, 2.5, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4_

- [x] 9. Implement form validation





  - Add validation for required fields (invoice number, date, customer name, address, mobile)
  - Add mobile number format validation (10 digits)
  - Add validation for at least one item
  - Add validation for item fields (description, weight, rate must be positive)
  - Display field-specific error messages
  - Prevent form submission when validation fails
  - _Requirements: 3.4, 3.5, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [x] 10. Implement invoice submission





  - Add form submit handler in InvoicePage
  - Call InvoiceService.createInvoice with form data
  - Display success message on successful creation
  - Display error message on failure
  - Clear form after successful submission
  - Retain data on failure for retry
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

- [x] 11. Add responsive design and styling





  - Apply Material-UI components and styling
  - Ensure responsive layout for mobile, tablet, and desktop
  - Add appropriate input types (number for weight/rate, tel for mobile)
  - Add clear labels and placeholders
  - Make items table scrollable on small screens
  - Follow existing application design system
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

- [x] 12. Add invoice route to application





  - Update `apps/web/src/App.tsx` to add /invoices route
  - Add protected route wrapper for authentication
  - Optionally add navigation item to bottom navigation
  - _Requirements: 2.1, 2.4_

- [ ] 13. Update Firestore indexes




  - Add composite indexes for invoices collection in `infra/firestore.indexes.json`
  - Add index for tenantId + createdAt (descending)
  - Add index for tenantId + invoiceNumber
  - _Requirements: 1.1_

- [x] 14. Update Firestore security rules





  - Add security rules for invoices collection in `infra/firestore.rules`
  - Implement tenant-based read access control
  - Implement tenant-based create access control with createdBy validation
  - Implement tenant-based update access control
  - Implement tenant-based delete access control
  - _Requirements: 1.4_

- [ ] 15. Deploy and verify
  - Deploy Firestore indexes
  - Deploy Firestore security rules
  - Deploy backend functions
  - Deploy frontend application
  - Verify invoice creation flow end-to-end
  - _Requirements: All_
