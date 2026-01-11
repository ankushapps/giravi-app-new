# Design Document

## Overview

The FileUploadController will be a dedicated controller class that centralizes all file upload functionality in the Giravi application. It will leverage the existing FileUploadService and follow the established patterns used in other controllers like CustomerController. The controller will provide RESTful endpoints for single file uploads, multiple file uploads, file deletion, and file metadata retrieval.

## Architecture

### Controller Structure
The FileUploadController will follow the same architectural patterns as existing controllers:
- Lazy initialization of dependencies to avoid Firebase initialization issues
- Proper error handling and logging using existing utilities
- Tenant isolation and authentication validation
- Structured response format using existing response utilities

### Integration Points
- **FileUploadService**: Existing service for actual file operations
- **Authentication Middleware**: Existing auth validation
- **Response Utilities**: Existing sendSuccess/sendError functions
- **Logging Utilities**: Existing logError/logSuccess functions
- **Multer Middleware**: Existing file upload middleware configuration

## Components and Interfaces

### FileUploadController Class

```typescript
export class FileUploadController {
  private fileUploadService: FileUploadService | null = null;

  constructor() {
    // Lazy initialization pattern
  }

  private getFileUploadService(): FileUploadService {
    // Lazy initialization to avoid Firebase issues
  }

  // Core upload methods
  async uploadSingleFile(req: AuthenticatedRequest, res: Response): Promise<void>
  async uploadMultipleFiles(req: AuthenticatedRequest, res: Response): Promise<void>
  async deleteFile(req: AuthenticatedRequest, res: Response): Promise<void>
  async getFileInfo(req: AuthenticatedRequest, res: Response): Promise<void>
}
```

### Request/Response Interfaces

```typescript
// Single file upload response
interface SingleFileUploadResponse {
  url: string;
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

// Multiple file upload response
interface MultipleFileUploadResponse {
  files: SingleFileUploadResponse[];
  totalFiles: number;
  successCount: number;
  errorCount: number;
  errors?: FileUploadError[];
}

// File upload error
interface FileUploadError {
  fileName: string;
  error: string;
  field?: string;
}

// File deletion response
interface FileDeletionResponse {
  success: boolean;
  fileName: string;
  message: string;
}

// File info response
interface FileInfoResponse {
  fileName: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  downloadUrl: string;
  exists: boolean;
}
```

### Route Definitions

```typescript
// Single file upload
POST /v1/files/upload
Content-Type: multipart/form-data
Body: { file: File }

// Multiple file upload
POST /v1/files/upload-multiple
Content-Type: multipart/form-data
Body: { files: File[] }

// Delete file
DELETE /v1/files/:fileName
Query: { folder?: string }

// Get file info
GET /v1/files/:fileName/info
Query: { folder?: string }
```

## Data Models

### File Storage Structure
Files will be organized in Cloud Storage following the existing tenant-based structure:
```
tenants/{tenantId}/uploads/{category}/{fileName}
```

Where:
- `tenantId`: Ensures tenant isolation
- `category`: File category (documents, images, temp, etc.)
- `fileName`: Generated unique filename

### File Metadata
File metadata will be tracked in the response but not persisted to database initially. Future enhancement could include Firestore metadata storage.

## Error Handling

### Validation Errors
- File type validation (MIME type and extension)
- File size validation (max 5MB per existing service)
- Required file validation
- Multiple file count validation

### Upload Errors
- Cloud Storage connection errors
- Permission errors
- Storage quota errors
- Network timeout errors

### Authentication Errors
- Missing authentication token
- Invalid tenant access
- Insufficient permissions

### Error Response Format
Following existing pattern:
```typescript
{
  success: false,
  error: {
    code: 'ERROR_CODE',
    message: 'User-friendly message',
    details?: 'Additional details for debugging'
  }
}
```

## Testing Strategy

### Unit Tests
- Controller method testing with mocked dependencies
- File validation testing
- Error handling testing
- Response format testing

### Integration Tests
- End-to-end file upload flow
- Authentication and tenant isolation
- File storage verification
- Error scenario testing

### Test Data
- Valid file samples (JPEG, PNG, PDF)
- Invalid file samples (wrong type, oversized)
- Mock authentication tokens
- Test tenant configurations

### Test Structure
```typescript
describe('FileUploadController', () => {
  describe('uploadSingleFile', () => {
    // Single file upload tests
  });
  
  describe('uploadMultipleFiles', () => {
    // Multiple file upload tests
  });
  
  describe('deleteFile', () => {
    // File deletion tests
  });
  
  describe('getFileInfo', () => {
    // File info retrieval tests
  });
});
```

## Security Considerations

### File Validation
- Strict MIME type checking
- File extension validation
- File size limits
- Content scanning for malicious files

### Access Control
- Tenant-based file isolation
- User authentication required
- File ownership verification for deletion/access

### Storage Security
- Secure file naming to prevent path traversal
- Temporary file cleanup
- Proper Cloud Storage permissions

## Performance Considerations

### File Upload Optimization
- Stream-based uploads for large files
- Parallel processing for multiple files
- Progress tracking for large uploads

### Error Recovery
- Retry logic for transient failures
- Partial success handling for multiple uploads
- Cleanup of failed uploads

### Monitoring
- Upload success/failure metrics
- File size and type analytics
- Performance monitoring for upload times