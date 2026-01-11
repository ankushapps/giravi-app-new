# 🐛 Debug Firebase Functions with Debugger

## Method 1: VS Code Debugger (Recommended)

### Step 1: Start Emulators with Debug Mode
```bash
# From project root
npm run emulators:debug
```

### Step 2: Set Breakpoints
1. Open `apps/functions/src/controllers/CustomerController.ts`
2. Click in the gutter next to line numbers to set breakpoints
3. Set breakpoints at:
   - Line with `console.log('=== CREATE CUSTOMER DEBUG ===');`
   - Line with `const validationResult = validateCustomerInput(customerData);`
   - Line with `const customer = await this.getCustomerService().createCustomer(...)`

### Step 3: Attach VS Code Debugger
1. Press `F5` or go to Run → Start Debugging
2. Select "Debug Firebase Functions" configuration
3. VS Code should connect to the Node.js process

### Step 4: Trigger the API Call
1. Use your web app to create a customer
2. Or use curl/Postman to call the API
3. Execution will pause at your breakpoints

### Step 5: Debug Variables
- Hover over variables to see values
- Use Debug Console to evaluate expressions
- Step through code line by line

## Method 2: Console Logging (Quick Debug)

### Add More Detailed Logs
```typescript
// In CustomerController.ts createCustomer method
console.log('=== DETAILED DEBUG ===');
console.log('1. Raw request body:', JSON.stringify(req.body, null, 2));
console.log('2. Request headers:', JSON.stringify(req.headers, null, 2));
console.log('3. User object:', JSON.stringify(req.user, null, 2));
console.log('4. Files object:', req.files);
console.log('5. Tenant ID:', tenantId);
console.log('6. Customer data for validation:', JSON.stringify(customerData, null, 2));

// After validation
console.log('7. Validation result:', JSON.stringify(validationResult, null, 2));

// Before service call
console.log('8. About to call customerService.createCustomer');
console.log('9. Service exists:', !!this.getCustomerService());
```

## Method 3: Chrome DevTools (Alternative)

### Step 1: Start with Debug Flag
```bash
firebase emulators:start --project giravi-dev --inspect-functions
```

### Step 2: Open Chrome DevTools
1. Open Chrome browser
2. Go to `chrome://inspect`
3. Click "Open dedicated DevTools for Node"
4. Set breakpoints in Sources tab

## Method 4: Node.js Inspector

### Step 1: Start with Inspector
```bash
# From apps/functions directory
npm run build:watch &
firebase emulators:start --inspect-functions --project giravi-dev
```

### Step 2: Connect Inspector
```bash
# In another terminal
node --inspect-brk=9229
```

## Common Debug Points

### 1. Authentication Issues
```typescript
// Check if user is authenticated
console.log('Auth check:', {
  hasUser: !!req.user,
  userUid: req.user?.uid,
  userEmail: req.user?.email,
  tenantId: req.user?.tenantId
});
```

### 2. Validation Issues
```typescript
// Check validation input and output
console.log('Validation input:', customerData);
console.log('Validation schema:', customerCreateSchema.describe());
console.log('Validation result:', validationResult);
```

### 3. Service Issues
```typescript
// Check service initialization
console.log('Service debug:', {
  serviceExists: !!this.customerService,
  serviceType: typeof this.getCustomerService(),
  serviceMethods: Object.getOwnPropertyNames(this.getCustomerService())
});
```

### 4. Database Issues
```typescript
// In CustomerService.ts
console.log('Database operation:', {
  tenantId,
  customerData,
  collectionPath: 'customers',
  timestamp: new Date().toISOString()
});
```

## Quick Debug Commands

### Test API Directly
```bash
# Test debug endpoint
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers/debug \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'

# Test actual customer creation
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Debug",
    "lastName": "User",
    "address": "123 Debug Street, Debug City, Debug State",
    "mobile": "9876543210"
  }'
```

### Get Auth Token
```javascript
// In browser console (when logged in)
firebase.auth().currentUser.getIdToken().then(token => console.log(token))
```

## Watch Function Logs
```bash
# In separate terminal
firebase functions:log --project giravi-dev
```

## Troubleshooting

### Debugger Not Connecting
1. Ensure emulators started with `--inspect-functions`
2. Check port 9229 is not in use
3. Restart VS Code
4. Try different Node.js version

### Breakpoints Not Hit
1. Ensure functions are rebuilt (`npm run build`)
2. Check breakpoints are in compiled code path
3. Verify API call reaches the function

### Performance Issues
1. Use `console.time()` and `console.timeEnd()`
2. Monitor memory usage
3. Check database query performance

## Example Debug Session

1. **Start debugging**: `npm run emulators:debug`
2. **Set breakpoint**: In `createCustomer` method
3. **Attach debugger**: Press F5 in VS Code
4. **Make API call**: Submit customer form
5. **Debug step by step**: Use F10 (step over), F11 (step into)
6. **Inspect variables**: Hover or use Debug Console
7. **Fix issue**: Based on what you find
8. **Test again**: Hot reload should pick up changes