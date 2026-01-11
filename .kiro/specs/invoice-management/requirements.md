# Requirements Document

## Introduction

This feature introduces a comprehensive invoice management system to the application. The system will allow users to create, manage, and track invoices independently from the existing loan/collection system. Users will be able to manually enter invoice details including customer information, itemized products/services with weight-based pricing, and automatically calculate totals. The invoice system will maintain its own separate collection in Firestore, ensuring clear separation of concerns from existing business logic.

## Requirements

### Requirement 1: Invoice Data Model

**User Story:** As a business owner, I want to store invoice information in a separate collection, so that invoices are managed independently from loans and other collections.

#### Acceptance Criteria

1. WHEN the system initializes THEN it SHALL create a separate "invoices" collection in Firestore
2. WHEN an invoice is created THEN the system SHALL store the following fields: invoiceNumber, date, customerName, address, mobile, items (array), totalAmount, createdAt, updatedAt, tenantId
3. WHEN an invoice item is stored THEN it SHALL contain: description, weight, rate, total
4. IF a user is authenticated THEN the system SHALL associate invoices with their tenantId
5. WHEN storing invoice data THEN the system SHALL validate all required fields before saving

### Requirement 2: Invoice Creation Page

**User Story:** As a user, I want a dedicated page to create invoices, so that I can generate invoices separately from the loan management workflow.

#### Acceptance Criteria

1. WHEN a user navigates to the invoices section THEN the system SHALL display a dedicated invoice creation page
2. WHEN the invoice page loads THEN it SHALL display a form with fields for invoice number, date, customer name, address, and mobile number
3. WHEN the page is accessed THEN it SHALL be separate from existing customer and loan pages
4. WHEN the user is on the invoice page THEN the system SHALL provide clear navigation back to other sections
5. WHEN the form is displayed THEN it SHALL use a clean, professional layout suitable for invoice creation

### Requirement 3: Invoice Form - Basic Information

**User Story:** As a user, I want to enter basic invoice information, so that I can identify and track each invoice.

#### Acceptance Criteria

1. WHEN the invoice form loads THEN it SHALL display input fields for invoice number, date, customer name, address, and mobile number
2. WHEN a user enters an invoice number THEN the system SHALL accept alphanumeric characters
3. WHEN a user selects a date THEN the system SHALL provide a date picker with the current date as default
4. WHEN a user enters customer information THEN the system SHALL validate the mobile number format
5. WHEN required fields are empty THEN the system SHALL prevent form submission and display validation errors
6. WHEN the user enters data THEN all fields SHALL be manually entered (no auto-fetch from existing customers)

### Requirement 4: Invoice Items Management

**User Story:** As a user, I want to add multiple items to an invoice with weight-based pricing, so that I can create detailed itemized invoices.

#### Acceptance Criteria

1. WHEN the invoice form is displayed THEN it SHALL include a section for adding invoice items
2. WHEN a user adds an item THEN the system SHALL provide fields for description, weight, and rate
3. WHEN weight and rate are entered THEN the system SHALL automatically calculate the item total (weight × rate)
4. WHEN a user clicks "Add Item" THEN the system SHALL add the item to the invoice items list
5. WHEN multiple items are added THEN the system SHALL display all items in a table format
6. WHEN an item is added THEN the system SHALL allow the user to remove it before submission
7. WHEN items are displayed THEN each item SHALL show description, weight, rate, and calculated total

### Requirement 5: Invoice Total Calculation

**User Story:** As a user, I want to see the total amount of the invoice automatically calculated, so that I can verify the invoice total before saving.

#### Acceptance Criteria

1. WHEN items are added to the invoice THEN the system SHALL automatically calculate the sum of all item totals
2. WHEN an item is removed THEN the system SHALL recalculate the total amount
3. WHEN the total is calculated THEN it SHALL be displayed prominently on the form
4. WHEN the total is displayed THEN it SHALL be formatted as currency with appropriate decimal places
5. WHEN no items are added THEN the total SHALL display as zero

### Requirement 6: Invoice Submission and Storage

**User Story:** As a user, I want to save completed invoices to the database, so that I can maintain a record of all invoices.

#### Acceptance Criteria

1. WHEN a user completes the invoice form THEN the system SHALL provide a "Save" or "Create Invoice" button
2. WHEN the save button is clicked AND all required fields are valid THEN the system SHALL save the invoice to Firestore
3. WHEN saving an invoice THEN the system SHALL include timestamps (createdAt, updatedAt)
4. WHEN an invoice is successfully saved THEN the system SHALL display a success message
5. WHEN an invoice save fails THEN the system SHALL display an error message with details
6. WHEN an invoice is saved THEN the system SHALL clear the form for a new invoice entry
7. IF the save operation fails THEN the system SHALL retain the entered data so the user can retry

### Requirement 7: Form Validation and Error Handling

**User Story:** As a user, I want clear validation messages, so that I can correct any errors before submitting the invoice.

#### Acceptance Criteria

1. WHEN required fields are empty THEN the system SHALL display field-specific error messages
2. WHEN the mobile number format is invalid THEN the system SHALL display a validation error
3. WHEN an item is added without all required fields THEN the system SHALL prevent adding the item and show an error
4. WHEN validation errors exist THEN the system SHALL prevent form submission
5. WHEN a user corrects an error THEN the system SHALL clear the error message for that field
6. WHEN the form has validation errors THEN the system SHALL highlight the fields with errors

### Requirement 8: User Interface and Experience

**User Story:** As a user, I want an intuitive and responsive invoice form, so that I can quickly create invoices on any device.

#### Acceptance Criteria

1. WHEN the invoice form is displayed THEN it SHALL be responsive and work on mobile, tablet, and desktop devices
2. WHEN a user interacts with the form THEN it SHALL provide immediate visual feedback
3. WHEN the form is displayed THEN it SHALL follow the existing application's design system and styling
4. WHEN items are added THEN the items table SHALL be scrollable if it exceeds the viewport
5. WHEN the user is entering data THEN the form SHALL provide appropriate input types (number for weight/rate, tel for mobile, etc.)
6. WHEN the form is in use THEN it SHALL provide clear labels and placeholders for all fields
