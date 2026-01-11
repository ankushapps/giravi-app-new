"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerService = void 0;
const firestore_1 = require("firebase-admin/firestore");
// Use crypto.randomUUID instead of uuid package to avoid ES module issues
const crypto_1 = require("crypto");
const types_1 = require("../types");
const validation_1 = require("../utils/validation");
const auth_1 = require("../utils/auth");
const FileUploadService_1 = require("./FileUploadService");
class CustomerService {
    constructor() {
        this.db = null;
        this.fileUploadService = new FileUploadService_1.FileUploadService();
    }
    getDb() {
        if (!this.db) {
            this.db = (0, firestore_1.getFirestore)();
        }
        return this.db;
    }
    /**
     * Creates a new customer with tenant isolation and optional document uploads
     */
    async createCustomer(customerData, tenantId, documents) {
        // Validate customer input data
        const validationResult = (0, validation_1.validateCustomerInput)(customerData);
        if (!validationResult.isValid) {
            throw new types_1.CustomValidationError(`Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`, validationResult.errors[0].field);
        }
        try {
            // Generate customer ID
            const customerId = (0, crypto_1.randomUUID)();
            // Create customer object (exclude undefined fields for Firestore)
            const now = firestore_1.Timestamp.now();
            const customer = {
                id: customerId,
                tenantId: tenantId, // Add tenant ID for data isolation
                firstName: this.sanitizeString(customerData.firstName),
                lastName: this.sanitizeString(customerData.lastName),
                address: this.sanitizeString(customerData.address),
                mobile: this.sanitizeString(customerData.mobile),
                createdAt: now,
                updatedAt: now
            };
            // Only add optional fields if they have values
            if (customerData.middleName && customerData.middleName.trim()) {
                customer.middleName = this.sanitizeString(customerData.middleName);
            }
            if (customerData.alternateNumber && customerData.alternateNumber.trim()) {
                customer.alternateNumber = this.sanitizeString(customerData.alternateNumber);
            }
            if (customerData.email && customerData.email.trim()) {
                customer.email = this.sanitizeString(customerData.email.toLowerCase());
            }
            if (customerData.note && customerData.note.trim()) {
                customer.note = this.sanitizeString(customerData.note);
            }
            // Handle document uploads if provided
            if (documents && (documents.aadharCard || documents.panCard)) {
                try {
                    // Check if running in emulator environment
                    if (process.env.FUNCTIONS_EMULATOR) {
                        console.log('Running in emulator - using mock file URLs');
                        // Set mock URLs for emulator testing
                        if (documents.aadharCard) {
                            customer.aadharCardUrl = `http://localhost:9199/mock/aadhar-${customerId}.jpg`;
                        }
                        if (documents.panCard) {
                            customer.panCardUrl = `http://localhost:9199/mock/pan-${customerId}.jpg`;
                        }
                    }
                    else {
                        // Real file upload for production
                        const documentUrls = await this.fileUploadService.uploadCustomerDocuments(customerId, tenantId, documents);
                        if (documentUrls.aadharCardUrl) {
                            customer.aadharCardUrl = documentUrls.aadharCardUrl;
                        }
                        if (documentUrls.panCardUrl) {
                            customer.panCardUrl = documentUrls.panCardUrl;
                        }
                    }
                }
                catch (uploadError) {
                    // If document upload fails, we still create the customer but log the error
                    console.error('Document upload failed during customer creation:', {
                        customerId,
                        tenantId,
                        error: uploadError instanceof Error ? uploadError.message : 'Unknown error',
                        emulator: !!process.env.FUNCTIONS_EMULATOR
                    });
                    // You might want to throw the error instead, depending on business requirements
                }
            }
            // Save to Firestore
            await this.getDb().collection('customers').doc(customerId).set(customer);
            return customer;
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError) {
                throw error;
            }
            throw new Error(`Failed to create customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Retrieves a customer by ID with tenant validation
     */
    async getCustomerById(id, tenantId) {
        if (!id || typeof id !== 'string' || id.trim().length === 0) {
            throw new types_1.CustomValidationError('Customer ID is required and must be a valid string', 'id');
        }
        try {
            const doc = await this.getDb().collection('customers').doc(id.trim()).get();
            if (!doc.exists) {
                return null;
            }
            const data = doc.data();
            if (!data) {
                return null;
            }
            const customer = data;
            // Validate tenant access - ensure user can only access their own tenant's data
            if (!(0, auth_1.validateTenantAccess)(tenantId, customer.tenantId)) {
                return null; // Return null instead of throwing error for security
            }
            return customer;
        }
        catch (error) {
            throw new Error(`Failed to retrieve customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Retrieves all customers for a specific tenant with pagination and optional search
     */
    async getAllCustomers(options, tenantId) {
        try {
            const { page = 1, limit = 10, search } = options;
            const offset = (page - 1) * limit;
            // Start with tenant-filtered query
            let query = this.getDb().collection('customers')
                .where('tenantId', '==', tenantId)
                .orderBy('createdAt', 'desc');
            // Apply search filter if provided
            if (search && search.trim().length > 0) {
                const searchTerm = search.trim().toLowerCase();
                // Note: Firestore doesn't support full-text search natively
                // This is a basic implementation that searches by firstName
                // For production, consider using Algolia or Elasticsearch
                // We need to create a composite index for tenantId + firstName
                query = this.getDb().collection('customers')
                    .where('tenantId', '==', tenantId)
                    .where('firstName', '>=', searchTerm)
                    .where('firstName', '<=', searchTerm + '\uf8ff')
                    .orderBy('firstName');
                // .orderBy('createdAt', 'desc');
            }
            // Get total count for pagination
            const totalSnapshot = await query.get();
            const total = totalSnapshot.size;
            // Apply pagination
            const snapshot = await query.offset(offset).limit(limit).get();
            const customers = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data) {
                    customers.push(data);
                }
            });
            const totalPages = Math.ceil(total / limit);
            const hasNextPage = page < totalPages;
            const hasPrevPage = page > 1;
            return {
                customers,
                pagination: {
                    currentPage: page,
                    totalPages,
                    totalItems: total,
                    itemsPerPage: limit,
                    hasNextPage,
                    hasPrevPage
                }
            };
        }
        catch (error) {
            throw new Error(`Failed to retrieve customers: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Updates customer documents (Aadhar and PAN cards)
     */
    async updateCustomerDocuments(customerId, tenantId, documents) {
        if (!customerId || typeof customerId !== 'string' || customerId.trim().length === 0) {
            throw new types_1.CustomValidationError('Customer ID is required and must be a valid string', 'customerId');
        }
        try {
            // First, verify the customer exists and belongs to the tenant
            const existingCustomer = await this.getCustomerById(customerId, tenantId);
            if (!existingCustomer) {
                return null;
            }
            // Upload new documents
            const documentUrls = await this.fileUploadService.uploadCustomerDocuments(customerId, tenantId, documents);
            // Prepare update data
            const updateData = {
                updatedAt: firestore_1.Timestamp.now()
            };
            if (documentUrls.aadharCardUrl) {
                updateData.aadharCardUrl = documentUrls.aadharCardUrl;
            }
            if (documentUrls.panCardUrl) {
                updateData.panCardUrl = documentUrls.panCardUrl;
            }
            // Update customer in Firestore
            await this.getDb().collection('customers').doc(customerId).update(updateData);
            // Return updated customer
            return await this.getCustomerById(customerId, tenantId);
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError) {
                throw error;
            }
            throw new Error(`Failed to update customer documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Validates customer document files
     */
    validateCustomerDocuments(files) {
        const errors = [];
        // Validate Aadhar card if provided
        if (files.aadharCard && files.aadharCard.length > 0) {
            const aadharFile = files.aadharCard[0];
            const aadharValidation = this.fileUploadService.validateFile(aadharFile);
            if (!aadharValidation.isValid) {
                errors.push(`Aadhar card: ${aadharValidation.error}`);
            }
        }
        // Validate PAN card if provided
        if (files.panCard && files.panCard.length > 0) {
            const panFile = files.panCard[0];
            const panValidation = this.fileUploadService.validateFile(panFile);
            if (!panValidation.isValid) {
                errors.push(`PAN card: ${panValidation.error}`);
            }
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    /**
     * Creates a new customer with document URLs instead of files
     */
    async createCustomerWithUrls(customerData, tenantId, documentUrls) {
        // Validate customer input data
        const validationResult = (0, validation_1.validateCustomerInput)(customerData);
        if (!validationResult.isValid) {
            throw new types_1.CustomValidationError(`Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`, validationResult.errors[0].field);
        }
        try {
            // Generate customer ID
            const customerId = (0, crypto_1.randomUUID)();
            // Create customer object (exclude undefined fields for Firestore)
            const now = firestore_1.Timestamp.now();
            const customer = {
                id: customerId,
                tenantId: tenantId, // Add tenant ID for data isolation
                firstName: this.sanitizeString(customerData.firstName),
                lastName: this.sanitizeString(customerData.lastName),
                address: this.sanitizeString(customerData.address),
                mobile: this.sanitizeString(customerData.mobile),
                createdAt: now,
                updatedAt: now
            };
            // Only add optional fields if they have values
            if (customerData.middleName && customerData.middleName.trim()) {
                customer.middleName = this.sanitizeString(customerData.middleName);
            }
            if (customerData.alternateNumber && customerData.alternateNumber.trim()) {
                customer.alternateNumber = this.sanitizeString(customerData.alternateNumber);
            }
            if (customerData.email && customerData.email.trim()) {
                customer.email = this.sanitizeString(customerData.email.toLowerCase());
            }
            if (customerData.note && customerData.note.trim()) {
                customer.note = this.sanitizeString(customerData.note);
            }
            // Add document URLs if provided
            if (documentUrls === null || documentUrls === void 0 ? void 0 : documentUrls.aadharCardUrl) {
                customer.aadharCardUrl = documentUrls.aadharCardUrl;
            }
            if (documentUrls === null || documentUrls === void 0 ? void 0 : documentUrls.panCardUrl) {
                customer.panCardUrl = documentUrls.panCardUrl;
            }
            // Save to Firestore
            await this.getDb().collection('customers').doc(customerId).set(customer);
            return customer;
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError) {
                throw error;
            }
            throw new Error(`Failed to create customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Updates customer basic info and syncs denormalized data in all related loans
     */
    async updateCustomer(customerId, tenantId, customerData) {
        if (!customerId || typeof customerId !== 'string' || customerId.trim().length === 0) {
            throw new types_1.CustomValidationError('Customer ID is required and must be a valid string', 'customerId');
        }
        try {
            // Verify the customer exists and belongs to the tenant
            const existingCustomer = await this.getCustomerById(customerId, tenantId);
            if (!existingCustomer) {
                return null;
            }
            // Prepare update data
            const updateData = {
                updatedAt: firestore_1.Timestamp.now()
            };
            if (customerData.firstName !== undefined) {
                updateData.firstName = this.sanitizeString(customerData.firstName);
            }
            if (customerData.middleName !== undefined) {
                updateData.middleName = this.sanitizeString(customerData.middleName);
            }
            if (customerData.lastName !== undefined) {
                updateData.lastName = this.sanitizeString(customerData.lastName);
            }
            if (customerData.mobile !== undefined) {
                updateData.mobile = this.sanitizeString(customerData.mobile);
            }
            if (customerData.alternateNumber !== undefined) {
                updateData.alternateNumber = this.sanitizeString(customerData.alternateNumber);
            }
            if (customerData.email !== undefined) {
                updateData.email = this.sanitizeString(customerData.email.toLowerCase());
            }
            if (customerData.address !== undefined) {
                updateData.address = this.sanitizeString(customerData.address);
            }
            if (customerData.note !== undefined) {
                updateData.note = this.sanitizeString(customerData.note);
            }
            // Update customer in Firestore
            await this.getDb().collection('customers').doc(customerId).update(updateData);
            // Get updated customer
            const updatedCustomer = await this.getCustomerById(customerId, tenantId);
            if (!updatedCustomer) {
                return null;
            }
            // If name or mobile changed, update denormalized data in all related loans
            if (customerData.firstName !== undefined || customerData.lastName !== undefined || customerData.mobile !== undefined) {
                await this.syncCustomerDataInLoans(customerId, tenantId, updatedCustomer);
            }
            return updatedCustomer;
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError) {
                throw error;
            }
            throw new Error(`Failed to update customer: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Syncs denormalized customer data in all related loans
     * Called when customer name or mobile is updated
     */
    async syncCustomerDataInLoans(customerId, tenantId, customer) {
        try {
            // Find all loans for this customer
            const loansSnapshot = await this.getDb()
                .collection('loans')
                .where('tenantId', '==', tenantId)
                .where('customerId', '==', customerId)
                .get();
            if (loansSnapshot.empty) {
                return; // No loans to update
            }
            // Batch update all loans
            const batch = this.getDb().batch();
            const customerName = `${customer.firstName} ${customer.lastName}`.trim();
            loansSnapshot.docs.forEach(doc => {
                batch.update(doc.ref, {
                    customerName: customerName,
                    customerMobile: customer.mobile,
                    updatedAt: firestore_1.Timestamp.now()
                });
            });
            await batch.commit();
            console.log(`Synced customer data in ${loansSnapshot.size} loans for customer ${customerId}`);
        }
        catch (error) {
            console.error(`Failed to sync customer data in loans: ${error instanceof Error ? error.message : 'Unknown error'}`);
            // Don't throw - this is a background sync operation
        }
    }
    /**
     * Sanitizes string input by trimming whitespace
     */
    sanitizeString(input) {
        return input.trim();
    }
}
exports.CustomerService = CustomerService;
//# sourceMappingURL=CustomerService.js.map