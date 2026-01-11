"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceService = void 0;
const firestore_1 = require("firebase-admin/firestore");
const crypto_1 = require("crypto");
const types_1 = require("../types");
const auth_1 = require("../utils/auth");
class InvoiceService {
    constructor() {
        this.db = null;
    }
    getDb() {
        if (!this.db) {
            this.db = (0, firestore_1.getFirestore)();
        }
        return this.db;
    }
    /**
     * Creates a new invoice with validation and Firestore storage
     */
    async createInvoice(invoiceData, tenantId, userId) {
        // Validate invoice input data
        const validationResult = this.validateInvoiceData(invoiceData);
        if (!validationResult.isValid) {
            throw new types_1.CustomValidationError(`Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`, validationResult.errors[0].field);
        }
        try {
            // Generate invoice ID
            const invoiceId = (0, crypto_1.randomUUID)();
            // Calculate total amount
            const totalAmount = this.calculateInvoiceTotal(invoiceData.items);
            // Create invoice object
            const now = firestore_1.Timestamp.now();
            const invoice = {
                id: invoiceId,
                tenantId: tenantId,
                invoiceNumber: this.sanitizeString(invoiceData.invoiceNumber),
                date: firestore_1.Timestamp.fromDate(new Date(invoiceData.date)),
                customerName: this.sanitizeString(invoiceData.customerName),
                address: this.sanitizeString(invoiceData.address),
                mobile: this.sanitizeString(invoiceData.mobile),
                items: invoiceData.items.map(item => ({
                    description: this.sanitizeString(item.description),
                    weight: item.weight,
                    rate: item.rate,
                    total: item.weight * item.rate
                })),
                totalAmount: totalAmount,
                createdAt: now,
                updatedAt: now,
                createdBy: userId
            };
            // Save to Firestore
            await this.getDb().collection('invoices').doc(invoiceId).set(invoice);
            return invoice;
        }
        catch (error) {
            if (error instanceof types_1.CustomValidationError) {
                throw error;
            }
            throw new Error(`Failed to create invoice: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Retrieves an invoice by ID with tenant validation
     */
    async getInvoiceById(id, tenantId) {
        if (!id || typeof id !== 'string' || id.trim().length === 0) {
            throw new types_1.CustomValidationError('Invoice ID is required and must be a valid string', 'id');
        }
        try {
            const doc = await this.getDb().collection('invoices').doc(id.trim()).get();
            if (!doc.exists) {
                return null;
            }
            const data = doc.data();
            if (!data) {
                return null;
            }
            const invoice = data;
            // Validate tenant access - ensure user can only access their own tenant's data
            if (!(0, auth_1.validateTenantAccess)(tenantId, invoice.tenantId)) {
                return null; // Return null instead of throwing error for security
            }
            return invoice;
        }
        catch (error) {
            throw new Error(`Failed to retrieve invoice: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Gets the next invoice number for a tenant
     */
    async getNextInvoiceNumber(tenantId) {
        try {
            // Query the latest invoice for this tenant
            const snapshot = await this.getDb()
                .collection('invoices')
                .where('tenantId', '==', tenantId)
                .orderBy('createdAt', 'desc')
                .limit(1)
                .get();
            if (snapshot.empty) {
                // First invoice for this tenant
                return '1';
            }
            // Extract the numeric part from the last invoice number
            const lastInvoice = snapshot.docs[0].data();
            const lastNumber = lastInvoice.invoiceNumber;
            // Try to parse as number, if it fails, extract digits
            const numericMatch = lastNumber.match(/\d+/);
            if (numericMatch) {
                const nextNumber = parseInt(numericMatch[0], 10) + 1;
                return nextNumber.toString();
            }
            // If no number found, start from 1
            return '1';
        }
        catch (error) {
            // If there's an error (e.g., no index), return '1' as default
            console.error('Error getting next invoice number:', error);
            return '1';
        }
    }
    /**
     * Retrieves all invoices for a specific tenant with pagination
     */
    async getAllInvoices(tenantId, page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            // Query invoices for the tenant, ordered by creation date (newest first)
            const query = this.getDb()
                .collection('invoices')
                .where('tenantId', '==', tenantId)
                .orderBy('createdAt', 'desc');
            // Get total count for pagination
            const totalSnapshot = await query.get();
            const total = totalSnapshot.size;
            // Apply pagination
            const snapshot = await query.offset(offset).limit(limit).get();
            const invoices = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data) {
                    invoices.push(data);
                }
            });
            const totalPages = Math.ceil(total / limit);
            const hasNextPage = page < totalPages;
            const hasPrevPage = page > 1;
            return {
                invoices,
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
            throw new Error(`Failed to retrieve invoices: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Calculates the total amount for an invoice based on items
     */
    calculateInvoiceTotal(items) {
        return items.reduce((total, item) => {
            return total + (item.weight * item.rate);
        }, 0);
    }
    /**
     * Validates invoice data
     */
    validateInvoiceData(data) {
        const errors = [];
        // Validate invoice number
        if (!data.invoiceNumber || typeof data.invoiceNumber !== 'string' || data.invoiceNumber.trim().length === 0) {
            errors.push({ field: 'invoiceNumber', message: 'Invoice number is required' });
        }
        // Validate date
        if (!data.date || typeof data.date !== 'string') {
            errors.push({ field: 'date', message: 'Invoice date is required' });
        }
        else {
            const date = new Date(data.date);
            if (isNaN(date.getTime())) {
                errors.push({ field: 'date', message: 'Invoice date must be a valid date' });
            }
        }
        // Validate customer name
        if (!data.customerName || typeof data.customerName !== 'string' || data.customerName.trim().length === 0) {
            errors.push({ field: 'customerName', message: 'Customer name is required' });
        }
        // Validate address
        if (!data.address || typeof data.address !== 'string' || data.address.trim().length === 0) {
            errors.push({ field: 'address', message: 'Address is required' });
        }
        // Validate mobile number
        if (!data.mobile || typeof data.mobile !== 'string' || data.mobile.trim().length === 0) {
            errors.push({ field: 'mobile', message: 'Mobile number is required' });
        }
        else {
            // Validate mobile number format (10 digits)
            const mobilePattern = /^[0-9]{10}$/;
            if (!mobilePattern.test(data.mobile.trim())) {
                errors.push({ field: 'mobile', message: 'Mobile number must be 10 digits' });
            }
        }
        // Validate items
        if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
            errors.push({ field: 'items', message: 'At least one item is required' });
        }
        else {
            // Validate each item
            data.items.forEach((item, index) => {
                if (!item.description || typeof item.description !== 'string' || item.description.trim().length === 0) {
                    errors.push({ field: `items[${index}].description`, message: `Item ${index + 1}: Description is required` });
                }
                if (typeof item.weight !== 'number' || item.weight <= 0) {
                    errors.push({ field: `items[${index}].weight`, message: `Item ${index + 1}: Weight must be a positive number` });
                }
                if (typeof item.rate !== 'number' || item.rate <= 0) {
                    errors.push({ field: `items[${index}].rate`, message: `Item ${index + 1}: Rate must be a positive number` });
                }
            });
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    /**
     * Sanitizes string input by trimming whitespace
     */
    sanitizeString(input) {
        return input.trim();
    }
}
exports.InvoiceService = InvoiceService;
//# sourceMappingURL=InvoiceService.js.map