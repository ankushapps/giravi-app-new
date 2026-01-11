import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as logger from 'firebase-functions/logger';
import express from 'express';
import cors from 'cors';
import { sendSuccess } from './utils/response';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';
import { AuthenticatedRequest } from './types';
import { FileUploadController } from './controllers';
import { authenticateUser } from './middleware/auth';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

const app = express();

// Request logging middleware
app.use((req: AuthenticatedRequest, res, next) => {
  const startTime = Date.now();

  // Log incoming request
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    timestamp: new Date().toISOString(),
    requestId: req.get('X-Request-ID') || `req_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData: any = {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString()
    };

    // Add tenant context if user is authenticated
    if (req.user) {
      logData.tenantId = req.user.tenantId;
      logData.userId = req.user.uid;
    }

    if (res.statusCode >= 400) {
      logger.warn('Request completed with error', logData);
    } else {
      logger.info('Request completed successfully', logData);
    }
  });

  next();
});

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID']
}));

// For file upload routes, use raw body parser to preserve the buffer
app.use('/uploadme', express.raw({ type: 'multipart/form-data', limit: '50mb' }));

// Import auth middleware

// File upload test endpoint with authentication
app.post('/uploadme', authenticateUser, async (req: AuthenticatedRequest, res) => {
  try {
    const Busboy = require('busboy');
    const { Readable } = require('stream');

    logger.info('Upload request received', {
      contentType: req.get('content-type'),
      bodyType: typeof req.body,
      bodyLength: req.body ? req.body.length : 0
    });

    // Create a readable stream from the buffer
    const bufferStream = new Readable();
    bufferStream.push(req.body);
    bufferStream.push(null);

    const busboy = Busboy({ headers: req.headers });

    const files: any[] = [];
    const fields: any = {};

    busboy.on('file', (fieldname: string, file: any, info: any) => {
      const { filename, encoding, mimeType } = info;
      logger.info('File detected', { fieldname, filename, encoding, mimeType });

      const chunks: Buffer[] = [];

      file.on('data', (data: Buffer) => {
        chunks.push(data);
      });

      file.on('end', () => {
        const buffer = Buffer.concat(chunks);
        files.push({
          fieldname,
          originalname: filename,
          encoding,
          mimetype: mimeType,
          buffer,
          size: buffer.length
        });
        logger.info('File upload complete', { filename, size: buffer.length });
      });
    });

    busboy.on('field', (fieldname: string, value: any) => {
      fields[fieldname] = value;
    });

    busboy.on('finish', async () => {
      try {
        if (files.length === 0) {
          res.status(400).json({ message: 'No file uploaded.' });
          return;
        }

        // Attach the file to req.body for FileUploadController
        req.body = {
          file: files[0],
          ...fields
        };

        // Use FileUploadController to handle the upload
        const fileUploadController = new FileUploadController();
        await fileUploadController.uploadSingleFile(req, res);

      } catch (error) {
        logger.error('Error in busboy finish handler', { error });
        if (!res.headersSent) {
          res.status(500).json({ message: 'Error processing upload.' });
        }
      }
    });

    busboy.on('error', (error: Error) => {
      logger.error('Busboy error', { error: error.message, stack: error.stack });
      if (!res.headersSent) {
        res.status(500).json({ message: 'Error parsing file upload.', error: error.message });
      }
    });

    // Pipe the buffer stream to busboy
    bufferStream.pipe(busboy);

  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Server error.' });
    }
  }
});

// Apply JSON and URL-encoded body parsing for other routes
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint (unprotected)
app.get('/health', (_req, res) => {
  logger.info('Health check requested');

  sendSuccess(res, {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'giravi-backend-api',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    authentication: 'Firebase Auth Required for /v1/* endpoints',
    features: {
      multiTenant: true,
      fileUpload: true,
      interestCalculation: true,
      documentManagement: true,
      invoiceManagement: true
    },
    database: {
      firestore: 'connected',
      multiTenantIsolation: 'enabled'
    },
    storage: {
      cloudStorage: 'connected',
      tenantBasedFolders: 'enabled'
    }
  });
});

// Test endpoint for quick verification (unprotected)
app.get('/test', (_req, res) => {
  logger.info('Test endpoint requested');

  sendSuccess(res, {
    message: 'Giravi Backend API is working Ohooo!',
    timestamp: new Date().toISOString(),
    authentication: {
      required: 'All /v1/* endpoints require Firebase Authentication',
      format: 'Authorization: Bearer <firebase-id-token>',
      documentation: 'See EXAMPLE_REQUESTS.md for authentication examples'
    },
    endpoints: {
      // Unprotected endpoints
      health: 'GET /health - Service health check',
      test: 'GET /test - API connectivity test',

      // Protected endpoints (require authentication)
      customers: {
        list: 'GET /v1/customers (🔒 Auth Required)',
        create: 'POST /v1/customers (🔒 Auth Required)',
        get: 'GET /v1/customers/:id (🔒 Auth Required)',
        updateDocuments: 'PUT /v1/customers/:id/documents (🔒 Auth Required)'
      },
      loans: {
        create: 'POST /v1/loans (🔒 Auth Required)',
        get: 'GET /v1/loans/:id (🔒 Auth Required)',
        getDetails: 'GET /v1/loans/:id/details (🔒 Auth Required)',
        getSchedule: 'GET /v1/loans/:id/schedule (🔒 Auth Required)',
        calculateInterest: 'POST /v1/loans/calculate-interest (🔒 Auth Required)'
      },
      transactions: {
        add: 'POST /v1/loans/:loanId/transactions (🔒 Auth Required)'
      },
      files: {
        add: 'POST /v1/files (🔒 Auth Required)'
      },
      invoices: {
        create: 'POST /v1/invoices (🔒 Auth Required)',
        get: 'GET /v1/invoices/:id (🔒 Auth Required)',
        list: 'GET /v1/invoices (🔒 Auth Required)'
      }
    },
    features: {
      multiTenancy: 'Enabled - Complete tenant isolation',
      fileUpload: 'Enabled - Customer documents and loan item images',
      interestCalculation: 'Enabled - Multiple calculation types supported',
      invoiceManagement: 'Enabled - Create and manage invoices',
      authentication: 'Firebase Auth integration',
      validation: 'Joi schema validation',
      errorHandling: 'Comprehensive error handling and logging'
    },
    infrastructure: {
      database: 'Firestore with tenant isolation',
      storage: 'Cloud Storage with tenant-based organization',
      functions: 'Firebase Cloud Functions',
      monorepo: 'Enabled with workspace management'
    }
  });
});

// Protected API routes (require authentication)
app.use('/v1', routes);

// Handle 404 for unknown routes
// app.all('/*', (req, res) => {
//   logger.warn('Route not found', {
//     method: req.method,
//     path: req.path,
//     ip: req.ip
//   });

//   res.status(404).json({
//     success: false,
//     error: {
//       code: 'ROUTE_NOT_FOUND',
//       message: `Route ${req.method} ${req.path} not found`,
//       availableEndpoints: {
//         health: 'GET /health',
//         test: 'GET /test',
//         api: 'All /v1/* endpoints require authentication'
//       }
//     },
//     timestamp: new Date().toISOString()
//   });
// });

// Global error handler (must be last)
app.use(errorHandler);

// Log startup information
logger.info('Giravi Backend API initialized', {
  timestamp: new Date().toISOString(),
  environment: process.env.NODE_ENV || 'development',
  features: {
    authentication: 'Firebase Auth',
    multiTenancy: 'User-based tenant isolation',
    fileUpload: 'Cloud Storage integration',
    interestCalculation: 'Multiple calculation types',
    validation: 'Joi schema validation',
    errorHandling: 'Comprehensive error handling',
    logging: 'Structured logging with tenant context'
  }
});

// Export the Express app as a Firebase Function
export const api = functions.https.onRequest(app);

// Export scheduled functions
// export { processInterestAccruals } from './scheduled/processInterestAccruals';