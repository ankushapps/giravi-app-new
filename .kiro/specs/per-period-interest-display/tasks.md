# Implementation Plan

- [x] 1. Enhance data models and types for per-period interest tracking





  - Add new fields to Loan interface: perPeriodInterest, perPeriodInterestDisplay, outstandingInterest, lastInterestAccrualDate, lastInterestPaymentDate, nextInterestDueDate, interestHistory
  - Create PerPeriodInterest interface with amount, displayText, displayShort fields
  - Create InterestAccrual interface for tracking accrual events
  - Create InterestHistoryEntry interface for historical tracking
  - Create LoanSummaryWithPerPeriod interface for enhanced summary display
  - Add new error classes: InterestAccrualError, InvalidPeriodError
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 4.1, 11.1, 11.2_

- [ ] 2. Enhance InterestCalculationService with per-period interest methods





- [x] 2.1 Implement calculatePerPeriodInterest method


  - Write method to calculate per-period interest using formula: (Principal × Rate) / 100
  - Generate displayText format: "₹X.XX per day/15 days/month"
  - Generate displayShort format: "₹X/day/15 days/month"
  - Handle all three calculation types: daywise, 15-day wise, monthly
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.5, 2.6, 2.7_

- [x] 2.2 Implement calculateTotalInterestForTenure method

  - Calculate number of periods based on tenure and calculation type
  - Multiply per-period interest by number of periods
  - Handle tenure type conversions (days to months, months to days)
  - _Requirements: 1.7, 1.8, 1.9_

- [x] 2.3 Implement addInterestOnDueDate method

  - Calculate periods elapsed since last accrual
  - Calculate accrued interest amount
  - Create InterestAccrual record
  - Update outstanding interest balance
  - Return null if no full period has passed
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.11_

- [x] 2.4 Implement calculatePeriodsElapsed helper method

  - Calculate days between two dates
  - Convert to periods based on calculation type (days, 15-day periods, months)
  - Handle edge cases (same date, past dates)
  - _Requirements: 3.2, 3.3, 13.9, 13.10_

- [x] 2.5 Implement recalculatePerPeriodInterest method

  - Calculate old per-period interest
  - Calculate new per-period interest with updated principal
  - Calculate change amount and percentage
  - Return comparison object with old and new values
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 2.6 Implement getLoanSummaryWithPerPeriod method

  - Calculate expected values (principal, total interest, per-period interest)
  - Calculate paid values (principal, interest)
  - Calculate pending values (principal, accrued interest, current per-period interest)
  - Calculate next due date
  - Calculate periods elapsed since last accrual
  - _Requirements: 2.8, 3.1, 3.4, 3.5, 13.8_

- [x] 2.7 Implement calculateNextDueDate helper method

  - Add 1 day for daywise calculation
  - Add 15 days for 15-day wise calculation
  - Add 1 month for monthly calculation
  - _Requirements: 13.6, 13.12_

- [ ] 3. Update LoanService to integrate per-period interest calculations




- [x] 3.1 Enhance createLoan method


  - Calculate per-period interest on loan creation
  - Store perPeriodInterest and perPeriodInterestDisplay in loan document
  - Initialize outstandingInterest to 0
  - Set lastInterestAccrualDate to loan date
  - Calculate and set nextInterestDueDate
  - Create initial interest history entry
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 11.1_

- [x] 3.2 Enhance getLoanById method


  - Fetch loan document
  - Calculate current accrued interest
  - Include per-period interest in response
  - Include loan summary with per-period details
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.4_

- [x] 3.3 Enhance recordPayment method


  - Check if payment affects principal
  - If principal changes, recalculate per-period interest
  - Update perPeriodInterest and perPeriodInterestDisplay fields
  - Add interest history entry if per-period interest changed
  - Update lastInterestPaymentDate if interest payment
  - Return interest change details in response
  - _Requirements: 4.1, 4.2, 4.4, 4.5, 7.4, 7.5, 7.6, 11.2_

- [x] 3.4 Enhance processTopUp method


  - Calculate old per-period interest
  - Add top-up amount to principal
  - Recalculate per-period interest with new principal
  - Update perPeriodInterest and perPeriodInterestDisplay fields
  - Add interest history entry with top-up details
  - Return old and new per-period interest in response
  - _Requirements: 4.3, 4.4, 4.5, 11.2_

- [x] 4. Create new API endpoints for per-period interest features





- [x] 4.1 Add GET /v1/loans/:loanId/interest-history endpoint


  - Fetch loan document
  - Return interestHistory array
  - Format dates and amounts for display
  - Filter by tenantId for security
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 4.2 Enhance existing loan endpoints to include per-period interest


  - Update GET /v1/loans/:loanId response to include perPeriodInterest fields
  - Update GET /v1/loans response to include per-period interest for each loan
  - Update POST /v1/loans/:loanId/transactions response to include interest change details
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [x] 5. Enhance frontend LoanForm component




- [x] 5.1 Add real-time per-period interest calculation


  - Calculate per-period interest as user enters principal and rate
  - Display per-period interest below rate field
  - Update display when calculation type changes
  - Show total interest for full tenure
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

- [x] 5.2 Add loan summary preview section

  - Show principal amount
  - Show per-period interest with proper formatting
  - Show total interest for tenure
  - Show total amount (principal + interest)
  - Update in real-time as form values change
  - _Requirements: 5.6, 2.9_

- [ ] 6. Enhance frontend LoanCard component
- [x] 6.1 Update loan card display





  - Show principal amount prominently
  - Show per-period interest in short format (₹X/day)
  - Show interest rate with calculation type
  - Show tenure with appropriate unit
  - Format currency with thousand separators
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 10.1, 10.2, 10.3_

- [ ] 7. Enhance frontend LoanDetails component
- [x] 7.1 Add per-period interest display section





  - Show principal amount
  - Show interest rate with type and calculation method
  - Show per-period interest prominently (₹X.XX per day/month)
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

- [x] 7.2 Enhance Expected/Paid/Pending summary section





  - Expected: Show principal, total interest, per-period interest
  - Paid: Show principal paid, interest paid
  - Pending: Show outstanding principal, accrued interest, current per-period interest
  - Format all amounts with currency symbol and thousand separators
  - _Requirements: 2.8, 2.9, 3.4, 3.5, 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 7.3 Add interest history timeline









  - Display interestHistory entries in chronological order
  - Show date, event type, principal, and per-period interest for each entry
  - Highlight when per-period interest changed
  - Show percentage change between entries
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

- [x] 8. Enhance frontend PaymentDialog component








- [x] 8.1 Add current interest context section


  - Show current outstanding principal
  - Show accrued interest with calculation (X days/months × ₹Y)
  - Show current per-period interest rate
  - Show total outstanding amount
  - _Requirements: 7.1, 7.2, 7.3, 3.4_

- [x] 8.2 Add payment impact preview

  - Calculate new principal after payment
  - Calculate new per-period interest if principal changes
  - Show old vs new per-period interest
  - Show change amount and percentage
  - Update preview in real-time as payment amount changes
  - _Requirements: 7.4, 7.5, 7.6, 4.5, 4.6_

- [-] 9. Create scheduled job for automatic interest accrual



- [x] 9.1 Implement Cloud Function for daily interest processing


  - Create scheduled function to run daily at midnight
  - Query loans with nextInterestDueDate <= today
  - For each loan, call addInterestOnDueDate method
  - Update loan document with new outstanding interest
  - Update lastInterestAccrualDate and nextInterestDueDate
  - Create accrual transaction record
  - Log processing results and errors
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8_

- [x] 9.2 Add error handling and retry logic







  - Catch and log errors for individual loan processing
  - Continue processing other loans if one fails
  - Send alerts for repeated failures
  - Implement exponential backoff for retries
  - _Requirements: 13.4_



- [x] 10. Create migration script for existing loans







- [x] 10.1 Write migration script to add per-period interest fields

  - Fetch all existing loans
  - For each loan, calculate per-period interest
  - Calculate perPeriodInterestDisplay text
  - Initialize outstandingInterest based on current state
  - Set lastInterestAccrualDate to loan date or last payment date
  - Calculate nextInterestDueDate
  - Create initial interest history entry
  - Update loan document with new fields
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3_


- [x] 10.2 Add validation and rollback capability

  - Validate calculations before updating
  - Log all changes for audit
  - Provide dry-run mode to preview changes
  - Implement rollback mechanism if errors occur
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 11. Add dashboard enhancements for aggregate statistics



- [x] 11.1 Calculate total daily interest income


  - Sum per-period interest for all daywise loans
  - Convert monthly and 15-day wise loans to daily equivalent
  - Display total daily interest income on dashboard
  - _Requirements: 8.1, 8.3, 8.4, 8.7_


- [x] 11.2 Calculate projected monthly interest income

  - Sum per-period interest for all monthly loans
  - Convert daywise loans to monthly equivalent (× 30)
  - Convert 15-day wise loans to monthly equivalent (× 2)
  - Display projected monthly interest income on dashboard
  - _Requirements: 8.2, 8.4, 8.5, 8.6, 8.7_

- [-] 12. Add comprehensive validation


- [ ] 12.1 Implement validation for interest calculations






  - Validate per-period interest formula
  - Validate total interest calculation
  - Validate accrued interest against per-period rate
  - Validate principal change recalculations
  - Return detailed error messages for validation failures
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

- [x] 13. Update API documentation





  - Document new fields in loan response
  - Document interest-history endpoint
  - Document enhanced transaction response with interest change
  - Add examples for per-period interest calculations
  - Document scheduled job behavior
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_
