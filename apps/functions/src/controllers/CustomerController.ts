import { Response } from 'express';
import { CustomerService } from '../services/CustomerService';
import { sendSuccess, sendError } from '../utils/response';
import { validateCustomerInput } from '../utils/validation';
import { CustomValidationError, AuthenticatedRequest } from '../types';
import { extractTenantId, validateRequiredParam, logError, logSuccess } from '../utils/controllerHelpers';

export class CustomerController {
  private customerService: CustomerService | null = null;

  constructor() {
    // Don't initialize CustomerService here to avoid Firebase initialization issues
  }

  private getCustomerService(): CustomerService {
    if (!this.customerService) {
      this.customerService = new CustomerService();
    }
    return this.customerService;
  }

  /**
   * Create a new customer with tenant isolation and optional document uploads
   * POST /v1/customers
   * Supports multipart/form-data with aadharCard and panCard files
   */
  async createCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      console.log('=== CREATE CUSTOMER DEBUG ===');
      console.log('Request body keys:', Object.keys(req.body));
      console.log('Request body:', req.body);
      console.log('Request files:', req.files);
      console.log('Has files:', !!req.files);
      console.log('Content-Type:', req.headers['content-type']);
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      const files = req.files as any; // Multer files object

      // Filter out file fields from body data (they should be in req.files, not req.body)
      const customerData = { ...req.body };

      // Check if aadharCard/panCard are in body (they shouldn't be)
      if ('aadharCard' in req.body) {
        console.log('ERROR: aadharCard found in body - multer not working');
        delete customerData.aadharCard;
      }
      if ('panCard' in req.body) {
        console.log('ERROR: panCard found in body - multer not working');
        delete customerData.panCard;
      }

      console.log('Customer data to validate:', customerData);
      console.log('Files received:', files);

      // Validate input data
      const validationResult = validateCustomerInput(customerData);
      console.log('Validation result:', validationResult);

      if (!validationResult.isValid) {
        console.log('Validation failed:', validationResult.errors);
        return sendError(res, 'VALIDATION_ERROR',
          `Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`,
          400);
      }

      // Validate document files if provided
      if (files && (files.aadharCard || files.panCard)) {
        const documentValidation = this.getCustomerService().validateCustomerDocuments(files);
        if (!documentValidation.isValid) {
          return sendError(res, 'FILE_VALIDATION_ERROR',
            `Document validation failed: ${documentValidation.errors.join(', ')}`,
            400);
        }
      }

      // Prepare documents for upload
      const documents: { aadharCard?: Express.Multer.File; panCard?: Express.Multer.File } = {};
      if (files?.aadharCard && files.aadharCard.length > 0) {
        documents.aadharCard = files.aadharCard[0];
      }
      if (files?.panCard && files.panCard.length > 0) {
        documents.panCard = files.panCard[0];
      }

      // Create customer with tenant ID and documents
      const customer = await this.getCustomerService().createCustomer(customerData, tenantId, documents);

      logSuccess('Customer created successfully', req, {
        customerId: customer.id,
        hasAadharCard: !!customer.aadharCardUrl,
        hasPanCard: !!customer.panCardUrl
      });

      sendSuccess(res, customer, 201);
    } catch (error) {
      console.error('=== CREATE CUSTOMER ERROR ===');
      console.error('Error:', error);
      console.error('Stack:', error instanceof Error ? error.stack : 'No stack trace');

      logError('Error creating customer', error, req);

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Debug endpoint to test customer creation without files
   * POST /v1/customers/debug
   */
  async debugCreateCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      console.log('=== DEBUG CREATE CUSTOMER ===');
      console.log('Headers:', req.headers);
      console.log('Body:', req.body);
      console.log('Files:', req.files);
      console.log('User:', req.user);

      const testCustomer = {
        firstName: 'Debug',
        lastName: 'Test',
        address: '123 Debug Street, Test City, Test State',
        mobile: '9876543210',
        email: 'debug@test.com'
      };

      console.log('Test customer data:', testCustomer);

      const validationResult = validateCustomerInput(testCustomer);
      console.log('Validation result:', validationResult);

      sendSuccess(res, {
        message: 'Debug endpoint working',
        user: req.user,
        testValidation: validationResult,
        receivedData: req.body,
        receivedFiles: req.files
      });
    } catch (error) {
      console.error('Debug endpoint error:', error);
      sendError(res, 'DEBUG_ERROR', error instanceof Error ? error.message : 'Debug failed', 500);
    }
  }

  /**
   * Test multipart form data parsing
   * POST /v1/customers/test-upload
   */
  async testUpload(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      console.log('=== TEST UPLOAD DEBUG ===');
      console.log('Content-Type:', req.headers['content-type']);
      console.log('Body keys:', Object.keys(req.body));
      console.log('Body:', req.body);
      console.log('Files:', req.files);
      console.log('Files type:', typeof req.files);
      console.log('Files is array:', Array.isArray(req.files));

      if (req.files) {
        console.log('Files object keys:', Object.keys(req.files));
        const files = req.files as any;
        if (files.aadharCard) {
          console.log('Aadhar files:', files.aadharCard);
        }
        if (files.panCard) {
          console.log('PAN files:', files.panCard);
        }
      }

      sendSuccess(res, {
        message: 'Upload test complete',
        body: req.body,
        files: req.files,
        hasFiles: !!req.files,
        fileKeys: req.files ? Object.keys(req.files) : []
      });
    } catch (error) {
      console.error('Test upload error:', error);
      sendError(res, 'TEST_ERROR', error instanceof Error ? error.message : 'Test failed', 500);
    }
  }

  /**
   * Get a customer by ID with tenant validation
   * GET /v1/customers/:id
   */
  async getCustomerById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { id } = req.params;

      if (!id || typeof id !== 'string' || id.trim().length === 0) {
        return sendError(res, 'VALIDATION_ERROR', 'Customer ID is required', 400);
      }

      // Get customer with tenant validation
      const customer = await this.getCustomerService().getCustomerById(id, tenantId);

      if (!customer) {
        return sendError(res, 'NOT_FOUND', `Customer with id ${id} not found`, 404);
      }

      sendSuccess(res, customer);
    } catch (error) {
      console.error('Error retrieving customer:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        customerId: req.params.id,
        tenantId: req.user?.tenantId,
        userId: req.user?.uid
      });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Get all customers for the authenticated tenant with optional pagination
   * GET /v1/customers
   */
  async getAllCustomers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      if (!req.user) {
        return sendError(res, 'AUTHENTICATION_ERROR', 'User not authenticated', 401);
      }

      const { tenantId } = req.user;
      const { page = '1', limit = '10', search } = req.query;

      // Parse and validate pagination parameters
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      if (isNaN(pageNum) || pageNum < 1) {
        return sendError(res, 'VALIDATION_ERROR', 'Page must be a positive integer', 400);
      }

      if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
        return sendError(res, 'VALIDATION_ERROR', 'Limit must be between 1 and 100', 400);
      }

      // Get customers filtered by tenant ID
      const customers = await this.getCustomerService().getAllCustomers({
        page: pageNum,
        limit: limitNum,
        search: search as string
      }, tenantId);

      sendSuccess(res, customers);
    } catch (error) {
      console.error('Error retrieving customers:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        tenantId: req.user?.tenantId,
        userId: req.user?.uid,
        queryParams: req.query
      });

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Update customer documents (Aadhar and PAN cards)
   * PUT /v1/customers/:id/documents
   * Requires multipart/form-data with aadharCard and/or panCard files
   */
  async updateCustomerDocuments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return; // Error already sent by extractTenantId

      // Validate customer ID parameter
      const customerId = validateRequiredParam(req.params.id, 'Customer ID', res);
      if (!customerId) return; // Error already sent by validateRequiredParam

      const files = req.files as any; // Multer files object

      // Ensure at least one document is provided
      if (!files || (!files.aadharCard && !files.panCard)) {
        return sendError(res, 'VALIDATION_ERROR',
          'At least one document (aadharCard or panCard) must be provided', 400);
      }

      // Validate document files
      const documentValidation = this.getCustomerService().validateCustomerDocuments(files);
      if (!documentValidation.isValid) {
        return sendError(res, 'FILE_VALIDATION_ERROR',
          `Document validation failed: ${documentValidation.errors.join(', ')}`,
          400);
      }

      // Prepare documents for upload
      const documents: { aadharCard?: Express.Multer.File; panCard?: Express.Multer.File } = {};
      if (files?.aadharCard && files.aadharCard.length > 0) {
        documents.aadharCard = files.aadharCard[0];
      }
      if (files?.panCard && files.panCard.length > 0) {
        documents.panCard = files.panCard[0];
      }

      // Update customer documents
      const updatedCustomer = await this.getCustomerService().updateCustomerDocuments(
        customerId,
        tenantId,
        documents
      );

      if (!updatedCustomer) {
        return sendError(res, 'NOT_FOUND', `Customer with id ${customerId} not found`, 404);
      }

      logSuccess('Customer documents updated successfully', req, {
        customerId,
        hasAadharCard: !!updatedCustomer.aadharCardUrl,
        hasPanCard: !!updatedCustomer.panCardUrl
      });

      sendSuccess(res, updatedCustomer);
    } catch (error) {
      logError('Error updating customer documents', error, req, { customerId: req.params.id });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Upload a single file and return the URL
   * POST /v1/customers/upload-file
   */
  async uploadFile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      console.log('=== FILE UPLOAD DEBUG ===');
      console.log('File:', req.file);

      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return;

      if (!req.file) {
        return sendError(res, 'VALIDATION_ERROR', 'No file provided', 400);
      }

      const uploadedFile = req.file;

      // Validate file
      const fileValidation = this.getCustomerService().validateCustomerDocuments({ 
        aadharCard: [uploadedFile]
      });
      
      if (!fileValidation.isValid) {
        return sendError(res, 'FILE_VALIDATION_ERROR', 
          `File validation failed: ${fileValidation.errors.join(', ')}`, 400);
      }

      // Upload file using FileUploadService
      const tempCustomerId = `temp-${Date.now()}`;
      const folder = `tenants/${tenantId}/temp/${tempCustomerId}`;
      
      const { FileUploadService } = await import('../services/FileUploadService');
      const fileUploadService = new FileUploadService();
      const result = await fileUploadService.uploadFile(uploadedFile, folder);

      logSuccess('File uploaded successfully', req, { 
        fileName: result.fileName,
        fileSize: uploadedFile.size
      });

      sendSuccess(res, {
        url: result.url,
        fileName: result.fileName,
        originalName: uploadedFile.originalname,
        size: uploadedFile.size
      });

    } catch (error) {
      logError('Error uploading file', error, req);
      sendError(res, 'UPLOAD_ERROR', 
        error instanceof Error ? error.message : 'File upload failed', 500);
    }
  }

  /**
   * Update customer basic info (name, mobile, etc.)
   * PUT /v1/customers/:id
   * This will also sync denormalized data in all related loans
   */
  async updateCustomer(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return;

      // Validate customer ID parameter
      const customerId = validateRequiredParam(req.params.id, 'Customer ID', res);
      if (!customerId) return;

      const customerData = req.body;

      // Update customer
      const updatedCustomer = await this.getCustomerService().updateCustomer(
        customerId,
        tenantId,
        customerData
      );

      if (!updatedCustomer) {
        return sendError(res, 'NOT_FOUND', `Customer with id ${customerId} not found`, 404);
      }

      logSuccess('Customer updated successfully', req, { customerId });

      sendSuccess(res, updatedCustomer);
    } catch (error) {
      logError('Error updating customer', error, req, { customerId: req.params.id });

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }

  /**
   * Create a new customer with URLs instead of files
   * POST /v1/customers/create-with-urls
   */
  async createCustomerWithUrls(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      console.log('=== CREATE CUSTOMER WITH URLS DEBUG ===');
      console.log('Request body:', req.body);

      // Extract tenant ID from authenticated user
      const tenantId = extractTenantId(req, res);
      if (!tenantId) return;

      const { aadharCardUrl, panCardUrl, ...customerData } = req.body;

      console.log('Customer data to validate:', customerData);
      console.log('Document URLs:', { aadharCardUrl, panCardUrl });

      // Validate input data
      const validationResult = validateCustomerInput(customerData);
      console.log('Validation result:', validationResult);

      if (!validationResult.isValid) {
        console.log('Validation failed:', validationResult.errors);
        return sendError(res, 'VALIDATION_ERROR',
          `Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`,
          400);
      }

      // Create customer with URLs
      const customer = await this.getCustomerService().createCustomerWithUrls(
        customerData, 
        tenantId, 
        { aadharCardUrl, panCardUrl }
      );

      logSuccess('Customer created successfully with URLs', req, {
        customerId: customer.id,
        hasAadharCard: !!customer.aadharCardUrl,
        hasPanCard: !!customer.panCardUrl
      });

      sendSuccess(res, customer, 201);
    } catch (error) {
      console.error('=== CREATE CUSTOMER WITH URLS ERROR ===');
      console.error('Error:', error);

      logError('Error creating customer with URLs', error, req);

      if (error instanceof CustomValidationError) {
        return sendError(res, 'VALIDATION_ERROR', error.message, 400);
      }

      sendError(res, 'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Unknown error occurred',
        500);
    }
  }
}