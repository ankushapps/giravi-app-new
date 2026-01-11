# 🔧 Fix File Upload Issue

## Problem Identified
The FileUploadService is failing because:
1. **Bucket name not configured** for emulator environment
2. **Storage emulator connection** might not be established
3. **Environment variables** not set correctly

## Quick Fixes

### Fix 1: Update FileUploadService Constructor
```typescript
// In apps/functions/src/services/FileUploadService.ts
constructor(bucketName?: string) {
  this.storage = new Storage();
  
  // Get bucket name from multiple sources
  this.bucketName = bucketName || 
    process.env.FIREBASE_STORAGE_BUCKET || 
    process.env.GCLOUD_PROJECT + '.appspot.com' ||
    'giravi-dev.appspot.com'; // fallback for emulator
    
  console.log('FileUploadService initialized with bucket:', this.bucketName);
}
```

### Fix 2: Add Storage Emulator Connection
```typescript
// In apps/functions/src/services/FileUploadService.ts
constructor(bucketName?: string) {
  // Initialize storage with emulator support
  if (process.env.FUNCTIONS_EMULATOR) {
    this.storage = new Storage({
      apiEndpoint: 'http://localhost:9199',
      projectId: process.env.GCLOUD_PROJECT || 'giravi-dev'
    });
  } else {
    this.storage = new Storage();
  }
  
  this.bucketName = bucketName || 
    process.env.FIREBASE_STORAGE_BUCKET || 
    (process.env.GCLOUD_PROJECT || 'giravi-dev') + '.appspot.com';
    
  console.log('Storage initialized:', {
    emulator: !!process.env.FUNCTIONS_EMULATOR,
    bucket: this.bucketName,
    projectId: process.env.GCLOUD_PROJECT
  });
}
```

### Fix 3: Add Better Error Handling
```typescript
// In uploadCustomerDocuments method
async uploadCustomerDocuments(
  customerId: string,
  tenantId: string,
  files: { aadharCard?: Express.Multer.File; panCard?: Express.Multer.File }
): Promise<{ aadharCardUrl?: string; panCardUrl?: string }> {
  console.log('=== FILE UPLOAD DEBUG ===');
  console.log('Bucket name:', this.bucketName);
  console.log('Files to upload:', {
    hasAadhar: !!files.aadharCard,
    hasPan: !!files.panCard,
    aadharSize: files.aadharCard?.size,
    panSize: files.panCard?.size
  });

  const results: { aadharCardUrl?: string; panCardUrl?: string } = {};
  const folder = `tenants/${tenantId}/customers/${customerId}`;

  try {
    // Test bucket access first
    const bucket = this.storage.bucket(this.bucketName);
    console.log('Bucket reference created:', bucket.name);

    if (files.aadharCard) {
      console.log('Uploading Aadhar card...');
      const aadharResult = await this.uploadFile(
        files.aadharCard,
        folder,
        `aadhar-card${path.extname(files.aadharCard.originalname)}`
      );
      results.aadharCardUrl = aadharResult.url;
      console.log('Aadhar uploaded successfully:', aadharResult.url);
    }

    if (files.panCard) {
      console.log('Uploading PAN card...');
      const panResult = await this.uploadFile(
        files.panCard,
        folder,
        `pan-card${path.extname(files.panCard.originalname)}`
      );
      results.panCardUrl = panResult.url;
      console.log('PAN uploaded successfully:', panResult.url);
    }

    return results;
  } catch (error) {
    console.error('File upload error:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      bucket: this.bucketName,
      folder
    });
    throw new Error(`Failed to upload customer documents: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
```

## Temporary Workaround: Skip File Upload in Emulator

### Option 1: Conditional File Upload
```typescript
// In CustomerService.ts createCustomer method
// Handle document uploads if provided
if (documents && (documents.aadharCard || documents.panCard)) {
  try {
    // Skip file upload in emulator environment
    if (process.env.FUNCTIONS_EMULATOR) {
      console.log('Skipping file upload in emulator environment');
      // Set dummy URLs for testing
      if (documents.aadharCard) {
        customer.aadharCardUrl = 'http://localhost:9199/dummy-aadhar.jpg';
      }
      if (documents.panCard) {
        customer.panCardUrl = 'http://localhost:9199/dummy-pan.jpg';
      }
    } else {
      // Real file upload for production
      const documentUrls = await this.fileUploadService.uploadCustomerDocuments(
        customerId,
        tenantId,
        documents
      );

      if (documentUrls.aadharCardUrl) {
        customer.aadharCardUrl = documentUrls.aadharCardUrl;
      }

      if (documentUrls.panCardUrl) {
        customer.panCardUrl = documentUrls.panCardUrl;
      }
    }
  } catch (uploadError) {
    console.error('Document upload failed:', uploadError);
    // Continue without files for now
  }
}
```

## Test Without Files First
1. **Create customer without files** - ✅ Working
2. **Add file upload debug logs** 
3. **Test with files** to see exact error
4. **Fix storage configuration**