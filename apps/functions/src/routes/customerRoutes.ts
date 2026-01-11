import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { CustomerController } from '../controllers/CustomerController';

const router = Router();
const customerController = new CustomerController();

// Configure multer for customer document uploads
// const upload = multer({
//   storage: multer.memoryStorage(),
//   limits: {
//     fileSize: 5 * 1024 * 1024, // 5MB limit per file
//     files: 2 // Maximum 2 files (Aadhar + PAN)
//   },
//   fileFilter: (_req, file, cb) => {
//     // Allow only image files and PDFs for documents
//     const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
//     if (allowedMimeTypes.includes(file.mimetype)) {
//       cb(null, true);
//     } else {
//       cb(new Error('Invalid file type. Only JPEG, PNG, and PDF files are allowed for documents.'));
//     }
//   }
// });

// Multer error handler middleware
// const handleMulterError = (err: any, req: any, res: any, next: any) => {
//   console.error('Multer error:', err);
//   if (err instanceof multer.MulterError) {
//     if (err.code === 'LIMIT_FILE_SIZE') {
//       return res.status(400).json({
//         success: false,
//         error: {
//           code: 'FILE_TOO_LARGE',
//           message: 'File size exceeds 5MB limit'
//         }
//       });
//     }
//     if (err.code === 'LIMIT_FILE_COUNT') {
//       return res.status(400).json({
//         success: false,
//         error: {
//           code: 'TOO_MANY_FILES',
//           message: 'Maximum 2 files allowed'
//         }
//       });
//     }
//   }
//   if (err.message.includes('Invalid file type')) {
//     return res.status(400).json({
//       success: false,
//       error: {
//         code: 'INVALID_FILE_TYPE',
//         message: err.message
//       }
//     });
//   }
//   next(err);
// };

/**
 * @route POST /v1/customers/debug
 * @desc Debug endpoint to test customer creation
 * @access Protected (requires authentication)
 */
router.post('/debug', (req: Request, res: Response) => customerController.debugCreateCustomer(req, res));

/**
 * @route POST /v1/customers/simple
 * @desc Create customer without file upload (JSON only)
 * @access Protected (requires authentication)
 */
router.post('/simple', (req: Request, res: Response) => customerController.createCustomer(req, res));

/**
 * @route POST /v1/customers/test-upload
 * @desc Test multipart form data parsing
 * @access Protected (requires authentication)
 */
// router.post('/test-upload', upload.fields([
//   { name: 'aadharCard', maxCount: 1 },
//   { name: 'panCard', maxCount: 1 }
// ]), handleMulterError, (req: Request, res: Response) => customerController.testUpload(req, res));

/**
 * @route POST /v1/customers
 * @desc Create a new customer with tenant isolation and optional document uploads
 * @access Protected (requires authentication)
 * @body CustomerInput - Customer data (JSON or form-data)
 * @files aadharCard - Aadhar card image/PDF (optional)
 * @files panCard - PAN card image/PDF (optional)
 */
router.post('/', 
  (req: Request, res: Response) => customerController.createCustomer(req, res)
);

/**
 * @route GET /v1/customers/:id
 * @desc Get a customer by ID with tenant validation
 * @access Protected (requires authentication)
 */
router.get('/:id', (req: Request, res: Response) => customerController.getCustomerById(req, res));

/**
 * @route GET /v1/customers
 * @desc Get all customers for authenticated tenant with pagination and optional search
 * @access Protected (requires authentication)
 * @query page - Page number (default: 1)
 * @query limit - Items per page (default: 10, max: 100)
 * @query search - Search term for customer names
 */
router.get('/', (req: Request, res: Response) => customerController.getAllCustomers(req, res));

/**
 * @route POST /v1/customers/upload-file
 * @desc Upload a single file and return the URL
 * @access Protected (requires authentication)
 * @files file - Single file to upload (image/PDF)
 */
// router.post('/upload-file', upload.single('file'), handleMulterError, (req: Request, res: Response) => customerController.uploadFile(req, res));

/**
 * @route POST /v1/customers/create-with-urls
 * @desc Create a new customer with document URLs instead of files
 * @access Protected (requires authentication)
 * @body CustomerInput with aadharCardUrl and panCardUrl
 */
router.post('/create-with-urls', (req: Request, res: Response) => customerController.createCustomerWithUrls(req, res));

/**
 * @route PUT /v1/customers/:id/documents
 * @desc Update customer documents (Aadhar and PAN cards)
 * @access Protected (requires authentication)
 * @param id - Customer ID
 * @files aadharCard - Aadhar card image/PDF (optional)
 * @files panCard - PAN card image/PDF (optional)
 */
// router.put('/:id/documents', upload.fields([
//   { name: 'aadharCard', maxCount: 1 },
//   { name: 'panCard', maxCount: 1 }
// ]), handleMulterError, (req: Request, res: Response) => customerController.updateCustomerDocuments(req, res));

export default router;