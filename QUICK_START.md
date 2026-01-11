# 🚀 Quick Start Guide

Get the Giravi Backend API running in minutes!

## 📋 Prerequisites

- Node.js 18+ and npm 8+
- Firebase CLI: `npm install -g firebase-tools`

## ⚡ Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Set up Firebase (if not already done)
```bash
firebase login
firebase use --add  # Select your Firebase project
```

### 3. Start Development Environment
```bash
# Start emulators and functions in one command
npm run emulators:dev
```

**OR** start them separately:

```bash
# Terminal 1: Start Firebase emulators
npm run emulators:start

# Terminal 2: Seed test data (after emulators are running)
npm run emulators:seed

# Terminal 3: Start functions development
cd apps/functions
npm run dev
```

## 🧪 Test the API

### 1. Health Check (No Auth Required)
```bash
curl http://localhost:5001/giravi-dev/us-central1/api/health
```

### 2. Get Test Token
1. Go to http://localhost:4000 (Emulator UI)
2. Navigate to Authentication
3. Sign in with: `business1@giravi.com` / `password123`
4. Copy the ID token

### 3. Test Authenticated Endpoint
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:5001/giravi-dev/us-central1/api/v1/customers
```

## 🔗 Important URLs

- **API Base**: http://localhost:5001/giravi-dev/us-central1/api
- **Emulator UI**: http://localhost:4000
- **Health Check**: http://localhost:5001/giravi-dev/us-central1/api/health

## 📚 Documentation

- **Authentication**: `apps/functions/AUTHENTICATION.md`
- **API Examples**: `apps/functions/EXAMPLE_REQUESTS.md`
- **Full README**: `README.md`

## 🧑‍💻 Test Accounts

| Email | Password | Tenant | Role |
|-------|----------|---------|------|
| business1@giravi.com | password123 | tenant-1 | business_owner |
| business2@giravi.com | password123 | tenant-2 | business_owner |
| admin@giravi.com | password123 | admin | admin |

## ✅ What's Working

- ✅ Multi-tenant authentication
- ✅ Customer management
- ✅ Loan management
- ✅ Transaction tracking
- ✅ File uploads
- ✅ Data isolation by tenant

## 🛠️ Troubleshooting

### Port Already in Use
```bash
# Kill processes on Firebase ports
npx kill-port 4000 5001 8080 9099 9199
```

### Dependencies Issues
```bash
# Clean install
rm -rf node_modules apps/*/node_modules
npm install
```

### Emulator Issues
```bash
# Reset emulator data
firebase emulators:start --project giravi-dev --import=./emulator-data --export-on-exit
```

## 🎯 Next Steps

1. **Test the API** with the provided examples
2. **Implement Task 9**: Update data models for multi-tenancy
3. **Build the frontend** in `apps/web/`
4. **Deploy to production** when ready

Happy coding! 🎉