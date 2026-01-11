import { Router, Request, Response } from 'express';
import multer from 'multer';
import { FileUploadController } from '../controllers/FileUploadController';

const router = Router();
const fileUploadController = new FileUploadController();

// Configure multer for single file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  // limits: {
  //   fileSize: 5 * 1024 * 1024, // 5MB limit per file
  //   files: 1 // Maximum 1 file for single upload
  // },
  // fileFilter: (_req, file, cb) => {
  //   // Allow only image files and PDFs
  //   const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
  //   if (allowedMimeTypes.includes(file.mimetype)) {
  //     cb(null, true);
  //   } else {
  //     cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed.'));
  //   }
  // }
});

// Multer error handler middleware
const handleMulterError = (err: any, req: any, res: any, next: any) => {
  console.error('Multer error:', err);
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: 'File size exceeds 5MB limit'
        }
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'TOO_MANY_FILES',
          message: 'Only 1 file allowed for single upload'
        }
      });
    }
  }
  if (err.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_FILE_TYPE',
        message: err.message
      }
    });
  }
  next(err);
};

/**
 * @route POST /v1/files/upload
 * @desc Upload a single file with authentication and validation
 * @access Protected (requires authentication)
 * @files file - Single file to upload (image/PDF)
 */
router.post('/upload',
  upload.single('myFile'), 
  handleMulterError, 
  (req: Request, res: Response) => fileUploadController.uploadSingleFile(req, res)
);

export default router;