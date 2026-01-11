import { Customer, CustomerInput, PaginatedCustomers, CustomerQueryOptions } from '../types';
export declare class CustomerService {
    private db;
    private fileUploadService;
    constructor();
    private getDb;
    /**
     * Creates a new customer with tenant isolation and optional document uploads
     */
    createCustomer(customerData: CustomerInput, tenantId: string, documents?: {
        aadharCard?: Express.Multer.File;
        panCard?: Express.Multer.File;
    }): Promise<Customer>;
    /**
     * Retrieves a customer by ID with tenant validation
     */
    getCustomerById(id: string, tenantId: string): Promise<Customer | null>;
    /**
     * Retrieves all customers for a specific tenant with pagination and optional search
     */
    getAllCustomers(options: CustomerQueryOptions, tenantId: string): Promise<PaginatedCustomers>;
    /**
     * Updates customer documents (Aadhar and PAN cards)
     */
    updateCustomerDocuments(customerId: string, tenantId: string, documents: {
        aadharCard?: Express.Multer.File;
        panCard?: Express.Multer.File;
    }): Promise<Customer | null>;
    /**
     * Validates customer document files
     */
    validateCustomerDocuments(files: any): {
        isValid: boolean;
        errors: string[];
    };
    /**
     * Creates a new customer with document URLs instead of files
     */
    createCustomerWithUrls(customerData: CustomerInput, tenantId: string, documentUrls?: {
        aadharCardUrl?: string;
        panCardUrl?: string;
    }): Promise<Customer>;
    /**
     * Updates customer basic info and syncs denormalized data in all related loans
     */
    updateCustomer(customerId: string, tenantId: string, customerData: Partial<CustomerInput>): Promise<Customer | null>;
    /**
     * Syncs denormalized customer data in all related loans
     * Called when customer name or mobile is updated
     */
    private syncCustomerDataInLoans;
    /**
     * Sanitizes string input by trimming whitespace
     */
    private sanitizeString;
}
//# sourceMappingURL=CustomerService.d.ts.map