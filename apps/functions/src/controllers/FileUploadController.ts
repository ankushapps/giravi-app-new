import { Response } from 'express';
import { FileUploadService } from '../services/FileUploadService';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../types';
import { extractTenantId, logError, logSuccess } from '../utils/controllerHelpers';

export class FileUploadController {
    private fileUploadService: FileUploadService | null = null;

    constructor() {
        // Don't initialize FileUploadService here to avoid Firebase initialization issues
    }

    private getFileUploadService(): FileUploadService {
        if (!this.fileUploadService) {
            this.fileUploadService = new FileUploadService();
        }
        return this.fileUploadService;
    }

    /**
     * Upload a single file with authentication and validation
     * POST /v1/files/upload
     */
    async uploadSingleFile(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            // Extract tenant ID from authenticated user
            const tenantId = extractTenantId(req, res);
            if (!tenantId) return; // Error already sent by extractTenantId

            // Validate file presence
            if (!req.body.file) {
                return sendError(res, 'VALIDATION_ERROR', 'No file provided', 400);
            }

            const uploadedFile = req.body.file;

            // Validate file using FileUploadService
            const fileUploadService = this.getFileUploadService();
            const validationResult = fileUploadService.validateFile(uploadedFile);

            if (!validationResult.isValid) {
                return sendError(res, 'FILE_VALIDATION_ERROR',
                    `File validation failed: ${validationResult.error}`, 400);
            }

            // Upload file with proper folder structure
            const folder = `tenants/${tenantId}/uploads`;
            const uploadResult = await fileUploadService.uploadFile(uploadedFile, folder);

            // Format successful upload response with file metadata
            const responseData = {
                url: uploadResult.url,
                fileName: uploadResult.fileName,
                originalName: uploadedFile.originalname,
                size: uploadedFile.size,
                mimeType: uploadedFile.mimetype,
                uploadedAt: new Date().toISOString()
            };

            // Log successful upload
            logSuccess('Single file uploaded successfully', req, {
                fileName: uploadResult.fileName,
                originalName: uploadedFile.originalname,
                fileSize: uploadedFile.size,
                mimeType: uploadedFile.mimetype,
                tenantId
            });

            sendSuccess(res, responseData);

        } catch (error) {
            // Log error with context
            logError('Error uploading single file', error, req, {
                fileName: req.file?.originalname,
                fileSize: req.file?.size,
                mimeType: req.file?.mimetype
            });

            // Handle specific validation and upload errors with proper error response structure
            if (error instanceof Error && error.message.includes('validation')) {
                return sendError(res, 'FILE_VALIDATION_ERROR', error.message, 400);
            }

            if (error instanceof Error && error.message.includes('upload')) {
                return sendError(res, 'UPLOAD_ERROR', error.message, 500);
            }

            // Generic error response following existing patterns
            sendError(res, 'UPLOAD_ERROR',
                error instanceof Error ? error.message : 'File upload failed', 500);
        }
    }
}