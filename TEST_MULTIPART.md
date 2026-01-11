# 🧪 Test Multipart Form Data

## Quick Test Steps

### 1. Test with curl (Simple)
```bash
# Test without files
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers/test-upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "firstName=Test" \
  -F "lastName=User"

# Test with files
curl -X POST http://localhost:5001/giravi-dev/us-central1/api/v1/customers/test-upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "firstName=Test" \
  -F "lastName=User" \
  -F "aadharCard=@/path/to/test-image.jpg" \
  -F "panCard=@/path/to/test-image.jpg"
```

### 2. Test from Browser Console
```javascript
// In browser console (when logged in)
const testFormData = () => {
  const formData = new FormData();
  formData.append('firstName', 'Test');
  formData.append('lastName', 'User');
  formData.append('address', '123 Test Street');
  formData.append('mobile', '9876543210');
  
  // Create a dummy file for testing
  const dummyFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
  formData.append('aadharCard', dummyFile);
  
  return fetch('http://localhost:5001/giravi-dev/us-central1/api/v1/customers/test-upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${firebase.auth().currentUser.accessToken}`
    },
    body: formData
  }).then(r => r.json()).then(console.log);
};

testFormData();
```

### 3. Check Function Logs
```bash
firebase functions:log --project giravi-dev
```

## What to Look For

### In Function Logs:
- `=== TEST UPLOAD DEBUG ===`
- Content-Type should show `multipart/form-data; boundary=...`
- Body should contain form fields
- Files should contain file objects

### Expected Output:
```json
{
  "success": true,
  "data": {
    "message": "Upload test complete",
    "body": {
      "firstName": "Test",
      "lastName": "User",
      "address": "123 Test Street",
      "mobile": "9876543210"
    },
    "files": {
      "aadharCard": [
        {
          "fieldname": "aadharCard",
          "originalname": "test.txt",
          "encoding": "7bit",
          "mimetype": "text/plain",
          "buffer": "...",
          "size": 12
        }
      ]
    },
    "hasFiles": true,
    "fileKeys": ["aadharCard"]
  }
}
```

## Common Issues

### Files undefined:
- Multer middleware not working
- Wrong field names
- Content-Type issues

### Body empty:
- Form data not being parsed
- Middleware order issues

### Both empty:
- Request not reaching controller
- Authentication issues