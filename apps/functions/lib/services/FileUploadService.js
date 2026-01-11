"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileUploadService = void 0;
const storage_1 = require("@google-cloud/storage");
const crypto_1 = require("crypto");
const path = __importStar(require("path"));
class FileUploadService {
    constructor(bucketName) {
        // Allowed file types and their MIME types
        this.ALLOWED_MIME_TYPES = [
            'image/jpeg',
            'image/jpg',
            'image/png',
            'application/pdf'
        ];
        // Allowed file extensions
        this.ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];
        // Maximum file size in bytes (5MB)
        this.MAX_FILE_SIZE = 5 * 1024 * 1024;
        // Initialize storage with emulator support
        if (process.env.FUNCTIONS_EMULATOR) {
            console.log('Initializing Storage for emulator environment');
            this.storage = new storage_1.Storage({
                apiEndpoint: 'http://localhost:9199',
                projectId: process.env.GCLOUD_PROJECT || 'giravi-dev'
            });
        }
        else {
            this.storage = new storage_1.Storage();
        }
        // Get bucket name from multiple sources
        // Priority: 1. Passed parameter, 2. Environment variable, 3. Default bucket from admin
        if (bucketName) {
            this.bucketName = bucketName;
        }
        else if (process.env.FIREBASE_STORAGE_BUCKET) {
            this.bucketName = process.env.FIREBASE_STORAGE_BUCKET;
        }
        else {
            // Use the default bucket from Firebase Admin
            try {
                const admin = require('firebase-admin');
                const defaultBucket = admin.storage().bucket();
                this.bucketName = defaultBucket.name;
            }
            catch (error) {
                // Fallback to constructing from project ID
                this.bucketName = (process.env.GCLOUD_PROJECT || 'giravi-dev') + '.firebasestorage.app';
            }
        }
        console.log('FileUploadService initialized:', {
            emulator: !!process.env.FUNCTIONS_EMULATOR,
            bucket: this.bucketName,
            projectId: process.env.GCLOUD_PROJECT
        });
    }
    /**
     * Validates file type based on MIME type and extension
     */
    validateFileType(file) {
        // Check MIME type
        if (!this.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            return {
                isValid: false,
                error: `Invalid file type. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`
            };
        }
        // Check file extension
        const fileExtension = path.extname(file.originalname).toLowerCase();
        if (!this.ALLOWED_EXTENSIONS.includes(fileExtension)) {
            return {
                isValid: false,
                error: `Invalid file extension. Allowed extensions: ${this.ALLOWED_EXTENSIONS.join(', ')}`
            };
        }
        return { isValid: true };
    }
    /**
     * Validates file size
     */
    validateFileSize(file) {
        if (file.size > this.MAX_FILE_SIZE) {
            const maxSizeMB = this.MAX_FILE_SIZE / (1024 * 1024);
            return {
                isValid: false,
                error: `File size exceeds maximum limit of ${maxSizeMB}MB`
            };
        }
        return { isValid: true };
    }
    /**
     * Validates file completely (type and size)
     */
    validateFile(file) {
        const typeValidation = this.validateFileType(file);
        if (!typeValidation.isValid) {
            return typeValidation;
        }
        const sizeValidation = this.validateFileSize(file);
        if (!sizeValidation.isValid) {
            return sizeValidation;
        }
        return { isValid: true };
    }
    /**
     * Generates a unique filename with timestamp
     */
    generateFileName(originalName) {
        const extension = path.extname(originalName);
        const timestamp = Date.now();
        const uuid = (0, crypto_1.randomUUID)().substring(0, 8);
        return `${timestamp}-${uuid}${extension}`;
    }
    /**
     * Uploads a file to Cloud Storage
     */
    async uploadFile(file, folder, customFileName) {
        // Validate file first
        const validation = this.validateFile(file);
        if (!validation.isValid) {
            throw new Error(validation.error);
        }
        // Generate filename
        const fileName = customFileName || this.generateFileName(file.originalname);
        const filePath = `${folder}/${fileName}`;
        try {
            // Get bucket reference
            const bucket = this.storage.bucket(this.bucketName);
            const fileRef = bucket.file(filePath);
            // Upload file
            await fileRef.save(file.buffer, {
                metadata: {
                    contentType: file.mimetype,
                    metadata: {
                        originalName: file.originalname,
                        uploadedAt: new Date().toISOString()
                    }
                }
            });
            // Make file publicly readable
            await fileRef.makePublic();
            // Generate URL based on environment
            let url;
            if (process.env.FUNCTIONS_EMULATOR) {
                // In emulator, use the emulator URL
                url = `http://localhost:9199/v0/b/${this.bucketName}/o/${encodeURIComponent(filePath)}?alt=media`;
            }
            else {
                // In production, use public URL
                url = `https://storage.googleapis.com/${this.bucketName}/${encodeURIComponent(filePath)}`;
            }
            return {
                url,
                fileName,
                filePath
            };
        }
        catch (error) {
            throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Uploads customer documents (Aadhar and PAN cards) with tenant isolation
     */
    async uploadCustomerDocuments(customerId, tenantId, files) {
        var _a, _b, _c, _d;
        console.log('=== FILE UPLOAD DEBUG ===');
        console.log('Bucket name:', this.bucketName);
        console.log('Files to upload:', {
            hasAadhar: !!files.aadharCard,
            hasPan: !!files.panCard,
            aadharSize: (_a = files.aadharCard) === null || _a === void 0 ? void 0 : _a.size,
            panSize: (_b = files.panCard) === null || _b === void 0 ? void 0 : _b.size,
            aadharType: (_c = files.aadharCard) === null || _c === void 0 ? void 0 : _c.mimetype,
            panType: (_d = files.panCard) === null || _d === void 0 ? void 0 : _d.mimetype
        });
        const results = {};
        const folder = `tenants/${tenantId}/customers/${customerId}`;
        try {
            // Test bucket access first
            const bucket = this.storage.bucket(this.bucketName);
            console.log('Bucket reference created:', bucket.name);
            if (files.aadharCard) {
                console.log('Uploading Aadhar card...');
                const aadharResult = await this.uploadFile(files.aadharCard, folder, `aadhar-card${path.extname(files.aadharCard.originalname)}`);
                results.aadharCardUrl = aadharResult.url;
                console.log('Aadhar uploaded successfully:', aadharResult.url);
            }
            if (files.panCard) {
                console.log('Uploading PAN card...');
                const panResult = await this.uploadFile(files.panCard, folder, `pan-card${path.extname(files.panCard.originalname)}`);
                results.panCardUrl = panResult.url;
                console.log('PAN uploaded successfully:', panResult.url);
            }
            return results;
        }
        catch (error) {
            console.error('=== FILE UPLOAD ERROR ===');
            console.error('Error details:', {
                error: error instanceof Error ? error.message : 'Unknown error',
                stack: error instanceof Error ? error.stack : undefined,
                bucket: this.bucketName,
                folder,
                emulator: !!process.env.FUNCTIONS_EMULATOR
            });
            throw new Error(`Failed to upload customer documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Uploads loan item images with tenant isolation
     */
    async uploadLoanItemImages(loanId, tenantId, itemImages) {
        // Organize files by tenant ID for data isolation
        const folder = `tenants/${tenantId}/loans/${loanId}/items`;
        const uploadPromises = itemImages.map((file, index) => this.uploadFile(file, folder, `item-${index + 1}-${this.generateFileName(file.originalname)}`));
        try {
            const results = await Promise.all(uploadPromises);
            return results.map(result => result.url);
        }
        catch (error) {
            throw new Error(`Failed to upload loan item images: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Deletes a file from Cloud Storage
     */
    async deleteFile(filePath) {
        try {
            const bucket = this.storage.bucket(this.bucketName);
            const file = bucket.file(filePath);
            await file.delete();
        }
        catch (error) {
            throw new Error(`Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Gets file metadata
     */
    async getFileMetadata(filePath) {
        try {
            const bucket = this.storage.bucket(this.bucketName);
            const file = bucket.file(filePath);
            const [metadata] = await file.getMetadata();
            return metadata;
        }
        catch (error) {
            throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Checks if file exists in storage
     */
    async fileExists(filePath) {
        try {
            const bucket = this.storage.bucket(this.bucketName);
            const file = bucket.file(filePath);
            const [exists] = await file.exists();
            return exists;
        }
        catch (error) {
            return false;
        }
    }
}
exports.FileUploadService = FileUploadService;
//# sourceMappingURL=FileUploadService.js.map