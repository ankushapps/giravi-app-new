"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const LoanController_1 = require("../controllers/LoanController");
const TransactionController_1 = require("../controllers/TransactionController");
const PaymentController_1 = require("../controllers/PaymentController");
const router = (0, express_1.Router)();
const loanController = new LoanController_1.LoanController();
const transactionController = new TransactionController_1.TransactionController();
const paymentController = new PaymentController_1.PaymentController();
// Configure multer for file uploads
// const upload = multer({
//   storage: multer.memoryStorage(),
//   limits: {
//     fileSize: 5 * 1024 * 1024, // 5MB limit per file
//     files: 10 // Maximum 10 files per request
//   },
//   fileFilter: (_req, file, cb) => {
//     // Allow only image files and PDFs
//     const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
//     if (allowedMimeTypes.includes(file.mimetype)) {
//       cb(null, true);
//     } else {
//       cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'));
//     }
//   }
// });
/**
 * @route GET /v1/loans
 * @desc Get all loans with pagination and search (tenant-aware)
 * @access Protected (requires authentication)
 * @query page - Page number for pagination (default: 1)
 * @query limit - Number of loans per page (default: 10)
 * @query search - Search term for loan filtering (optional)
 */
router.get('/', (req, res) => loanController.getAllLoans(req, res));
/**
 * @route POST /v1/loans
 * @desc Create a new loan with items and image uploads (tenant-aware)
 * @access Protected (requires authentication)
 * @body LoanInput - Loan data including customer ID, loan details, and items
 * @files itemImages - Array of item images (optional, one per item)
 */
router.post('/', (req, res) => loanController.createLoan(req, res));
/**
 * @route GET /v1/loans/:id
 * @desc Get a loan by ID with complete data including items and transactions (tenant-aware)
 * @access Protected (requires authentication)
 * @param id - Loan ID
 */
router.get('/:id', (req, res) => loanController.getLoanById(req, res));
/**
 * @route GET /v1/customers/:customerId/loans
 * @desc Get a loan by ID with complete data including items and transactions (tenant-aware)
 * @access Protected (requires authentication)
 * @param id - Loan ID
 */
router.get('/customer/:customerId', (req, res) => loanController.getLoansByCustomer(req, res));
/**
 * @route POST /v1/loans/:loanId/transactions
 * @desc Record a payment transaction with allocation details (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @body TransactionInput - Transaction data including type, amount, date, payment method, and optional note
 */
router.post('/:loanId/transactions', (req, res) => transactionController.recordTransaction(req, res));
/**
 * @route GET /v1/loans/:loanId/transactions
 * @desc Get all transactions for a loan (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/transactions', (req, res) => transactionController.getTransactions(req, res));
/**
 * @route GET /v1/loans/:loanId/transactions/:transactionId
 * @desc Get a specific transaction by ID (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @param transactionId - Transaction ID
 */
router.get('/:loanId/transactions/:transactionId', (req, res) => transactionController.getTransactionById(req, res));
/**
 * @route PUT /v1/loans/:loanId/transactions/:transactionId
 * @desc Update an existing transaction and recalculate outstanding amounts (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @param transactionId - Transaction ID
 * @body TransactionInput - Updated transaction data
 */
router.put('/:loanId/transactions/:transactionId', (req, res) => transactionController.updateTransaction(req, res));
/**
 * @route DELETE /v1/loans/:loanId/transactions/:transactionId
 * @desc Delete a transaction and recalculate outstanding amounts (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @param transactionId - Transaction ID
 */
router.delete('/:loanId/transactions/:transactionId', (req, res) => transactionController.deleteTransaction(req, res));
/**
 * @route GET /v1/loans/:id/details
 * @desc Get loan with detailed interest information and payment schedule
 * @access Protected (requires authentication)
 * @param id - Loan ID
 */
router.get('/:id/details', (req, res) => loanController.getLoanDetails(req, res));
/**
 * @route GET /v1/loans/:id/schedule
 * @desc Get payment schedule for a loan
 * @access Protected (requires authentication)
 * @param id - Loan ID
 */
router.get('/:id/schedule', (req, res) => loanController.getPaymentSchedule(req, res));
/**
 * @route POST /v1/loans/calculate-interest
 * @desc Calculate interest for given parameters (utility endpoint)
 * @access Protected (requires authentication)
 * @body InterestCalculationInput - Parameters for interest calculation
 */
router.post('/calculate-interest', (req, res) => loanController.calculateInterest(req, res));
/**
 * @route GET /v1/loans/:loanId/payment-schedule
 * @desc Get payment schedule for a loan (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/payment-schedule', (req, res) => paymentController.getPaymentSchedule(req, res));
/**
 * @route GET /v1/loans/:loanId/next-payment
 * @desc Get next payment due for a loan (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/next-payment', (req, res) => paymentController.getNextPaymentDue(req, res));
/**
 * @route GET /v1/loans/:loanId/overdue-payments
 * @desc Get overdue payments for a loan (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/overdue-payments', (req, res) => paymentController.getOverduePayments(req, res));
/**
 * @route GET /v1/loans/:loanId/closure-details
 * @desc Get loan closure details including closure amount and breakdown (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/closure-details', (req, res) => paymentController.getClosureDetails(req, res));
/**
 * @route POST /v1/loans/:loanId/close
 * @desc Close a loan with final payment (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @body ClosureInput - Closure transaction details including amount and payment information
 */
router.post('/:loanId/close', (req, res) => paymentController.closeLoan(req, res));
/**
 * @route POST /v1/loans/:loanId/top-up
 * @desc Process a top-up transaction for a loan (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 * @body TopUpInput - Top-up amount and transaction details
 */
router.post('/:loanId/top-up', (req, res) => paymentController.processTopUp(req, res));
/**
 * @route GET /v1/loans/:loanId/interest-history
 * @desc Get interest history for a loan showing per-period interest changes (tenant-aware)
 * @access Protected (requires authentication)
 * @param loanId - Loan ID
 */
router.get('/:loanId/interest-history', (req, res) => loanController.getInterestHistory(req, res));
exports.default = router;
//# sourceMappingURL=loanRoutes.js.map