# Requirements Document

## Introduction

This feature enhances the loan interest calculation and display system to clearly show per-period interest rates (daily, 15-day, or monthly) alongside principal amounts. The system needs to calculate interest as a per-period amount that accrues over time, making it transparent to users exactly how much interest accumulates each period. This approach provides clarity for both lenders and borrowers about interest obligations.

## Requirements

### Requirement 1: Per-Period Interest Calculation

**User Story:** As a lender, I want to see the per-period interest amount clearly displayed (e.g., ₹50 per day or ₹200 per month), so that I can easily understand how interest accumulates on each loan.

#### Acceptance Criteria

1. WHEN a loan is created with daywise calculation THEN the system SHALL calculate per-day interest as: (Principal × Rate) / 100
2. WHEN a loan is created with 15-day wise calculation THEN the system SHALL calculate per-15-day interest as: (Principal × Rate) / 100
3. WHEN a loan is created with monthly calculation THEN the system SHALL calculate per-month interest as: (Principal × Rate) / 100
4. WHEN principal is ₹2,500 and rate is 2% daywise THEN the system SHALL calculate ₹50 per day
5. WHEN principal is ₹10,000 and rate is 2% monthly THEN the system SHALL calculate ₹200 per month
6. WHEN displaying loan details THEN the system SHALL show per-period interest prominently (e.g., "Interest: ₹50 per day")
7. WHEN calculating total interest for tenure THEN the system SHALL multiply per-period interest by number of periods
8. WHEN tenure is 40 days with ₹50 per day interest THEN total interest SHALL be ₹2,000
9. WHEN tenure is 6 months with ₹200 per month interest THEN total interest SHALL be ₹1,200

### Requirement 2: Loan View Display Enhancement

**User Story:** As a lender, I want to see principal amount, per-period interest rate, and total interest clearly separated in the loan view, so that I can quickly understand the loan structure.

#### Acceptance Criteria

1. WHEN viewing a loan THEN the system SHALL display principal amount prominently
2. WHEN viewing a loan THEN the system SHALL display per-period interest rate (e.g., "₹50 per day")
3. WHEN viewing a loan THEN the system SHALL display total interest for full tenure
4. WHEN viewing a loan THEN the system SHALL display tenure with appropriate unit (days or months)
5. WHEN calculation type is daywise THEN the display SHALL show "₹X per day"
6. WHEN calculation type is 15-day wise THEN the display SHALL show "₹X per 15 days"
7. WHEN calculation type is monthly THEN the display SHALL show "₹X per month"
8. WHEN viewing loan summary THEN the system SHALL show three sections: Expected, Paid, and Pending
9. WHEN displaying amounts THEN the system SHALL format currency as "₹X,XXX.XX"

### Requirement 3: Interest Accrual Tracking

**User Story:** As a lender, I want to see how much interest has accrued at any point in time based on the per-period rate, so that I can calculate accurate payoff amounts.

#### Acceptance Criteria

1. WHEN calculating accrued interest THEN the system SHALL use the per-period interest rate
2. WHEN 10 days have passed on a ₹50/day loan THEN accrued interest SHALL be ₹500
3. WHEN 2 months have passed on a ₹200/month loan THEN accrued interest SHALL be ₹400
4. WHEN displaying current balance THEN the system SHALL show accrued interest to date
5. WHEN calculating payoff amount THEN the system SHALL include all accrued interest
6. WHEN interest is paid THEN the system SHALL reset accrual calculation from payment date
7. WHEN principal changes THEN the system SHALL recalculate per-period interest rate

### Requirement 4: Principal Change Impact

**User Story:** As a lender, I want the per-period interest to automatically recalculate when principal changes (due to payment or top-up), so that interest continues to accrue accurately.

#### Acceptance Criteria

1. WHEN principal payment is made THEN the system SHALL recalculate per-period interest based on new principal
2. WHEN ₹500 principal is paid on ₹2,500 at 2% daywise THEN new per-day interest SHALL be ₹40
3. WHEN top-up is added THEN the system SHALL recalculate per-period interest based on increased principal
4. WHEN ₹5,000 is added to ₹10,000 at 2% monthly THEN new per-month interest SHALL be ₹300
5. WHEN displaying loan after principal change THEN the system SHALL show updated per-period interest
6. WHEN calculating future interest THEN the system SHALL use the current per-period rate
7. WHEN viewing transaction history THEN the system SHALL show per-period interest at time of each transaction

### Requirement 5: Loan Creation Form Enhancement

**User Story:** As a lender, I want to see the calculated per-period interest amount while creating a loan, so that I can verify the interest calculation before saving.

#### Acceptance Criteria

1. WHEN entering principal and rate in loan form THEN the system SHALL display calculated per-period interest
2. WHEN changing calculation type THEN the system SHALL update per-period interest display
3. WHEN entering ₹2,500 principal at 2% daywise THEN form SHALL show "₹50 per day"
4. WHEN entering ₹10,000 principal at 2% monthly THEN form SHALL show "₹200 per month"
5. WHEN entering tenure THEN form SHALL show total interest for full tenure
6. WHEN all fields are valid THEN form SHALL show summary: principal, per-period interest, total interest
7. WHEN calculation type changes THEN form SHALL recalculate and update display immediately

### Requirement 6: Loan List View Enhancement

**User Story:** As a lender, I want to see per-period interest rates in the loan list view, so that I can quickly compare loans without opening details.

#### Acceptance Criteria

1. WHEN viewing loan list THEN each loan card SHALL display per-period interest
2. WHEN loan is daywise THEN card SHALL show "₹X/day"
3. WHEN loan is monthly THEN card SHALL show "₹X/month"
4. WHEN loan is 15-day wise THEN card SHALL show "₹X/15 days"
5. WHEN viewing loan card THEN it SHALL show principal amount prominently
6. WHEN viewing loan card THEN it SHALL show interest rate with calculation type
7. WHEN viewing loan card THEN it SHALL show tenure with appropriate unit

### Requirement 7: Payment Recording with Per-Period Context

**User Story:** As a lender, I want to see the per-period interest rate when recording payments, so that I understand how the payment affects interest accrual.

#### Acceptance Criteria

1. WHEN opening payment dialog THEN the system SHALL display current per-period interest rate
2. WHEN recording interest payment THEN the system SHALL show how many periods are being paid
3. WHEN recording ₹500 payment on ₹50/day loan THEN system SHALL show "10 days of interest"
4. WHEN recording principal payment THEN the system SHALL show new per-period interest after payment
5. WHEN payment reduces principal by ₹500 THEN system SHALL show updated per-period interest
6. WHEN displaying payment confirmation THEN system SHALL show old and new per-period interest rates
7. WHEN viewing payment history THEN each payment SHALL show per-period interest at that time

### Requirement 8: Dashboard Summary Enhancement

**User Story:** As a lender, I want to see aggregate statistics about per-period interest across all loans, so that I can understand my overall interest income.

#### Acceptance Criteria

1. WHEN viewing dashboard THEN the system SHALL show total daily interest income across all active loans
2. WHEN viewing dashboard THEN the system SHALL show projected monthly interest income
3. WHEN calculating daily interest income THEN system SHALL sum all per-day interest rates
4. WHEN calculating monthly interest income THEN system SHALL convert all per-period rates to monthly equivalent
5. WHEN loan has daywise interest THEN system SHALL multiply per-day by 30 for monthly projection
6. WHEN loan has monthly interest THEN system SHALL use per-month amount directly
7. WHEN displaying dashboard stats THEN system SHALL format as "₹X,XXX per day" or "₹X,XXX per month"

### Requirement 9: Interest Calculation Validation

**User Story:** As a lender, I want the system to validate that interest calculations are correct and consistent, so that I can trust the displayed amounts.

#### Acceptance Criteria

1. WHEN calculating per-period interest THEN the system SHALL validate formula: (Principal × Rate) / 100
2. WHEN calculating total interest THEN the system SHALL validate: per-period interest × number of periods
3. WHEN displaying accrued interest THEN the system SHALL validate against per-period rate × periods elapsed
4. WHEN principal changes THEN the system SHALL validate new per-period interest calculation
5. WHEN interest rate is invalid THEN the system SHALL show validation error
6. WHEN principal is zero or negative THEN the system SHALL show validation error
7. WHEN tenure is zero or negative THEN the system SHALL show validation error

### Requirement 10: Multi-Currency Support for Per-Period Display

**User Story:** As a lender, I want per-period interest amounts to be displayed in the correct currency format, so that amounts are clear and professional.

#### Acceptance Criteria

1. WHEN displaying per-period interest THEN the system SHALL use currency symbol (₹)
2. WHEN displaying amounts THEN the system SHALL format with thousand separators (₹1,000)
3. WHEN displaying decimal amounts THEN the system SHALL show two decimal places (₹50.00)
4. WHEN amount is whole number THEN the system SHALL still show .00 (₹50.00)
5. WHEN displaying large amounts THEN the system SHALL use Indian numbering system (₹1,00,000)
6. WHEN displaying per-period text THEN the system SHALL use consistent format: "₹X per [period]"
7. WHEN exporting data THEN the system SHALL maintain currency formatting

### Requirement 11: Historical Per-Period Interest Tracking

**User Story:** As a lender, I want to see how per-period interest has changed over the life of a loan, so that I can track the impact of payments and top-ups.

#### Acceptance Criteria

1. WHEN viewing loan history THEN the system SHALL show per-period interest at each transaction
2. WHEN principal payment is made THEN the system SHALL record old and new per-period interest
3. WHEN top-up is added THEN the system SHALL record old and new per-period interest
4. WHEN viewing transaction details THEN the system SHALL show per-period interest at that time
5. WHEN generating loan report THEN the system SHALL include per-period interest history
6. WHEN comparing periods THEN the system SHALL show percentage change in per-period interest
7. WHEN displaying timeline THEN the system SHALL visualize per-period interest changes

### Requirement 12: API Response Enhancement

**User Story:** As a developer, I want API responses to include per-period interest calculations, so that frontend can display them consistently.

#### Acceptance Criteria

1. WHEN fetching loan details THEN API SHALL include perPeriodInterest field
2. WHEN fetching loan details THEN API SHALL include perPeriodInterestDisplay field (formatted text)
3. WHEN fetching loan list THEN each loan SHALL include per-period interest information
4. WHEN calculating outstanding balance THEN API SHALL include current per-period interest
5. WHEN recording transaction THEN API response SHALL include updated per-period interest
6. WHEN processing top-up THEN API response SHALL include old and new per-period interest
7. WHEN API returns per-period interest THEN it SHALL include: amount, calculationType, displayText

### Requirement 13: Automatic Interest Addition on Due Date

**User Story:** As a lender, I want interest to be automatically added to the outstanding balance on the next due date (daily or monthly), so that unpaid interest compounds and is tracked accurately.

#### Acceptance Criteria

1. WHEN calculation type is daywise AND a day passes without payment THEN the system SHALL add per-day interest to outstanding balance
2. WHEN calculation type is monthly AND a month passes without payment THEN the system SHALL add per-month interest to outstanding balance
3. WHEN calculation type is 15-day wise AND 15 days pass without payment THEN the system SHALL add per-15-day interest to outstanding balance
4. WHEN interest is added on due date THEN the system SHALL record it as an accrued interest transaction
5. WHEN viewing outstanding balance THEN the system SHALL include all automatically added interest
6. WHEN interest is added THEN the system SHALL update the next due date based on calculation type
7. WHEN payment is made THEN the system SHALL first apply to accrued interest before principal
8. WHEN displaying loan details THEN the system SHALL show total accrued interest including auto-added amounts
9. WHEN interest accrues for 10 days at ₹50/day THEN outstanding interest SHALL be ₹500
10. WHEN interest accrues for 2 months at ₹200/month THEN outstanding interest SHALL be ₹400
11. WHEN calculating payoff amount THEN the system SHALL include all accrued interest up to current date
12. WHEN generating payment schedule THEN the system SHALL show expected interest addition dates
