"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceController = void 0;
const InvoiceService_1 = require("../services/InvoiceService");
const response_1 = require("../utils/response");
const types_1 = require("../types");
const controllerHelpers_1 = require("../utils/controllerHelpers");
class InvoiceController {
    constructor() {
        this.invoiceService = null;
        // Don't initialize InvoiceService here to avoid Firebase initialization issues
    }
    getInvoiceService() {
        if (!this.invoiceService) {
            this.invoiceService = new InvoiceService_1.InvoiceService();
        }
        return this.invoiceService;
    }
    /**
     * Create a new invoice with tenant isolation
     * POST /api/invoices
     */
    async createInvoice(req, res) {
        try {
            // Extract tenant ID from authenticated user
            const tenantId = (0, controllerHelpers_1.extractTenantId)(req, res);
            if (!tenantId)
                return; // Error already sent by extractTenantId
            const invoiceData = req.body;
            // Create invoice with tenant ID
            const invoice = await this.getInvoiceService().createInvoice(invoiceData, tenantId, req.user.uid);
            (0, controllerHelpers_1.logSuccess)('Invoice created successfully', req, {
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                totalAmount: invoice.totalAmount
            });
            (0, response_1.sendSuccess)(res, invoice, 201);
        }
        catch (error) {
            (0, controllerHelpers_1.logError)('Error creating invoice', error, req);
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get an invoice by ID with tenant validation
     * GET /api/invoices/:id
     */
    async getInvoiceById(req, res) {
        try {
            // Extract tenant ID from authenticated user
            const tenantId = (0, controllerHelpers_1.extractTenantId)(req, res);
            if (!tenantId)
                return; // Error already sent by extractTenantId
            // Validate invoice ID parameter
            const invoiceId = (0, controllerHelpers_1.validateRequiredParam)(req.params.id, 'Invoice ID', res);
            if (!invoiceId)
                return; // Error already sent by validateRequiredParam
            // Get invoice with tenant validation
            const invoice = await this.getInvoiceService().getInvoiceById(invoiceId, tenantId);
            if (!invoice) {
                return (0, response_1.sendError)(res, 'NOT_FOUND', `Invoice with id ${invoiceId} not found`, 404);
            }
            (0, response_1.sendSuccess)(res, invoice);
        }
        catch (error) {
            (0, controllerHelpers_1.logError)('Error retrieving invoice', error, req, { invoiceId: req.params.id });
            if (error instanceof types_1.CustomValidationError) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', error.message, 400);
            }
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get all invoices for the authenticated tenant with pagination
     * GET /api/invoices
     */
    async getAllInvoices(req, res) {
        try {
            // Extract tenant ID from authenticated user
            const tenantId = (0, controllerHelpers_1.extractTenantId)(req, res);
            if (!tenantId)
                return; // Error already sent by extractTenantId
            // Validate and parse pagination parameters
            const pagination = (0, controllerHelpers_1.validatePagination)(req.query.page, req.query.limit, res);
            if (!pagination)
                return; // Error already sent by validatePagination
            // Get invoices filtered by tenant ID with pagination
            const result = await this.getInvoiceService().getAllInvoices(tenantId, pagination.page, pagination.limit);
            (0, response_1.sendSuccess)(res, result);
        }
        catch (error) {
            (0, controllerHelpers_1.logError)('Error retrieving invoices', error, req, { queryParams: req.query });
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
    /**
     * Get next invoice number for the authenticated tenant
     * GET /api/invoices/next-number
     */
    async getNextInvoiceNumber(req, res) {
        try {
            // Extract tenant ID from authenticated user
            const tenantId = (0, controllerHelpers_1.extractTenantId)(req, res);
            if (!tenantId)
                return; // Error already sent by extractTenantId
            // Get next invoice number
            const nextNumber = await this.getInvoiceService().getNextInvoiceNumber(tenantId);
            (0, controllerHelpers_1.logSuccess)('Next invoice number retrieved', req, { nextNumber });
            (0, response_1.sendSuccess)(res, { nextInvoiceNumber: nextNumber });
        }
        catch (error) {
            (0, controllerHelpers_1.logError)('Error getting next invoice number', error, req);
            (0, response_1.sendError)(res, 'INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error occurred', 500);
        }
    }
}
exports.InvoiceController = InvoiceController;
//# sourceMappingURL=InvoiceController.js.map