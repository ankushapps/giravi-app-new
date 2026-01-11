import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare class FileUploadController {
    private fileUploadService;
    constructor();
    private getFileUploadService;
    /**
     * Upload a single file with authentication and validation
     * POST /v1/files/upload
     */
    uploadSingleFile(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=FileUploadController.d.ts.map