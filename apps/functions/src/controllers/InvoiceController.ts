import { Response } from 'express';
import { InvoiceService } from '../services/InvoiceService';
import { sendSuccess, sendError } from '../utils/response';
import { CustomValidationError, AuthenticatedRequest } from '../types';
import {
  extractTenantId,
  validateRequiredParam,
  validatePagination,
  logError,
  logSuccess
} from '../utils/controllerHelpers';

export class InvoiceController {
  private invoiceService: InvoiceService | null = null;

  constructor() {
    // Don't initialize InvoiceService here to avoid Firebase initialization issues
  }

  private getInvoiceService(): InvoiceService {
    if (!this.invoiceService) {
      this.invoiceService = new InvoiceService();
    }
    return this.invoiceService;
  }

  /**
   * Create a new invoice with tenant isolation
   * POST /api/invoices
   */
  async createInvoice(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      const invoiceData = req.body;

      // Create invoice with tenant ID
      const invoice = await this.getInvoiceService().createInvoice(
        invoiceData,
        tenantId,
        req.user!.uid
      );

      logSuccess('Invoice created successfully', req, {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        totalAmount: invoice.totalAmount
      });

      sendSuccess(res, invoice, 201);
    } catch (error) {
      logError('Error creating invoice', error, req);

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get an invoice by ID with tenant validation
   * GET /api/invoices/:id
   */
  async getInvoiceById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      // Validate invoice ID parameter
      const invoiceId = validateRequiredParam(req.params.id, 'Invoice ID', res);
      if (!invoiceId) return; // Error already sent by validateRequiredParam

      // Get invoice with tenant validation
      const invoice = await this.getInvoiceService().getInvoiceById(invoiceId, tenantId);

      if (!invoice) {
        return sendError(res, 'NOT_FOUND', `Invoice with id ${invoiceId} not found`, 404);
      }

      sendSuccess(res, invoice);
    } catch (error) {
      logError('Error retrieving invoice', error, req, { invoiceId: req.params.id });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get all invoices for the authenticated tenant with pagination
   * GET /api/invoices
   */
  async getAllInvoices(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      // Validate and parse pagination parameters
      const pagination = validatePagination(
        req.query.page as string | undefined,
        req.query.limit as string | undefined,
        res
      );
      if (!pagination) return; // Error already sent by validatePagination

      // Get invoices filtered by tenant ID with pagination
      const result = await this.getInvoiceService().getAllInvoices(
        tenantId,
        pagination.page,
        pagination.limit
      );

      sendSuccess(res, result);
    } catch (error) {
      logError('Error retrieving invoices', error, req, { queryParams: req.query });

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get next invoice number for the authenticated tenant
   * GET /api/invoices/next-number
   */
  async getNextInvoiceNumber(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      // Get next invoice number
      const nextNumber = await this.getInvoiceService().getNextInvoiceNumber(tenantId);

      logSuccess('Next invoice number retrieved', req, { nextNumber });

      sendSuccess(res, { nextInvoiceNumber: nextNumber });
    } catch (error) {
      logError('Error getting next invoice number', error, req);

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }
}
