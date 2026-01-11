# Implementation Plan

- [x] 1. Enhance data models and types






  - [x] 1.1 Update Loan interface with new fields (status, closureDate, cached payment totals)

    - Add status field with 'active' | 'closed' | 'defaulted' enum
    - Add closureDate, totalPaid, principalPaid, interestPaid fields
    - Update LoanInput type if needed
    - Need to add loan status as well 
    - _Requirements: 7.6, 7.7, 12.1_
  

  - [x] 1.2 Create PaymentSchedule and PaymentScheduleItem interfaces

    - Define PaymentSchedule with version tracking and isActive flag
    - Define PaymentScheduleItem with payment tracking fields
    - Add isPaid, isPartiallyPaid, paidAmount, principalPaid, interestPaid fields
    - Add transactionIds array and overdue tracking fields
    - _Requirements: 2.5, 8.1, 8.6, 10.1_
  

  - [x] 1.3 Enhance Transaction interface with allocation details

    - Add loanId field for easier querying
    - Add allocation object with installmentsPaid, principalAllocated, interestAllocated
    - Add createdAt and createdBy metadata fields
    - Update TransactionInput type
    - _Requirements: 3.1, 4.6, 8.1_
  
  - [x] 1.4 Create new error classes


    - Implement InsufficientPaymentError
    - Implement LoanClosedError
    - Implement InvalidTransactionError
    - Implement ScheduleNotFoundError
    - _Requirements: 7.4, 8.2_

- [x] 2. Enhance InterestCalculationService with accrual tracking









  - [x] 2.1 Add AccruedInterest interface and calculateAccruedInterest method

    - Create AccruedInterest interface with fromDate, toDate, daysElapsed, accruedInterest
    - Implement calculateAccruedInterest for ongoing loans
    - Handle different calculation types (daywise, 15-day wise, monthly)
    - _Requirements: 11.1, 11.2, 11.3, 11.4_
  

  - [x] 2.2 Implement calculateProRatedInterest method


    - Calculate interest for partial periods
    - Support all calculation types
    - Handle edge cases (zero days, negative values)
    - _Requirements: 11.3, 11.4_
  



  - [x] 2.3 Implement calculateInterestForPeriod method


    - Calculate interest for specific date range
    - Support both simple and compound interest
    - Handle all calculation frequencies
    - _Requirements: 11.1, 11.8_
  



  - [x] 2.4 Implement recalculateScheduleWithNewPrincipal method



    - Recalculate schedule after top-up
    - Adjust remaining installments with new principal
    - Maintain original interest rate and calculation type
    - _Requirements: 9.2, 9.3, 9.7_


- [x] 3. Create PaymentScheduleService







  - [x] 3.1 Implement generateAndSaveSchedule method

    - Generate payment schedule using InterestCalculationService
    - Save schedule to Firestore paymentSchedules collection
    - Set version to 1 and isActive to true
    - Return saved PaymentSchedule
    - _Requirements: 2.1, 10.1_
  

  - [x] 3.2 Implement getScheduleByLoanId method

    - Query paymentSchedules by loanId and isActive=true
    - Validate tenant access
    - Return active schedule or null
    - _Requirements: 10.4, 12.4_

  
  - [x] 3.3 Implement updateScheduleWithPayment method

    - Fetch current schedule
    - Mark installments as paid based on allocation
    - Update paidAmount, principalPaid, interestPaid fields
    - Add transaction ID to transactionIds array
    - Save updated schedule

    - _Requirements: 4.6, 8.6, 10.2_
  
  - [x] 3.4 Implement regenerateScheduleAfterTopUp method

    - Mark current schedule as inactive (isActive=false)
    - Generate new schedule with updated principal
    - Increment version number

    - Set new schedule as active
    - _Requirements: 9.3, 10.3_
  
  - [x] 3.5 Implement getNextUnpaidInstallment method

    - Find first unpaid installment in schedule
    - Return installment or null if all paid
    - _Requirements: 2.8_
  
  - [x] 3.6 Implement getOverdueInstallments method

    - Filter installments where dueDate < currentDate and isPaid=false
    - Calculate daysOverdue for each
- [ ] 4. Create TransactionService











t)
- [-] 4. Create TransactionService
 6.4, 6.8_

- [ ] 4. Create TransactionService

  - [x] 4.1 Implement validateTransaction method


    - Validate transaction amount is positive
    - Validate transaction type is valid
    - Validate loan is not closed
    - Validate payment method is valid
    - Return validation result with errors
    - _Requirements: 3.1, 7.8_
  
  - [x] 4.2 Implement allocatePayment method


    - Fetch payment schedule
    - Allocate to overdue interest first
    - Then allocate to current interest
    - Then allocate to principal
    - Handle partial payments and overpayments
    - Return PaymentAllocation object
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 8.1, 8.2, 8.3_
  
  - [x] 4.3 Implement recordTransaction method


    - Validate transaction input
    - Fetch loan and verify tenant access
    - Fetch payment schedule
    - Allocate payment using allocatePayment
    - Create transaction object with allocation details
    - Add transaction to loan.transactions array
    - Update cached totals (totalPaid, principalPaid, interestPaid)
    - Update payment schedule
    - Save loan and schedule atomically
    - _Requirements: 3.1, 3.2, 3.3, 3.7, 3.8, 4.6, 4.7, 12.2_
  
  - [x] 4.4 Implement processTopUp method


    - Validate top-up amount
    - Fetch loan and verify not closed
    - Create top-up transaction
    - Add top-up amount to loan principal
    - Update loanAmount field
    - Regenerate payment schedule with new principal
    - Save loan with new transaction
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 9.6, 9.8_
  
  - [x] 4.5 Implement calculateClosureAmount method


    - Calculate principal outstanding from schedule
    - Calculate interest outstanding from schedule
    - Calculate accrued interest to closure date
    - Sum all amounts for total closure amount
    - Return breakdown object
    - _Requirements: 7.1, 7.2, 7.3, 11.7_
  
  - [x] 4.6 Implement processLoanClosure method


    - Calculate closure amount
    - Verify payment amount matches closure amount
    - Create closure transaction
    - Mark all installments as paid
    - Update loan status to 'closed'
    - Set closureDate

    - Save loan and schedule
    - _Requirements: 7.4, 7.5, 7.6, 7.7, 7.8_

- [ ] 5. Enhance LoanService with payment operations






  - [x] 5.1 Initialize PaymentScheduleService and TransactionService in constructor


    - Add private fields for new services
    - Initialize in constructor
    - _Requirements: 12.5_
  
  - [x] 5.2 Update createLoan to generate initial payment schedule


    - After creating loan, generate payment schedule
    - Save schedule using PaymentScheduleService
    - Initialize cached payment totals to 0
    - Set loan status to 'active'
    - _Requirements: 2.1, 10.1_
  
  - [x] 5.3 Implement recordPayment method




    - Delegate to TransactionService.recordTransaction
    - Fetch updated schedule
    - Return loan, allocation, and updated schedule
    - _Requirements: 3.1, 3.7, 4.6_
  
  - [x] 5.4 Implement processTopUp method


    - Delegate to TransactionService.processTopUp
    - Fetch new schedule
    - Return loan and new schedule
    - _Requirements: 9.1, 9.3_
  
  - [x] 5.5 Implement getLoanClosureDetails method


    - Fetch loan and schedule
    - Calculate closure amount using TransactionService
    - Return loan, closure amount, and breakdown
    - _Requirements: 7.1, 7.2, 7.3_
  
  - [x] 5.6 Implement closeLoan method


    - Delegate to TransactionService.processLoanClosure
    - Return closed loan
    - _Requirements: 7.4, 7.5, 7.6_
  
  - [x] 5.7 Implement getLoanWithPaymentInfo method


    - Fetch loan by ID with tenant validation
    - Fetch payment schedule
    - Calculate outstanding balance
    - Get next payment due
    - Get overdue payments
    - Return comprehensive loan object
    - _Requirements: 5.1, 5.2, 5.3, 5.7, 6.7_

- [ ] 6. Create TransactionController







  - [x] 6.1 Implement recordTransaction endpoint (POST /v1/loans/:loanId/transactions)


    - Extract tenantId from authenticated user
    - Validate loanId parameter
    - Parse and validate transaction input
    - Call LoanService.recordPayment
    - Return success response with loan, allocation, and schedule
    - Handle errors appropriately
    - _Requirements: 3.1, 3.7, 12.1_
  
  - [x] 6.2 Implement getTransactions endpoint (GET /v1/loans/:loanId/transactions)

    - Extract tenantId from authenticated user
    - Fetch loan with tenant validation
    - Return loan.transactions array
    - Support pagination if needed
    - _Requirements: 3.8, 12.3_
  
  - [x] 6.3 Implement getTransactionById endpoint (GET /v1/loans/:loanId/transactions/:transactionId)

    - Extract tenantId from authenticated user
    - Fetch loan with tenant validation
    - Find transaction by ID in transactions array
    - Return transaction or 404
    - _Requirements: 3.8, 12.3_







- [x] 7. Create PaymentController




  - [x] 7.1 Implement getPaymentSchedule endpoint (GET /v1/loans/:loanId/payment-schedule)


    - Extract tenantId from authenticated user
    - Fetch payment schedule using PaymentScheduleService
    - Return schedule with all installments
    - _Requirements: 10.4, 10.5, 12.4_
  

  - [x] 7.2 Implement getNextPaymentDue endpoint (GET /v1/loans/:loanId/next-payment)

    - Fetch payment schedule
    - Get next unpaid installment
    - Return due date and amount or null
    - _Requirements: 2.8_

  

  - [x] 7.3 Implement getOverduePayments endpoint (GET /v1/loans/:loanId/overdue-payments)
    - Fetch payment schedule
    - Get overdue installments
    - Return list with overdue details

    - _Requirements: 6.1, 6.2, 6.3, 6.7_

  
  - [x] 7.4 Implement getClosureDetails endpoint (GET /v1/loans/:loanId/closure-details)
    - Call LoanService.getLoanClosureDetails

    - Return closure amount and breakdown

    - _Requirements: 7.1, 7.2, 7.3_
  
  - [x] 7.5 Implement closeLoan endpoint (POST /v1/loans/:loanId/close)
    - Extract tenantId and validate
    - Parse closure transaction input
    - Call LoanService.closeLoan
    - Return closed loan


    - _Requirements: 7.4, 7.5, 7.6, 7.7_
  
  - [x] 7.6 Implement processTopUp endpoint (POST /v1/loans/:loanId/top-up)
    - Extract tenantId and validate
    - Parse top-up amount and transaction input

    - Call LoanService.processTopUp
    - Return updated loan and new schedule
    - _Requirements: 9.1, 9.2, 9.3_

- [x] 8. Add API routes for new endpoints






  - [x] 8.1 Create transaction routes


    - Add POST /v1/loans/:loanId/transactions
    - Add GET /v1/loans/:loanId/transactions
    - Add GET /v1/loans/:loanId/transactions/:transactionId
    - Wire to TransactionController methods
    - Add authentication middleware
    - _Requirements: 3.1, 3.8_
  
  - [x] 8.2 Create payment routes


    - Add GET /v1/loans/:loanId/payment-schedule
    - Add GET /v1/loans/:loanId/next-payment
    - Add GET /v1/loans/:loanId/overdue-payments
    - Add GET /v1/loans/:loanId/closure-details
    - Add POST /v1/loans/:loanId/close

    - Add POST /v1/loans/:loanId/top-up
    - Wire to PaymentController methods
    - Add authentication middleware
    - _Requirements: 2.1, 6.7, 7.1, 9.1_

- [x] 9. Add validation schemas






  - [x] 9.1 Create transaction validation schema


    - Validate transactionType enum
    - Validate amount is positive number
    - Validate date format
    - Validate paidBy enum
    - Validate optional note
    - _Requirements: 3.1, 3.6_
  
  - [x] 9.2 Create top-up validation schema

    - Validate top-up amount is positive
    - Validate transaction details
    - _Requirements: 9.1_
  

  - [x] 9.3 Create closure validation schema

    - Validate closure amount matches calculated amount
    - Validate transaction details
    - _Requirements: 7.4_

- [x] 10. Update existing LoanController endpoints








  - [x] 10.1 Update getLoanDetails to include payment information

    - Use getLoanWithPaymentInfo instead of getLoanWithInterestInfo
    - Include payment schedule, next payment, overdue payments
    - _Requirements: 5.7, 10.4_
  


  - [x] 10.2 Update getAllLoans to include payment summary

    - Add totalPaid, principalPaid, interestPaid to response
    - Add loan status field
    - _Requirements: 5.1, 5.2, 5.3_

-

- [x] 11. Create frontend service for payment operations



  - [x] 11.1 Create paymentService.ts


    - Implement recordPayment API call
    - Implement getPaymentSchedule API call

    - Implement getNextPayment API call
    - Implement getOverduePayments API call
    - Implement getClosureDetails API call
    - Implement closeLoan API call
    - Implement processTopUp API call
    - _Requirements: 3.1, 7.1, 9.1_

- [x] 12. Create payment recording UI component





  - [x] 12.1 Create RecordPaymentDialog component


    - Form with transaction type selector
    - Amount input field
    - Date picker
    - Payment method selector
    - Optional note field
    - Submit button to record payment
    - Display payment allocation result
    - _Requirements: 3.1, 3.6, 4.6_

  
  - [x] 12.2 Add "Record Payment" button to LoanDetails page


    - Open RecordPaymentDialog on click
    - Refresh loan data after successful payment
    - Show success notification
    - _Requirements: 3.1_


- [x] 13. Create payment schedule display component




  - [x] 13.1 Create PaymentScheduleTable component


    - Display installment number, due date, amounts
    - Show payment status (paid, partial, unpaid, overdue)
    - Highlight overdue installments
    - Show paid date and amount for paid installments






    - Display principal and interest breakdown
    - _Requirements: 2.5, 6.6, 10.5, 10.6_
  
  - [x] 13.2 Add PaymentScheduleTable to LoanDetails page


    - Fetch and display payment schedule
    - Show loading state
    - Handle errors
    - _Requirements: 10.4_

- [x] 14. Create outstanding balance display component








  - [x] 14.1 Create OutstandingBalanceCard component

    - Display principal outstanding
    - Display interest outstanding
    - Display total outstanding
    - Display total paid to date
    - Show breakdown of principal paid vs interest paid
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_


  

  - [x] 14.2 Add OutstandingBalanceCard to LoanDetails page

    - Display above payment schedule
    - Update after payment recording
    - _Requirements: 5.7_

- [x] 15. Create loan closure UI







  - [x] 15.1 Create LoanClosureDialog component

    - Fetch and display closure amount breakdown
    - Show principal outstanding, interest outstanding, accrued interest
    - Form to record closure payment
    - Confirmation step before closing
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  

  - [x] 15.2 Add "Close Loan" button to LoanDetails page

    - Only show for active loans
    - Open LoanClosureDialog on click
    - Redirect to loans list after successful closure
    - _Requirements: 7.5, 7.6_
-

- [x] 16. Create top-up UI






  - [x] 16.1 Create TopUpDialog component

    - Input field for top-up amount
    - Display new principal amount
    - Form for transaction details
    - Show impact on payment schedule

    - _Requirements: 9.1, 9.5_
  

  - [x] 16.2 Add "Top-Up" button to LoanDetails page

    - Only show for active loans
    - Open TopUpDialog on click
    - Refresh loan and schedule after successful top-up
    - _Requirements: 9.1, 9.8_
-

- [x] 17. Add overdue payment indicators




  - [x] 17.1 Create OverduePaymentsBadge component


    - Display count of overdue payments
    - Show total overdue amount
    - Red/warning styling
    - _Requirements: 6.3, 6.4_
  
  - [x] 17.2 Add OverduePaymentsBadge to LoanCard component


    - Show on loan list page

    - Make it prominent for overdue loans
    - _Requirements: 6.7_
  
  - [x] 17.3 Add overdue section to LoanDetails page


    - List all overdue installments
    - Show days overdue for each
    - Highlight urgency
    - _Requirements: 6.3, 6.8_

-

- [x] 18. Update loan status display







  - [x] 18.1 Add status badge to LoanCard


    - Show 'Active', 'Closed', or 'Defaulted' status
    - Use appropriate colors
    - _Requirements: 7.6_
  
  - [x] 18.2 Add status badge to LoanDetails page


    - Display prominently in header
    - Show closure date if closed
    - _Requirements: 7.6, 7.7_

-

- [x] 19. Create migration script for existing loans



  - [x] 19.1 Create generateSchedulesForExistingLoans script


    - Fetch all active loans without payment schedules
    - Generate payment schedule for each
    - Save to paymentSchedules collection
    - Update loan with cached totals (set to 0 initially)
    - Add status field (set to 'active')
    - Log progress and errors
    - _Requirements: 10.1, 10.2_
  
  - [x] 19.2 Test migration script on development data

 schedules are generated correctly
    - Verify loan documents are updated
    - Check for any err
    - Verifyors

    - _Requirements: 10.7_

- [x] 20. Add Firestore indexes












- [ ] 20. Add Firestore indexes

  - [x] 20.1 Create composite index for paymentSchedules


    - Index on loanId + isActive
    - Index on tenantId + loanId
    - _Requirements: 12.4_
  

  - [x] 20.2 Update firestore.indexes.json

    - Add index definitions
    - Deploy indexes
    - _Requirements: 12.4_




- [x] 21. Update API documentation






  - [x] 21.1 Document transaction endpoints





    - Add request/response examples
    - Document error codes
    - Add usage notes
    - _Requirements: 3.1, 3.8_

  
  - [x] 21.2 Document payment endpoints























    - Add request/response examples
    - Document error codes
    - Add usage notes
    - _Requirements: 2.1, 6.7, 7.1, 9.1_
