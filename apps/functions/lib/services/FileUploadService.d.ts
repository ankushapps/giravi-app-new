export interface FileValidationResult {
    isValid: boolean;
    error?: string;
}
export interface UploadResult {
    url: string;
    fileName: string;
    filePath: string;
}
export declare class FileUploadService {
    private storage;
    private bucketName;
    private readonly ALLOWED_MIME_TYPES;
    private readonly ALLOWED_EXTENSIONS;
    private readonly MAX_FILE_SIZE;
    constructor(bucketName?: string);
    /**
     * Validates file type based on MIME type and extension
     */
    validateFileType(file: Express.Multer.File): FileValidationResult;
    /**
     * Validates file size
     */
    validateFileSize(file: Express.Multer.File): FileValidationResult;
    /**
     * Validates file completely (type and size)
     */
    validateFile(file: Express.Multer.File): FileValidationResult;
    /**
     * Generates a unique filename with timestamp
     */
    generateFileName(originalName: string): string;
    /**
     * Uploads a file to Cloud Storage
     */
    uploadFile(file: Express.Multer.File, folder: string, customFileName?: string): Promise<UploadResult>;
    /**
     * Uploads customer documents (Aadhar and PAN cards) with tenant isolation
     */
    uploadCustomerDocuments(customerId: string, tenantId: string, files: {
        aadharCard?: Express.Multer.File;
        panCard?: Express.Multer.File;
    }): Promise<{
        aadharCardUrl?: string;
        panCardUrl?: string;
    }>;
    /**
     * Uploads loan item images with tenant isolation
     */
    uploadLoanItemImages(loanId: string, tenantId: string, itemImages: Express.Multer.File[]): Promise<string[]>;
    /**
     * Deletes a file from Cloud Storage
     */
    deleteFile(filePath: string): Promise<void>;
    /**
     * Gets file metadata
     */
    getFileMetadata(filePath: string): Promise<any>;
    /**
     * Checks if file exists in storage
     */
    fileExists(filePath: string): Promise<boolean>;
}
//# sourceMappingURL=FileUploadService.d.ts.map