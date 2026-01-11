# 🐛 Debug Customer Creation Issue

## Potential Issues Found

### 1. Mobile Number Validation
The backend expects Indian mobile numbers (10 digits starting with 6-9):
```javascript
mobile: Joi.string().pattern(/^[6-9]\d{9}$/).required()
```

But your form might be sending numbers like:
- `+1234567890` (with country code)
- `1234567890` (US format)
- `123-456-7890` (with dashes)

### 2. Address Length Validation
Backend requires address to be at least 10 characters:
```javascript
address: Joi.string().trim().min(10).max(500).required()
```

## Quick Fixes

### Option 1: Update Backend Validation (Recommended)
Make mobile validation more flexible:

```typescript
// In apps/functions/src/utils/validation.ts
mobile: Joi.string().pattern(/^[+]?[0-9\s\-\(\)]{10,15}$/).required()
  .messages({
    'string.pattern.base': 'Mobile number must be a valid phone number (10-15 digits)',
    'string.empty': 'Mobile number is required'
  }),
```

### Option 2: Update Frontend Form
Ensure form sends correct format:

```typescript
// Clean mobile number before sending
const cleanMobile = data.mobile.replace(/[^\d]/g, '').slice(-10)
```

## Debug Steps

### 1. Start Local Emulators
```bash
npm run emulators:start
```

### 2. Update .env.local
```env
VITE_USE_FIREBASE_EMULATOR=true
```

### 3. Check Function Logs
```bash
firebase functions:log --project giravi-dev
```

### 4. Test with Simple Data
Try creating customer with:
- firstName: "Test"
- lastName: "User"  
- address: "123 Test Street, Test City"
- mobile: "9876543210" (Indian format)

### 5. Check Network Tab
In browser dev tools, check:
- Request payload
- Response body
- Status code
- Headers

## Common Error Patterns

### Validation Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mobile number must be a valid 10-digit Indian mobile number"
  }
}
```

### Authentication Error
```json
{
  "success": false,
  "error": {
    "code": "AUTHENTICATION_ERROR", 
    "message": "User not authenticated"
  }
}
```

### File Upload Error
```json
{
  "success": false,
  "error": {
    "code": "FILE_VALIDATION_ERROR",
    "message": "Document validation failed"
  }
}
```