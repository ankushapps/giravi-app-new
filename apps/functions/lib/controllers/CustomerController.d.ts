import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class CustomerController {
    private customerService;
    constructor();
    private getCustomerService;
    /**
     * Create a new customer with tenant isolation and optional document uploads
     * POST /v1/customers
     * Supports multipart/form-data with aadharCard and panCard files
     */
    createCustomer(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Debug endpoint to test customer creation without files
     * POST /v1/customers/debug
     */
    debugCreateCustomer(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Test multipart form data parsing
     * POST /v1/customers/test-upload
     */
    testUpload(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get a customer by ID with tenant validation
     * GET /v1/customers/:id
     */
    getCustomerById(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Get all customers for the authenticated tenant with optional pagination
     * GET /v1/customers
     */
    getAllCustomers(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Update customer documents (Aadhar and PAN cards)
     * PUT /v1/customers/:id/documents
     * Requires multipart/form-data with aadharCard and/or panCard files
     */
    updateCustomerDocuments(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Upload a single file and return the URL
     * POST /v1/customers/upload-file
     */
    uploadFile(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Update customer basic info (name, mobile, etc.)
     * PUT /v1/customers/:id
     * This will also sync denormalized data in all related loans
     */
    updateCustomer(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Create a new customer with URLs instead of files
     * POST /v1/customers/create-with-urls
     */
    createCustomerWithUrls(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=CustomerController.d.ts.map