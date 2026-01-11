import { Router, Request, Response } from 'express';
import { InvoiceController } from '../controllers/InvoiceController';

const router = Router();
const invoiceController = new InvoiceController();

/**
 * @route GET /v1/invoices/next-number
 * @desc Get next invoice number for authenticated tenant
 * @access Protected (requires authentication)
 */
router.get('/next-number', (req: Request, res: Response) => invoiceController.getNextInvoiceNumber(req, res));

/**
 * @route GET /v1/invoices
 * @desc Get all invoices for authenticated tenant with pagination
 * @access Protected (requires authentication)
 * @query page - Page number (default: 1)
 * @query limit - Items per page (default: 10, max: 100)
 */
router.get('/', (req: Request, res: Response) => invoiceController.getAllInvoices(req, res));

/**
 * @route GET /v1/invoices/:id
 * @desc Get an invoice by ID with tenant validation
 * @access Protected (requires authentication)
 * @param id - Invoice ID
 */
router.get('/:id', (req: Request, res: Response) => invoiceController.getInvoiceById(req, res));

/**
 * @route POST /v1/invoices
 * @desc Create a new invoice with tenant isolation
 * @access Protected (requires authentication)
 * @body InvoiceInput - Invoice data including customer info and items
 */
router.post('/', (req: Request, res: Response) => invoiceController.createInvoice(req, res));

export default router;
