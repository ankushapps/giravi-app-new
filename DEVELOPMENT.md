# Development Guide

This guide covers the development workflow for the Giravi monorepo.

## 🏗️ Monorepo Structure

```
giravi-app/
├── apps/
│   ├── functions/          # Backend API (Firebase Cloud Functions)
│   └── web/               # Frontend Web App (React/Next.js)
├── shared/                # Shared configurations and utilities
├── infra/                 # Infrastructure configurations
├── emulator-seed/         # Development seed data
├── scripts/               # Development and build scripts
└── Configuration files
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm 8+
- Firebase CLI: `npm install -g firebase-tools`

### Quick Setup
```bash
# Clone and setup
git clone <repository-url>
cd giravi-app
npm run setup:dev

# Start development
npm run emulators:dev
```

### Manual Setup
```bash
# Install dependencies
npm install

# Build all workspaces
npm run build

# Start Firebase emulators
npm run emulators:start

# Seed test data (in another terminal)
npm run emulators:seed

# Start functions development (in another terminal)
npm run dev:functions
```

## 📋 Available Scripts

### Root Level Scripts
```bash
# Development
npm run dev                 # Start all development servers
npm run dev:functions       # Start functions development only
npm run dev:web            # Start web development only

# Building
npm run build              # Build all workspaces
npm run build:functions    # Build functions only
npm run build:web          # Build web only

# Testing
npm run test               # Run all tests
npm run test:functions     # Run functions tests
npm run test:integration   # Run integration tests

# Code Quality
npm run lint               # Lint all code
npm run lint:fix           # Lint and fix all code
npm run format             # Format all code
npm run format:check       # Check code formatting
npm run type-check         # Type check all TypeScript

# Validation
npm run validate           # Run all checks (type, lint, format)
npm run validate:fix       # Run all checks and fix issues

# Firebase
npm run emulators:start    # Start Firebase emulators
npm run emulators:seed     # Seed emulator with test data
npm run emulators:dev      # Start emulators + functions dev
npm run emulators:test     # Start emulators + run integration tests

# Deployment
npm run deploy             # Deploy to production
npm run deploy:functions   # Deploy functions only
npm run deploy:hosting     # Deploy web app only
npm run deploy:dev         # Deploy to development environment

# Utilities
npm run clean              # Clean all build outputs
npm run setup              # Full setup (install + build)
npm run setup:dev          # Development setup (install + seed)
```

### Workspace-Specific Scripts
```bash
# Functions workspace
cd apps/functions
npm run dev                # Start development server
npm run build              # Build functions
npm run test               # Run unit tests
npm run test:integration   # Run integration tests
npm run lint               # Lint functions code

# Web workspace (when implemented)
cd apps/web
npm run dev                # Start development server
npm run build              # Build web app
npm run test               # Run tests
npm run lint               # Lint web code
```

## 🔧 Development Workflow

### 1. Feature Development
```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Start development environment
npm run emulators:dev

# Make changes in apps/functions or apps/web
# Code is automatically reloaded on changes

# Run tests
npm run test

# Validate code quality
npm run validate:fix
```

### 2. Testing
```bash
# Unit tests
npm run test:functions

# Integration tests (requires emulators)
npm run emulators:test

# Manual API testing
curl -H "Authorization: Bearer <token>" \
     http://localhost:5001/giravi-dev/us-central1/api/health
```

### 3. Code Quality
```bash
# Before committing (runs automatically via git hooks)
npm run validate:fix

# Manual checks
npm run lint:fix           # Fix linting issues
npm run format             # Format code
npm run type-check         # Check TypeScript types
```

## 🧪 Testing

### Test Accounts (Emulator)
- `business1@giravi.com` / `password123` (Tenant 1)
- `business2@giravi.com` / `password123` (Tenant 2)
- `admin@giravi.com` / `password123` (Admin)

### API Testing
```bash
# Health check
curl http://localhost:5001/giravi-dev/us-central1/api/health

# Get auth token from emulator UI: http://localhost:4000
# Then test authenticated endpoints
curl -H "Authorization: Bearer <token>" \
     http://localhost:5001/giravi-dev/us-central1/api/v1/customers
```

### Integration Tests
```bash
# Start emulators and run integration tests
npm run emulators:test

# Or manually
npm run emulators:start &
npm run test:integration
```

## 📁 Workspace Management

### Adding a New Workspace
1. Create directory: `apps/new-workspace/`
2. Add `package.json` with workspace configuration
3. Add `tsconfig.json` extending shared base config
4. Update root `package.json` workspaces array if needed
5. Add workspace-specific scripts to root `package.json`

### Shared Configuration
- **TypeScript**: `shared/tsconfig.base.json`
- **Prettier**: `shared/.prettierrc`
- **ESLint**: `.eslintrc.js` (root level)

### Dependencies
- **Shared dev dependencies**: Root `package.json`
- **Workspace-specific dependencies**: Workspace `package.json`
- **Shared runtime dependencies**: Consider creating `shared/` package

## 🔄 Git Workflow

### Pre-commit Hooks
Automatically runs on `git commit`:
- ESLint with auto-fix
- Prettier formatting
- TypeScript type checking

### Commit Message Format
```
type(scope): description

feat(functions): add interest calculation service
fix(web): resolve authentication token refresh
docs(readme): update development setup instructions
```

## 🚀 Deployment

### Development Environment
```bash
npm run deploy:dev
```

### Production Environment
```bash
# Build and deploy everything
npm run deploy

# Deploy specific components
npm run deploy:functions
npm run deploy:hosting
```

### Environment Configuration
- **Development**: `giravi-dev` Firebase project
- **Production**: `giravi-prod` Firebase project
- **Configuration**: `.firebaserc` and `firebase.json`

## 🐛 Troubleshooting

### Common Issues

**Port conflicts:**
```bash
# Kill processes on Firebase ports
npx kill-port 4000 5001 8080 9099 9199
```

**Dependencies out of sync:**
```bash
# Clean and reinstall
npm run clean
rm -rf node_modules apps/*/node_modules
npm install
```

**TypeScript errors:**
```bash
# Check types across all workspaces
npm run type-check

# Rebuild TypeScript declarations
npm run build
```

**Emulator issues:**
```bash
# Reset emulator data
firebase emulators:start --project giravi-dev --import=./emulator-data --export-on-exit
```

### Validation Script
```bash
# Validate workspace configuration
node scripts/validate-workspace.js
```

## 📚 Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [ESLint Configuration](https://eslint.org/docs/user-guide/configuring/)
- [Prettier Configuration](https://prettier.io/docs/en/configuration.html)
- [npm Workspaces](https://docs.npmjs.com/cli/v7/using-npm/workspaces)

## 🆘 Getting Help

1. Check this development guide
2. Review the main README.md
3. Check the QUICK_START.md for setup issues
4. Review Firebase emulator logs at http://localhost:4000
5. Check the API documentation in `apps/functions/AUTHENTICATION.md`