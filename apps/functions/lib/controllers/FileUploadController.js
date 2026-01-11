"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileUploadController = void 0;
const FileUploadService_1 = require("../services/FileUploadService");
const response_1 = require("../utils/response");
const controllerHelpers_1 = require("../utils/controllerHelpers");
class FileUploadController {
    constructor() {
        this.fileUploadService = null;
        // Don't initialize FileUploadService here to avoid Firebase initialization issues
    }
    getFileUploadService() {
        if (!this.fileUploadService) {
            this.fileUploadService = new FileUploadService_1.FileUploadService();
        }
        return this.fileUploadService;
    }
    /**
     * Upload a single file with authentication and validation
     * POST /v1/files/upload
     */
    async uploadSingleFile(req, res) {
        var _a, _b, _c;
        try {
            // Extract tenant ID from authenticated user
            const tenantId = (0, controllerHelpers_1.extractTenantId)(req, res);
            if (!tenantId)
                return; // Error already sent by extractTenantId
            // Validate file presence
            if (!req.body.file) {
                return (0, response_1.sendError)(res, 'VALIDATION_ERROR', 'No file provided', 400);
            }
            const uploadedFile = req.body.file;
            // Validate file using FileUploadService
            const fileUploadService = this.getFileUploadService();
            const validationResult = fileUploadService.validateFile(uploadedFile);
            if (!validationResult.isValid) {
                return (0, response_1.sendError)(res, 'FILE_VALIDATION_ERROR', `File validation failed: ${validationResult.error}`, 400);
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
            (0, controllerHelpers_1.logSuccess)('Single file uploaded successfully', req, {
                fileName: uploadResult.fileName,
                originalName: uploadedFile.originalname,
                fileSize: uploadedFile.size,
                mimeType: uploadedFile.mimetype,
                tenantId
            });
            (0, response_1.sendSuccess)(res, responseData);
        }
        catch (error) {
            // Log error with context
            (0, controllerHelpers_1.logError)('Error uploading single file', error, req, {
                fileName: (_a = req.file) === null || _a === void 0 ? void 0 : _a.originalname,
                fileSize: (_b = req.file) === null || _b === void 0 ? void 0 : _b.size,
                mimeType: (_c = req.file) === null || _c === void 0 ? void 0 : _c.mimetype
            });
            // Handle specific validation and upload errors with proper error response structure
            if (error instanceof Error && error.message.includes('validation')) {
                return (0, response_1.sendError)(res, 'FILE_VALIDATION_ERROR', error.message, 400);
            }
            if (error instanceof Error && error.message.includes('upload')) {
                return (0, response_1.sendError)(res, 'UPLOAD_ERROR', error.message, 500);
            }
            // Generic error response following existing patterns
            (0, response_1.sendError)(res, 'UPLOAD_ERROR', error instanceof Error ? error.message : 'File upload failed', 500);
        }
    }
}
exports.FileUploadController = FileUploadController;
//# sourceMappingURL=FileUploadController.js.map