import { Invoice, InvoiceInput, PaginatedInvoices } from '../types';
export declare class InvoiceService {
    private db;
    private getDb;
    /**
     * Creates a new invoice with validation and Firestore storage
     */
    createInvoice(invoiceData: InvoiceInput, tenantId: string, userId: string): Promise<Invoice>;
    /**
     * Retrieves an invoice by ID with tenant validation
     */
    getInvoiceById(id: string, tenantId: string): Promise<Invoice | null>;
    /**
     * Gets the next invoice number for a tenant
     */
    getNextInvoiceNumber(tenantId: string): Promise<string>;
    /**
     * Retrieves all invoices for a specific tenant with pagination
     */
    getAllInvoices(tenantId: string, page?: number, limit?: number): Promise<PaginatedInvoices>;
    /**
     * Calculates the total amount for an invoice based on items
     */
    private calculateInvoiceTotal;
    /**
     * Validates invoice data
     */
    private validateInvoiceData;
    /**
     * Sanitizes string input by trimming whitespace
     */
    private sanitizeString;
}
//# sourceMappingURL=InvoiceService.d.ts.map