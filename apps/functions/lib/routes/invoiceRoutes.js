"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const InvoiceController_1 = require("../controllers/InvoiceController");
const router = (0, express_1.Router)();
const invoiceController = new InvoiceController_1.InvoiceController();
/**
 * @route GET /v1/invoices/next-number
 * @desc Get next invoice number for authenticated tenant
 * @access Protected (requires authentication)
 */
router.get('/next-number', (req, res) => invoiceController.getNextInvoiceNumber(req, res));
/**
 * @route GET /v1/invoices
 * @desc Get all invoices for authenticated tenant with pagination
 * @access Protected (requires authentication)
 * @query page - Page number (default: 1)
 * @query limit - Items per page (default: 10, max: 100)
 */
router.get('/', (req, res) => invoiceController.getAllInvoices(req, res));
/**
 * @route GET /v1/invoices/:id
 * @desc Get an invoice by ID with tenant validation
 * @access Protected (requires authentication)
 * @param id - Invoice ID
 */
router.get('/:id', (req, res) => invoiceController.getInvoiceById(req, res));
/**
 * @route POST /v1/invoices
 * @desc Create a new invoice with tenant isolation
 * @access Protected (requires authentication)
 * @body InvoiceInput - Invoice data including customer info and items
 */
router.post('/', (req, res) => invoiceController.createInvoice(req, res));
exports.default = router;
//# sourceMappingURL=invoiceRoutes.js.map