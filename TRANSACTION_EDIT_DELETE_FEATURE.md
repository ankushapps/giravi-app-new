# Transaction Edit & Delete Feature

## Overview
Added functionality to edit and delete transactions from the Loan Details page.

## Changes Made

### 1. Transaction Service (`apps/web/src/services/transactionService.ts`)
- Added `updateTransaction()` method to update existing transactions
- Added `deleteTransaction()` method to delete transactions
- Both methods use the existing backend API endpoints

### 2. New Components

#### EditTransactionDialog (`apps/web/src/components/loans/EditTransactionDialog.tsx`)
- Modal dialog for editing transaction details
- Allows editing: amount, payment method, and notes
- Transaction type and date are read-only
- Validates amount > 0
- Shows loading state during update

#### DeleteTransactionDialog (`apps/web/src/components/loans/DeleteTransactionDialog.tsx`)
- Confirmation dialog for deleting transactions
- Shows transaction details before deletion
- Warning message about permanent deletion
- Shows loading state during deletion

### 3. TransactionBar Component Updates (`apps/web/src/components/loans/TransactionBar.tsx`)
- Added `TRANSACTION_MENU_ACTIONS` constant for menu action types
- Updated props to include:
  - `isLoanClosed`: Hides edit/delete for closed loans
  - `isFirstTransaction`: Hides edit/delete for first transaction (loan creation)
  - `onMenuItemClick`: Callback with action and transaction data
- Fixed menu rendering logic
- Improved amount formatting with currency symbol

### 4. LoanDetails Page Updates (`apps/web/src/pages/LoanDetails.tsx`)
- Added state for edit/delete dialogs
- Added `selectedTransaction` state to track which transaction is being edited/deleted
- Added `handleTransactionMenuClick()` to handle menu actions
- Added `handleTransactionUpdated()` and `handleTransactionDeleted()` callbacks
- Integrated EditTransactionDialog and DeleteTransactionDialog components
- Pass proper props to TransactionBar components

## Business Rules

1. **First Transaction Protection**: The first transaction (loan creation) cannot be edited or deleted
2. **Closed Loan Protection**: Transactions in closed loans can only be downloaded, not edited or deleted
3. **Active Loans**: All transactions except the first one can be edited or deleted in active loans

## Menu Options

### For Active Loans:
- **Edit Transaction** (not available for first transaction)
- **Download Receipt** (placeholder - to be implemented)
- **Delete** (not available for first transaction)

### For Closed Loans:
- **Download Receipt** only

## API Endpoints Used

- `PUT /v1/loans/:loanId/transactions/:transactionId` - Update transaction
- `DELETE /v1/loans/:loanId/transactions/:transactionId` - Delete transaction

## User Flow

1. User clicks the three-dot menu on a transaction
2. Selects "Edit Transaction" or "Delete"
3. For Edit:
   - Dialog opens with current transaction data
   - User modifies amount, payment method, or notes
   - Clicks "Update Transaction"
   - Success notification shown
   - Loan details refresh automatically
4. For Delete:
   - Confirmation dialog shows transaction details
   - User confirms deletion
   - Success notification shown
   - Loan details refresh automatically

## Future Enhancements

- Implement "Download Receipt" functionality
- Add transaction history/audit log
- Add bulk transaction operations
- Add transaction filters and search
