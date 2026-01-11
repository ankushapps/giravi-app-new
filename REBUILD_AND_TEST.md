# 🔄 Rebuild and Test Functions

## Quick Rebuild Steps

### 1. Rebuild Functions
```bash
cd apps/functions
npm run build
```

### 2. Restart Emulators
```bash
# Kill current emulators (Ctrl+C)
# Then restart from project root
npm run emulators:start
```

### 3. Test Customer Creation
- Go to your web app
- Fill out customer form
- Upload files
- Submit

### 4. Check Logs
```bash
firebase functions:log --project giravi-dev
```

## What to Look For

### In Function Logs:
1. `=== BEFORE MULTER ===`
   - Should show Content-Type: multipart/form-data
   - Body should be empty or minimal

2. `Multer fileFilter called:`
   - Should appear for each file being uploaded
   - Shows multer is processing files

3. `=== AFTER MULTER ===`
   - Body should contain form fields (firstName, lastName, etc.)
   - Files should contain file objects
   - **aadharCard/panCard should NOT be in body**

4. `=== CREATE CUSTOMER DEBUG ===`
   - Should show clean body without file fields
   - Should show files in req.files

## Expected Flow
```
Request → Before Multer → Multer Processing → After Multer → Controller
```

## If Still Failing

### Check if multer is installed:
```bash
cd apps/functions
npm list multer
```

### Check if functions are actually rebuilt:
- Look for timestamp in logs
- Check if new console.log messages appear

### Alternative: Test without files first
- Submit form without uploading any files
- Should work fine and create customer