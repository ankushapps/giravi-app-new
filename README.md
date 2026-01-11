# Giravi Loan Management System

A comprehensive loan management application built with Firebase, Node.js, and React. This monorepo contains both the backend API and frontend web application for managing customers, loans, and transactions in a multi-tenant environment.

## 🏗️ Architecture

```
giravi-app/
├── apps/
│   ├── functions/          # Firebase Cloud Functions (Backend API)
│   └── web/               # React/Next.js Web Application (Frontend)
├── infra/                 # Firebase configuration files
├── emulator-seed/         # Local development seed data
└── shared configuration files
```

## 🚀 Features

### Backend API (Cloud Functions)
- **Multi-tenant Architecture**: Secure tenant-based data isolation
- **Customer Management**: Create and manage customer profiles with document uploads
- **Loan Management**: Create loans with multiple items and image uploads
- **Transaction Tracking**: Record and track all loan-related transactions
- **File Upload**: Secure file storage with Cloud Storage integration
- **Authentication**: Firebase Auth integration with JWT token verification
- **Validation**: Comprehensive input validation with Joi schemas
- **Error Handling**: Structured error responses and logging

### Frontend Web App (Planned)
- **Dashboard**: Overview of loans, customers, and transactions
- **Customer Management**: User-friendly customer creation and management
- **Loan Processing**: Streamlined loan creation workflow
- **Transaction History**: Detailed transaction tracking and reporting
- **Mobile Responsive**: Optimized for mobile and desktop use
- **Real-time Updates**: Live data synchronization

## 🛠️ Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Platform**: Firebase Cloud Functions
- **Database**: Cloud Firestore
- **Storage**: Cloud Storage
- **Authentication**: Firebase Auth
- **Language**: TypeScript
- **Validation**: Joi
- **File Upload**: Multer

### Frontend (Planned)
- **Framework**: PWA with React and Typescript
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui
- **State Management**: Zustand/React Query
- **Forms**: React Hook Form + Zod

### Infrastructure
- **Hosting**: Firebase Hosting
- **CI/CD**: GitHub Actions (planned)
- **Monitoring**: Firebase Analytics & Crashlytics
- **Security**: Firebase Security Rules

## 🏃‍♂️ Quick Start

**👉 See [QUICK_START.md](QUICK_START.md) for the fastest way to get running!**

### Prerequisites
- Node.js 18+ and npm 8+
- Firebase CLI: `npm install -g firebase-tools`

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up Firebase project**
   ```bash
   firebase login
   firebase use --add  # Select your Firebase project
   ```

3. **Start development environment**
   ```bash
   npm run emulators:dev
   ```

4. **Access the application**
   - API: http://localhost:5001/giravi-dev/us-central1/api
   - Emulator UI: http://localhost:4000
   - Health Check: http://localhost:5001/giravi-dev/us-central1/api/health

### Testing

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run tests with coverage
npm run test:coverage
```

## 📚 API Documentation

### Authentication
All API endpoints require authentication via Firebase ID tokens:
```
Authorization: Bearer <firebase-id-token>
```

### Endpoints

#### Health & Info
- `GET /health` - Health check
- `GET /test` - API information

#### Customers
- `POST /v1/customers` - Create customer
- `GET /v1/customers` - List customers (paginated)
- `GET /v1/customers/:id` - Get customer by ID

#### Loans
- `POST /v1/loans` - Create loan with items
- `GET /v1/loans/:id` - Get loan by ID

#### Transactions
- `POST /v1/loans/:loanId/transactions` - Add transaction to loan

### Example Requests

**Create Customer:**
```bash
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "address": "123 Main St, City, State 12345",
    "mobile": "9876543210",
    "email": "john.doe@example.com"
  }'
```

**Create Loan:**
```bash
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/loans \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "customer-id",
    "loanDate": "2024-01-15T00:00:00.000Z",
    "tenureType": "months",
    "tenure": 12,
    "interestCalculationType": "monthly",
    "interestRate": 2.5,
    "interestType": "simple",
    "loanAmount": 50000,
    "items": [{
      "itemName": "Gold Chain",
      "itemType": "Jewelry",
      "itemWorth": 55000,
      "netWeight": 25.5,
      "grossWeight": 26.0
    }]
  }'
```

## 🔧 Configuration

### Firebase Projects
- **Development**: `giravi-dev`
- **Staging**: `giravi-staging` (planned)
- **Production**: `giravi-prod` (planned)

### Environment Variables
See `.env.local` for required environment variables.

### Security Rules
- **Firestore**: `infra/firestore.rules`
- **Storage**: `infra/storage.rules`
- **Indexes**: `infra/firestore.indexes.json`

## 🧪 Testing

### Test Users (Emulator)
- `business1@giravi.com` (password: `password123`) - Tenant 1
- `business2@giravi.com` (password: `password123`) - Tenant 2
- `admin@giravi.com` (password: `password123`) - Admin

### Test Data
The emulator is seeded with sample customers, loans, and transactions for each tenant.

## 🚀 Deployment

### Functions Deployment
```bash
npm run deploy:functions
```

### Full Deployment
```bash
npm run deploy
```

## 📁 Project Structure

```
giravi-app/
├── apps/
│   ├── functions/                 # Backend API
│   │   ├── src/
│   │   │   ├── controllers/       # Route controllers
│   │   │   ├── services/          # Business logic
│   │   │   ├── middleware/        # Express middleware
│   │   │   ├── routes/            # API routes
│   │   │   ├── types/             # TypeScript types
│   │   │   ├── utils/             # Utilities
│   │   │   └── index.ts           # Main entry point
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                       # Frontend (planned)
├── infra/
│   ├── firestore.rules           # Firestore security rules
│   ├── storage.rules             # Storage security rules
│   └── firestore.indexes.json    # Database indexes
├── emulator-seed/
│   ├── firestore-seed.json       # Sample data
│   ├── auth-seed.json            # Test users
│   └── seed-script.js            # Seeding script
├── .firebaserc                   # Firebase project config
├── firebase.json                 # Firebase services config
├── package.json                  # Root package.json
└── README.md
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Write tests for new features
- Use conventional commit messages
- Ensure code passes linting and formatting
- Update documentation as needed

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation in `/docs` (planned)

## 🗺️ Roadmap

- [x] Backend API with multi-tenancy
- [x] Customer and loan management
- [x] File upload functionality
- [x] Transaction tracking
- [ ] Frontend web application
- [ ] Mobile app (React Native)
- [ ] Advanced analytics and reporting
- [ ] Payment gateway integration
- [ ] SMS/Email notifications
- [ ] Advanced search and filtering
- [ ] Data export functionality
- [ ] Audit logging
- [ ] Role-based access control"# giravi-app" 
"# giravi-prod" 
"# giravi-app-latest" 
