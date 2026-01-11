# Requirements Document

## Introduction

This feature involves creating a comprehensive loan management system that allows users to view existing loans and create new loans with detailed item information. The system includes a loan list page for viewing all loans and an add loan page with customer selection, loan details, and item management capabilities.

## Requirements

### Requirement 1

**User Story:** As a user, I want to view a list of all loans, so that I can see an overview of all active and completed loans in the system.

#### Acceptance Criteria

1. WHEN the user navigates to the loans page THEN the system SHALL display a list of all loans
2. WHEN displaying loans THEN each loan SHALL show customer name, loan amount, interest rate, and status
3. WHEN displaying loans THEN the system SHALL support pagination for large datasets
4. WHEN displaying loans THEN the system SHALL provide search functionality by customer name or loan ID
5. WHEN a loan item is clicked THEN the system SHALL navigate to the loan details page

### Requirement 2

**User Story:** As a user, I want to create a new loan with customer selection and loan details, so that I can record new loan transactions in the system.

#### Acceptance Criteria

1. WHEN the user accesses the add loan page THEN the system SHALL provide a customer selection dropdown
2. WHEN selecting a customer THEN the system SHALL populate customer information automatically
3. WHEN entering loan details THEN the system SHALL provide fields for loan date, tenure type, tenure, interest calculation type, interest rate, interest type, and loan amount
4. WHEN the page loads THEN the loan date field SHALL default to today's date
5. WHEN submitting the form THEN the system SHALL validate all required fields before processing

### Requirement 3

**User Story:** As a user, I want to add multiple items to a loan with detailed information, so that I can record what items are being used as collateral.

#### Acceptance Criteria

1. WHEN creating a loan THEN the system SHALL allow adding multiple items
2. WHEN adding an item THEN the system SHALL require item name, item type, item worth, net weight, and gross weight
3. WHEN adding an item THEN the system SHALL support image upload for each item
4. WHEN adding items THEN the system SHALL provide an "Add Another Item" button to add multiple items
5. WHEN removing items THEN the system SHALL allow deletion of individual items

### Requirement 4

**User Story:** As a user, I want comprehensive client-side validation on the loan form, so that I can catch errors before submitting the form.

#### Acceptance Criteria

1. WHEN entering loan details THEN the system SHALL validate that all required fields are filled
2. WHEN entering numeric values THEN the system SHALL validate that they are positive numbers
3. WHEN entering interest rate THEN the system SHALL validate it's within reasonable bounds (0-100%)
4. WHEN entering tenure THEN the system SHALL validate it's a positive integer
5. WHEN submitting the form THEN the system SHALL display clear error messages for any validation failures

### Requirement 5

**User Story:** As a user, I want the loan form to have a clean, intuitive design matching the provided mockup, so that I can efficiently create loans.

#### Acceptance Criteria

1. WHEN viewing the add loan page THEN the layout SHALL match the provided design mockup
2. WHEN using form controls THEN they SHALL be properly styled with consistent spacing and typography
3. WHEN viewing on mobile devices THEN the form SHALL be responsive and usable
4. WHEN interacting with dropdowns THEN they SHALL provide clear options and proper selection feedback
5. WHEN submitting the form THEN the submit button SHALL provide loading state feedback

### Requirement 6

**User Story:** As a developer, I want proper type alignment between frontend and backend, so that the system maintains type safety and consistency.

#### Acceptance Criteria

1. WHEN defining loan types THEN the frontend types SHALL match the backend API structure
2. WHEN making API calls THEN the system SHALL use proper TypeScript interfaces
3. WHEN handling responses THEN the system SHALL properly type API responses
4. WHEN validating data THEN the system SHALL use consistent validation rules between frontend and backend
5. WHEN developing THEN the system SHALL maintain type safety throughout the loan creation flow