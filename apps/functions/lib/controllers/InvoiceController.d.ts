import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class InvoiceController {
    private invoiceService;
    constructor();
    private getInvoiceService;
    /**
     * Create a new invoice with tenant isolation
     * POST /api/invoices
     */
    createInvoice(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get an invoice by ID with tenant validation
     * GET /api/invoices/:id
     */
    getInvoiceById(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get all invoices for the authenticated tenant with pagination
     * GET /api/invoices
     */
    getAllInvoices(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get next invoice number for the authenticated tenant
     * GET /api/invoices/next-number
     */
    getNextInvoiceNumber(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=InvoiceController.d.ts.map