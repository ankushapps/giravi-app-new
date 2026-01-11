# Implementation Plan

- [x] 1. Update frontend types to match backend loan structure


  - Update loan-related interfaces in `apps/web/src/types/index.ts` to match backend types
  - Ensure type consistency between `LoanInput`, `Loan`, and `LoanItem` interfaces
  - Add proper TypeScript types for API responses
  - _Requirements: 6.1, 6.2, 6.3_



- [x] 2. Create loan service for API integration



  - Create `apps/web/src/services/loanService.ts` with methods for loan operations
  - Implement `getLoans`, `createLoan`, and `getLoanById` methods
  - Add proper error handling and response typing
  - Include support for multipart form data for image uploads

  - _Requirements: 6.2, 6.3, 6.4_

- [x] 3. Create loan list page with search and pagination

  - Create `apps/web/src/pages/Loans.tsx` for displaying loan list
  - Implement pagination controls and search functionality
  - Add loan cards showing customer name, amount, interest rate, and status
  - Include navigation to add loan page and loan details
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 4. Create loan card component for reusable loan display


  - Create `apps/web/src/components/loans/LoanCard.tsx` component
  - Display key loan information in card format
  - Include click handler for navigation to loan details
  - Add proper styling and responsive design
  - _Requirements: 1.2, 5.2, 5.4_

- [x] 5. Create customer selection component with search


  - Create `apps/web/src/components/loans/CustomerSelector.tsx` component
  - Implement dropdown with search functionality for customer selection
  - Integrate with existing customer service to load customer data
  - Add proper loading states and error handling
  - _Requirements: 2.1, 2.2, 5.4_

- [x] 6. Create loan form component with validation


  - Create `apps/web/src/components/loans/LoanForm.tsx` component
  - Implement form fields for loan date, tenure, interest settings, and amount
  - Set loan date default to today's date
  - Add comprehensive client-side validation with error messages
  - _Requirements: 2.3, 2.4, 4.1, 4.2, 4.3, 4.4_

- [x] 7. Create dynamic item management component



  - Create `apps/web/src/components/loans/ItemManager.tsx` component
  - Implement dynamic addition and removal of loan items
  - Add form fields for item name, type, worth, net weight, and gross weight
  - Include image upload functionality for each item
  - Add "Add Another Item" button and item deletion capability
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 8. Create add loan page integrating all components


  - Create `apps/web/src/pages/AddLoan.tsx` page
  - Integrate CustomerSelector, LoanForm, and ItemManager components
  - Implement form submission with proper validation
  - Add loading states and success/error feedback
  - Match the provided design mockup layout
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 5.1, 5.2, 5.5_



- [ ] 9. Add comprehensive form validation logic
  - Implement validation functions for all loan form fields
  - Add real-time validation with error message display
  - Validate numeric inputs, date ranges, and required fields
  - Ensure validation rules match backend requirements



  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 6.4_

- [ ] 10. Implement file upload handling for item images
  - Add image upload functionality with preview
  - Implement image compression and validation
  - Handle multiple file uploads for multiple items
  - Add progress indicators and error handling for uploads
  - _Requirements: 3.3, 5.5_

- [x] 11. Add routing and navigation for loan pages


  - Update `apps/web/src/App.tsx` or routing configuration to include loan routes
  - Add navigation links in main navigation to access loan pages
  - Implement proper route protection and authentication checks
  - Add breadcrumb navigation for better user experience
  - _Requirements: 1.5, 2.1_



- [ ] 12. Style components to match design mockup
  - Apply consistent styling to all loan-related components
  - Ensure responsive design for mobile and desktop
  - Match the provided design mockup for add loan page
  - Add proper spacing, typography, and color scheme



  - Implement loading states and interactive feedback
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [ ] 13. Add error handling and user feedback
  - Implement toast notifications for success and error states
  - Add proper error boundaries for component error handling
  - Include retry mechanisms for failed API calls
  - Add confirmation dialogs for destructive actions
  - _Requirements: 4.5, 5.5_
