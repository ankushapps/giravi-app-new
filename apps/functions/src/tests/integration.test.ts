import request from 'supertest';
import * as admin from 'firebase-admin';
import { Express } from 'express';

// Mock Firebase Admin SDK for testing
jest.mock('firebase-admin', () => ({
  apps: [],
  initializeApp: jest.fn(),
  auth: jest.fn(() => ({
    verifyIdToken: jest.fn()
  })),
  firestore: jest.fn(() => ({
    collection: jest.fn(() => ({
      doc: jest.fn(() => ({
        set: jest.fn(),
        get: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
      })),
      where: jest.fn(() => ({
        get: jest.fn()
      })),
      add: jest.fn()
    }))
  })),
  storage: jest.fn(() => ({
    bucket: jest.fn(() => ({
      file: jest.fn(() => ({
        save: jest.fn(),
        getSignedUrl: jest.fn()
      }))
    }))
  }))
}));

// Mock Firebase Functions
jest.mock('firebase-functions', () => ({
  https: {
    onRequest: (app: Express) => app
  },
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  }
}));

describe('Giravi Backend API Integration Tests', () => {
  let app: Express;
  let mockAuth: jest.MockedFunction<any>;
  let mockFirestore: jest.MockedFunction<any>;

  beforeAll(async () => {
    // Import the app after mocking
    const { api } = await import('../index');
    app = api as unknown as Express;

    // Setup mocks
    mockAuth = (admin.auth as jest.MockedFunction<any>)();
    mockFirestore = (admin.firestore as jest.MockedFunction<any>)();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Unprotected Endpoints', () => {
    test('GET /health should return service health', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          status: 'healthy',
          service: 'giravi-backend-api',
          version: '1.0.0',
          features: {
            multiTenant: true,
            fileUpload: true,
            interestCalculation: true,
            documentManagement: true
          }
        }
      });
    });

    test('GET /test should return API information', async () => {
      const response = await request(app)
        .get('/test')
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          message: 'Giravi Backend API is working!',
          authentication: {
            required: 'All /v1/* endpoints require Firebase Authentication'
          },
          features: {
            multiTenancy: 'Enabled - Complete tenant isolation',
            fileUpload: 'Enabled - Customer documents and loan item images',
            interestCalculation: 'Enabled - Multiple calculation types supported'
          }
        }
      });
    });

    test('GET /unknown-route should return 404', async () => {
      const response = await request(app)
        .get('/unknown-route')
        .expect(404);

      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'ROUTE_NOT_FOUND',
          message: 'Route GET /unknown-route not found'
        }
      });
    });
  });

  describe('Authentication Middleware', () => {
    test('Protected routes should require authentication', async () => {
      const response = await request(app)
        .get('/v1/customers')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'MISSING_AUTH_HEADER',
          message: 'Authorization header is required'
        }
      });
    });

    test('Invalid authorization header format should be rejected', async () => {
      const response = await request(app)
        .get('/v1/customers')
        .set('Authorization', 'InvalidFormat token123')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_AUTH_FORMAT',
          message: 'Authorization header must be in format: Bearer <token>'
        }
      });
    });

    test('Invalid Firebase token should be rejected', async () => {
      mockAuth.verifyIdToken.mockRejectedValueOnce(new Error('invalid token'));

      const response = await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid authentication token'
        }
      });
    });

    test('Expired Firebase token should be rejected', async () => {
      mockAuth.verifyIdToken.mockRejectedValueOnce(new Error('token expired'));

      const response = await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer expired-token')
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Authentication token has expired'
        }
      });
    });
  });

  describe('Authenticated Endpoints', () => {
    const mockUser = {
      uid: 'test-user-123',
      email: 'test@example.com',
      customClaims: {}
    };

    beforeEach(() => {
      mockAuth.verifyIdToken.mockResolvedValue(mockUser);
    });

    test('GET /v1/customers should work with valid token', async () => {
      const mockCustomers = {
        docs: []
      };
      
      mockFirestore.collection.mockReturnValue({
        where: jest.fn().mockReturnValue({
          get: jest.fn().mockResolvedValue(mockCustomers)
        })
      });

      const response = await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(mockAuth.verifyIdToken).toHaveBeenCalledWith('valid-token');
    });

    test('POST /v1/customers should create customer with tenant isolation', async () => {
      const mockDocRef = {
        set: jest.fn().mockResolvedValue({}),
        id: 'customer-123'
      };

      mockFirestore.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue(mockDocRef)
      });

      const customerData = {
        name: 'John Doe',
        phone: '1234567890',
        address: '123 Main St',
        email: 'john@example.com'
      };

      const response = await request(app)
        .post('/v1/customers')
        .set('Authorization', 'Bearer valid-token')
        .send(customerData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.customer).toMatchObject({
        name: 'John Doe',
        tenantId: 'test-user-123' // Should use user UID as tenant ID
      });
    });

    test('POST /v1/loans should create loan with tenant isolation', async () => {
      const mockLoanDocRef = {
        set: jest.fn().mockResolvedValue({}),
        id: 'loan-123'
      };

      const mockCustomerDocRef = {
        get: jest.fn().mockResolvedValue({
          exists: true,
          data: () => ({
            id: 'customer-123',
            name: 'John Doe',
            tenantId: 'test-user-123'
          })
        })
      };

      mockFirestore.collection.mockImplementation((collectionName: string) => {
        if (collectionName === 'loans') {
          return {
            doc: jest.fn().mockReturnValue(mockLoanDocRef)
          };
        }
        if (collectionName === 'customers') {
          return {
            doc: jest.fn().mockReturnValue(mockCustomerDocRef)
          };
        }
        return {};
      });

      const loanData = {
        customerId: 'customer-123',
        loanAmount: 10000,
        interestRate: 12,
        tenure: 12,
        interestCalculationType: 'reducing',
        items: [
          {
            name: 'Gold Ring',
            description: 'Gold ring 22k',
            loanAmount: 10000
          }
        ]
      };

      const response = await request(app)
        .post('/v1/loans')
        .set('Authorization', 'Bearer valid-token')
        .send(loanData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.loan).toMatchObject({
        customerId: 'customer-123',
        tenantId: 'test-user-123' // Should use user UID as tenant ID
      });
    });
  });

  describe('Error Handling', () => {
    test('Should handle validation errors properly', async () => {
      const mockUser = {
        uid: 'test-user-123',
        email: 'test@example.com',
        customClaims: {}
      };

      mockAuth.verifyIdToken.mockResolvedValue(mockUser);

      const invalidCustomerData = {
        name: '', // Invalid: empty name
        phone: '123', // Invalid: too short
        email: 'invalid-email' // Invalid: not a valid email
      };

      const response = await request(app)
        .post('/v1/customers')
        .set('Authorization', 'Bearer valid-token')
        .send(invalidCustomerData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('Should handle internal server errors', async () => {
      const mockUser = {
        uid: 'test-user-123',
        email: 'test@example.com',
        customClaims: {}
      };

      mockAuth.verifyIdToken.mockResolvedValue(mockUser);
      mockFirestore.collection.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      const response = await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer valid-token')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
    });
  });

  describe('Multi-tenant Isolation', () => {
    test('Users should only access their own tenant data', async () => {
      const mockUser1 = {
        uid: 'tenant-1',
        email: 'user1@example.com',
        customClaims: {}
      };

      const mockUser2 = {
        uid: 'tenant-2',
        email: 'user2@example.com',
        customClaims: {}
      };

      // Mock Firestore to return different data based on tenant
      const mockCustomersQuery = {
        get: jest.fn().mockImplementation(() => {
          // This should be called with tenant filtering
          return Promise.resolve({ docs: [] });
        })
      };

      mockFirestore.collection.mockReturnValue({
        where: jest.fn().mockImplementation((field, operator, value) => {
          expect(field).toBe('tenantId');
          expect(operator).toBe('==');
          expect(value).toMatch(/^tenant-[12]$/);
          return mockCustomersQuery;
        })
      });

      // Test tenant 1
      mockAuth.verifyIdToken.mockResolvedValueOnce(mockUser1);
      await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer token-tenant-1')
        .expect(200);

      // Test tenant 2
      mockAuth.verifyIdToken.mockResolvedValueOnce(mockUser2);
      await request(app)
        .get('/v1/customers')
        .set('Authorization', 'Bearer token-tenant-2')
        .expect(200);

      // Verify that Firestore queries were made with correct tenant IDs
      expect(mockFirestore.collection().where).toHaveBeenCalledWith('tenantId', '==', 'tenant-1');
      expect(mockFirestore.collection().where).toHaveBeenCalledWith('tenantId', '==', 'tenant-2');
    });
  });

  describe('File Upload Integration', () => {
    test('Should handle customer document uploads', async () => {
      const mockUser = {
        uid: 'test-user-123',
        email: 'test@example.com',
        customClaims: {}
      };

      mockAuth.verifyIdToken.mockResolvedValue(mockUser);

      const mockDocRef = {
        set: jest.fn().mockResolvedValue({}),
        id: 'customer-123'
      };

      mockFirestore.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue(mockDocRef)
      });

      // Mock file upload
      const response = await request(app)
        .post('/v1/customers')
        .set('Authorization', 'Bearer valid-token')
        .field('name', 'John Doe')
        .field('phone', '1234567890')
        .field('address', '123 Main St')
        .field('email', 'john@example.com')
        .attach('aadharCard', Buffer.from('fake-image-data'), 'aadhar.jpg')
        .expect(201);

      expect(response.body.success).toBe(true);
    });
  });
});