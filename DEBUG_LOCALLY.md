# 🐛 Local Debugging Guide

## Start Firebase Emulators

### Option 1: Start All Emulators
```bash
# From project root
npm run emulators:start
```

### Option 2: Start with Development Mode
```bash
# From project root - includes auto-reload for functions
npm run emulators:dev
```

### Option 3: Manual Start
```bash
# From project root
firebase emulators:start --project giravi-dev
```

## Emulator URLs
Once started:
- **Emulator UI**: http://localhost:4000
- **Functions**: http://localhost:5001
- **Firestore**: http://localhost:8080
- **Auth**: http://localhost:9099
- **Storage**: http://localhost:9199

## Update Web App for Local Testing

### 1. Update .env.local
```env
# Use local emulators
VITE_USE_FIREBASE_EMULATOR=true
VITE_API_BASE_URL=http://localhost:5001/giravi-dev/us-central1/api
```

### 2. Restart Web App
```bash
cd apps/web
npm run dev
```

## Debug Customer Creation

### 1. Check Function Logs
```bash
# In another terminal
firebase functions:log --project giravi-dev
```

### 2. Test API Directly
```bash
# Test health endpoint
curl http://localhost:5001/giravi-dev/us-central1/api/health

# Test with auth (get token from browser dev tools)
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Test","lastName":"User","address":"123 Test St","mobile":"1234567890"}'
```

## Common Issues

### 1. Missing Dependencies
```bash
cd apps/functions
npm install
```

### 2. Build Issues
```bash
cd apps/functions
npm run build
```

### 3. Port Conflicts
Kill processes using ports 4000, 5001, 8080, 9099, 9199

### 4. Authentication Issues
- Clear browser cache
- Check if emulator auth is working
- Verify token in Network tab