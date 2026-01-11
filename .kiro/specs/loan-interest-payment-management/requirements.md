# Requirements Document

## Introduction

This feature enhances the gold loan management system with comprehensive interest calculation, EMI/payment schedule tracking, and transaction management capabilities. The system needs to handle various real-world scenarios including different interest calculation methods, flexible payment schedules, partial payments, overpayments, top-ups, and loan closures. The goal is to provide lenders with accurate financial tracking and customers with clear payment obligations.

## Requirements

### Requirement 1: Interest Calculation Engine

**User Story:** As a lender, I want the system to accurately calculate interest based on different methods (simple/compound) and frequencies (daywise/15-day wise/monthly), so that I can offer flexible loan products to my customers with clear per-period interest amounts.

#### Acceptance Criteria

1. WHEN a loan is created with simple interest type THEN the system SHALL calculate interest using the formula: Interest = (Principal × Rate × Time) / 100
2. WHEN a loan is created with compound interest type THEN the system SHALL calculate interest using the formula: A = P(1 + r/n)^(nt) where n is the compounding frequency
3. WHEN interest calculation type is "daywise" THEN the system SHALL calculate per-day interest as: (Principal × Rate) / 100 and display it as "₹X per day"
4. WHEN interest calculation type is "15-day wise" THEN the system SHALL calculate per-15-day interest as: (Principal × Rate) / 100 and display it as "₹X per 15 days"
5. WHEN interest calculation type is "monthly" THEN the system SHALL calculate per-month interest as: (Principal × Rate) / 100 and display it as "₹X per month"
6. WHEN tenure type is "months" THEN the system SHALL store tenure in months and convert to appropriate periods for interest calculation
7. WHEN tenure type is "days" THEN the system SHALL store tenure in days and convert to appropriate periods for interest calculation
8. WHEN displaying loan details THEN the system SHALL show: principal amount, total interest for full tenure, and per-period interest rate (e.g., "₹50 per day", "₹100 per 15 days", or "₹200 per month")
9. WHEN interest parameters are invalid THEN the system SHALL return validation errors with specific messages
10. WHEN calculating total interest for tenure THEN the system SHALL multiply per-period interest by number of periods based on calculation type
11. WHEN interest rate is 2% and calculation type is "daywise" with 40 days tenure THEN for ₹2,500 principal the system SHALL calculate ₹50 per day interest (total ₹2,000 for 40 days)
12. WHEN interest rate is 2% and calculation type is "monthly" with 6 months tenure THEN for ₹10,000 principal the system SHALL calculate ₹200 per month interest (total ₹1,200 for 6 months)

### Requirement 2: Payment Schedule Generation

**User Story:** As a lender, I want the system to automatically generate a payment schedule showing all EMI/installment due dates and amounts, so that I can track expected payments and communicate obligations to customers.

#### Acceptance Criteria

1. WHEN a loan is created THEN the system SHALL generate a complete payment schedule based on the interest calculation type
2. WHEN interest calculation type is "monthly" THEN the system SHALL create monthly installments with due dates on the same day each month
3. WHEN interest calculation type is "15-day wise" THEN the system SHALL create bi-monthly installments with due dates every 15 days
4. WHEN interest calculation type is "daywise" THEN the system SHALL create daily installments with consecutive due dates
5. WHEN generating schedule THEN each installment SHALL include: due date, principal amount, interest amount, total amount, and payment status
6. WHEN generating schedule THEN the system SHALL distribute the total principal and total interest across all installments
7. WHEN a loan has existing transactions THEN the system SHALL mark corresponding installments as paid in the schedule
8. WHEN all installments are paid THEN the system SHALL indicate the loan is fully paid

### Requirement 3: Transaction Recording and Management

**User Story:** As a lender, I want to record different types of transactions (interest payment, principal payment, top-up) with payment methods and notes, so that I can maintain accurate financial records.

#### Acceptance Criteria

1. WHEN a transaction is recorded THEN the system SHALL store: transaction ID, type, date, amount, payment method, and optional note
2. WHEN transaction type is "interest payment" THEN the system SHALL apply the amount toward outstanding interest
3. WHEN transaction type is "principal payment" THEN the system SHALL apply the amount toward outstanding principal
4. WHEN transaction type is "top-up" THEN the system SHALL increase the loan principal and recalculate the payment schedule
5. WHEN transaction type is "loan creation" THEN the system SHALL record the initial loan disbursement
6. WHEN payment method is provided THEN the system SHALL accept: cash, UPI, card, or bank transfer
7. WHEN a transaction is recorded THEN the system SHALL update the loan's updatedAt timestamp
8. WHEN a transaction is recorded THEN the system SHALL add it to the loan's transaction array

### Requirement 4: Payment Allocation Logic

**User Story:** As a lender, I want the system to intelligently allocate payments to interest first and then principal (or as specified), so that I can follow standard lending practices and maximize interest collection.

#### Acceptance Criteria

1. WHEN a payment is received THEN the system SHALL first allocate to overdue interest if any exists
2. WHEN overdue interest is fully paid THEN the system SHALL allocate remaining amount to current interest due
3. WHEN all interest is paid THEN the system SHALL allocate remaining amount to principal
4. WHEN a payment is less than the installment amount THEN the system SHALL record it as a partial payment
5. WHEN a payment exceeds the installment amount THEN the system SHALL apply excess to the next installment
6. WHEN a payment is recorded THEN the system SHALL update the payment schedule to reflect paid installments
7. WHEN payment allocation is complete THEN the system SHALL recalculate outstanding balances
8. WHEN a top-up transaction occurs THEN the system SHALL add to principal and regenerate the payment schedule

### Requirement 5: Outstanding Balance Calculation

**User Story:** As a lender, I want to see the current outstanding principal, accrued interest, and per-period interest rate at any time, so that I can know exactly how much the customer owes and how interest is accumulating.

#### Acceptance Criteria

1. WHEN outstanding balance is requested THEN the system SHALL calculate total principal outstanding (original principal minus principal paid plus top-ups)
2. WHEN outstanding balance is requested THEN the system SHALL calculate total interest accrued from loan start (or last interest payment) to current date
3. WHEN outstanding balance is requested THEN the system SHALL calculate total amount outstanding (principal + accrued interest)
4. WHEN outstanding balance is requested THEN the system SHALL calculate total principal paid to date
5. WHEN outstanding balance is requested THEN the system SHALL calculate total interest paid to date
6. WHEN outstanding balance is requested THEN the system SHALL calculate total amount paid to date
7. WHEN displaying outstanding balance THEN the system SHALL show per-period interest rate (e.g., "₹50 per day" or "₹200 per month")
8. WHEN calculating outstanding balance THEN the system SHALL consider all recorded transactions (interest payments, principal payments, top-ups)
9. WHEN loan is fully paid THEN the system SHALL show zero outstanding balance
10. WHEN viewing loan summary THEN the system SHALL display three sections: Expected (total for tenure), Paid (amounts paid so far), and Pending (outstanding amounts)

### Requirement 6: Overdue Payment Tracking

**User Story:** As a lender, I want to identify overdue payments and calculate penalties if applicable, so that I can follow up with customers and enforce payment terms.

#### Acceptance Criteria

1. WHEN checking for overdue payments THEN the system SHALL compare installment due dates with current date
2. WHEN an installment due date has passed AND payment is not received THEN the system SHALL mark it as overdue
3. WHEN overdue payments exist THEN the system SHALL return a list of all overdue installments
4. WHEN overdue payments exist THEN each SHALL include: due date, days overdue, principal amount, interest amount, and total amount
5. WHEN calculating days overdue THEN the system SHALL use the difference between current date and due date
6. WHEN no overdue payments exist THEN the system SHALL return an empty list
7. WHEN a loan is queried THEN the system SHALL include overdue payment information
8. WHEN displaying overdue payments THEN the system SHALL sort by due date (oldest first)

### Requirement 7: Loan Closure and Settlement

**User Story:** As a lender, I want to close a loan when the customer pays the full outstanding amount, so that I can mark the loan as complete and release the collateral.

#### Acceptance Criteria

1. WHEN calculating closure amount THEN the system SHALL include all outstanding principal
2. WHEN calculating closure amount THEN the system SHALL include all outstanding interest up to current date
3. WHEN calculating closure amount THEN the system SHALL include any overdue penalties if applicable
4. WHEN a closure payment is received THEN the system SHALL verify the amount matches the closure calculation
5. WHEN a loan is closed THEN the system SHALL mark all installments as paid
6. WHEN a loan is closed THEN the system SHALL update the loan status to "closed"
7. WHEN a loan is closed THEN the system SHALL record the closure date
8. WHEN a loan is closed THEN the system SHALL prevent further transactions except for refunds

### Requirement 8: Partial Payment Handling

**User Story:** As a lender, I want to accept partial payments and track them appropriately, so that customers can pay what they can afford while maintaining accurate records.

#### Acceptance Criteria

1. WHEN a partial payment is received THEN the system SHALL record the actual amount paid
2. WHEN a partial payment is less than interest due THEN the system SHALL apply it to interest only
3. WHEN a partial payment covers interest but not principal THEN the system SHALL mark interest as paid and leave principal outstanding
4. WHEN multiple partial payments are made THEN the system SHALL accumulate them toward the installment
5. WHEN partial payments total the installment amount THEN the system SHALL mark the installment as fully paid
6. WHEN displaying payment schedule THEN the system SHALL show partial payment amounts
7. WHEN calculating outstanding balance THEN the system SHALL account for all partial payments
8. WHEN a partial payment is recorded THEN the system SHALL update the next payment due amount

### Requirement 9: Top-Up Loan Functionality

**User Story:** As a lender, I want to allow customers to take additional loan amounts (top-up) on existing loans, so that I can provide more funds while maintaining a single loan account.

#### Acceptance Criteria

1. WHEN a top-up transaction is recorded THEN the system SHALL add the top-up amount to the current principal
2. WHEN a top-up occurs THEN the system SHALL recalculate the total interest based on new principal
3. WHEN a top-up occurs THEN the system SHALL regenerate the payment schedule for remaining tenure
4. WHEN a top-up occurs THEN the system SHALL preserve all previous transactions
5. WHEN a top-up occurs THEN the system SHALL update the loan amount to reflect new total
6. WHEN a top-up occurs THEN the system SHALL maintain the original interest rate and calculation type
7. WHEN a top-up occurs THEN the system SHALL adjust remaining installments to include additional principal
8. WHEN displaying loan history THEN the system SHALL clearly show top-up transactions

### Requirement 10: Payment Schedule Persistence

**User Story:** As a lender, I want the payment schedule to be stored and retrievable, so that I can view historical schedules and track changes over time.

#### Acceptance Criteria

1. WHEN a loan is created THEN the system SHALL generate and store the initial payment schedule
2. WHEN a payment is recorded THEN the system SHALL update the stored payment schedule
3. WHEN a top-up occurs THEN the system SHALL create a new payment schedule version
4. WHEN retrieving a loan THEN the system SHALL include the current payment schedule
5. WHEN displaying payment schedule THEN the system SHALL show paid and unpaid installments
6. WHEN displaying payment schedule THEN the system SHALL highlight overdue installments
7. WHEN a schedule is regenerated THEN the system SHALL maintain consistency with loan parameters
8. WHEN querying payment history THEN the system SHALL show all transactions mapped to installments

### Requirement 11: Interest Accrual for Ongoing Loans

**User Story:** As a lender, I want to see interest accumulating in real-time based on the per-period rate, so that I can track exactly how much interest has accrued at any point in time.

#### Acceptance Criteria

1. WHEN calculating current interest THEN the system SHALL compute interest from loan start date (or last interest payment date) to current date
2. WHEN interest calculation type is "daywise" THEN the system SHALL multiply per-day interest rate by number of days elapsed
3. WHEN interest calculation type is "15-day wise" THEN the system SHALL multiply per-15-day interest rate by number of 15-day periods elapsed (pro-rated for partial periods)
4. WHEN interest calculation type is "monthly" THEN the system SHALL multiply per-month interest rate by number of months elapsed (pro-rated for partial months)
5. WHEN displaying loan details THEN the system SHALL show: principal outstanding, total interest accrued to date, and per-period interest rate
6. WHEN an interest payment is made THEN the system SHALL reduce accrued interest by payment amount and continue accruing from remaining principal
7. WHEN a principal payment is made THEN the system SHALL recalculate per-period interest based on new principal amount
8. WHEN calculating payoff amount THEN the system SHALL include all accrued interest up to current date
9. WHEN interest type is compound THEN the system SHALL compound accrued interest at specified frequency
10. WHEN viewing loan summary THEN the system SHALL display "Interest: ₹X (per day)", "Interest: ₹X (per 15 days)", or "Interest: ₹X (per month)" based on calculation type
11. WHEN principal changes due to payment or top-up THEN the system SHALL recalculate the per-period interest rate

### Requirement 12: Loan Summary Display

**User Story:** As a lender, I want to see a clear summary of each loan showing expected, paid, and pending amounts for both principal and interest, so that I can quickly understand the loan status.

#### Acceptance Criteria

1. WHEN displaying loan summary THEN the system SHALL show three rows: "Expected", "Paid", and "Pending"
2. WHEN displaying "Expected" row THEN the system SHALL show total principal for full tenure and total interest for full tenure
3. WHEN displaying "Paid" row THEN the system SHALL show total principal paid to date and total interest paid to date
4. WHEN displaying "Pending" row THEN the system SHALL show outstanding principal and accrued interest to date
5. WHEN displaying loan details THEN the system SHALL show per-period interest rate prominently (e.g., "Interest: ₹50.00 (per day)", "Interest: ₹100.00 (per 15 days)", or "Interest: ₹200.00 (per month)")
6. WHEN displaying loan card THEN the system SHALL show loan number, due date, principal amount, interest rate with calculation type, and tenure (in days or months)
7. WHEN calculation type is "daywise" THEN the system SHALL display rate as "X% (S.I.)" and tenure can be shown in days
8. WHEN calculation type is "15-day wise" THEN the system SHALL display rate as "X% (S.I.)" and tenure can be shown in days or months
9. WHEN calculation type is "monthly" THEN the system SHALL display rate as "X% (S.I.)" and tenure can be shown in months
10. WHEN displaying amounts THEN the system SHALL format currency as "₹X,XXX.XX"
11. WHEN a loan has multiple transactions THEN the system SHALL provide a "View items" option to see transaction history

### Requirement 13: Multi-Tenant Data Isolation

**User Story:** As a system administrator, I want all loan, transaction, and payment data to be isolated by tenant, so that each lender's data remains private and secure.

#### Acceptance Criteria

1. WHEN creating a loan THEN the system SHALL associate it with the authenticated user's tenant ID
2. WHEN creating a transaction THEN the system SHALL associate it with the loan's tenant ID
3. WHEN querying loans THEN the system SHALL filter by tenant ID automatically
4. WHEN querying transactions THEN the system SHALL filter by tenant ID automatically
5. WHEN generating payment schedules THEN the system SHALL only access data from the same tenant
6. WHEN a user attempts to access another tenant's data THEN the system SHALL deny access
7. WHEN calculating outstanding balances THEN the system SHALL only include transactions from the same tenant
8. WHEN displaying payment history THEN the system SHALL only show transactions from the same tenant
