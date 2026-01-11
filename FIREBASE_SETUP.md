# Firebase Project Setup Guide

## 🔥 Firebase Projects Configuration

Your project is configured to use these Firebase projects:
- **Development**: `giravi-dev`
- **Staging**: `giravi-staging` 
- **Production**: `giravi-prod`

## 📋 Setup Checklist

### 1. Create Firebase Projects

Go to [Firebase Console](https://console.firebase.google.com/) and create these projects:

#### Project: giravi-dev (Development)
- [ ] Create project in Firebase Console
- [ ] Enable Authentication
- [ ] Enable Firestore Database (test mode)
- [ ] Enable Storage (test mode)
- [ ] Note the Project ID: `giravi-dev`
- [ ] Note the Storage Bucket: `giravi-dev.appspot.com`

#### Project: giravi-staging (Staging)
- [ ] Create project in Firebase Console
- [ ] Enable Authentication
- [ ] Enable Firestore Database (test mode)
- [ ] Enable Storage (test mode)
- [ ] Note the Project ID: `giravi-staging`
- [ ] Note the Storage Bucket: `giravi-staging.appspot.com`

#### Project: giravi-prod (Production)
- [ ] Create project in Firebase Console
- [ ] Enable Authentication
- [ ] Enable Firestore Database (production mode)
- [ ] Enable Storage (production mode)
- [ ] Note the Project ID: `giravi-prod`
- [ ] Note the Storage Bucket: `giravi-prod.appspot.com`

### 2. Firebase CLI Setup

```bash
# Install Firebase CLI (if not already installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Verify your projects exist
firebase projects:list

# Set default project for development
firebase use giravi-dev
```

### 3. Local Development with Emulators

For local development, use Firebase Emulators instead of connecting to real Firebase:

```bash
# Start emulators (recommended for development)
firebase emulators:start

# Or use the npm script
npm run dev
```

### 4. Environment-Specific Commands

```bash
# Development
firebase use giravi-dev
firebase deploy --only functions

# Staging
firebase use giravi-staging
firebase deploy --only functions

# Production
firebase use giravi-prod
firebase deploy --only functions
```

## 🔧 Fixing Current Errors

The errors you're seeing are because:

1. **Project ID Error**: The Firebase projects don't exist yet or CLI isn't authenticated
2. **Storage Bucket Error**: Storage isn't enabled or bucket doesn't exist
3. **Authentication Error**: Running locally without emulators

### Quick Fix for Local Development

Instead of running the verification script against real Firebase, use emulators:

```bash
# Start Firebase emulators
firebase emulators:start

# In another terminal, run verification against emulators
npm run verify
```

## 🏗️ Project Structure After Setup

Once setup is complete, your Firebase projects will have:

```
giravi-dev/
├── Authentication (enabled)
├── Firestore Database
│   ├── customers/ (collection)
│   ├── loans/ (collection)
│   └── transactions/ (collection)
├── Storage
│   ├── customers/{tenantId}/{customerId}/ (documents)
│   └── loans/{tenantId}/{loanId}/ (item images)
└── Functions
    └── api (your Express.js API)
```

## 🚀 Deployment Process

1. **Development**: Deploy to `giravi-dev` for testing
2. **Staging**: Deploy to `giravi-staging` for pre-production testing
3. **Production**: Deploy to `giravi-prod` for live users

## 🔐 Security Configuration

After project creation, configure security rules:

### Firestore Rules (infra/firestore.rules)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /customers/{customerId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    match /loans/{loanId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
    match /transactions/{transactionId} {
      allow read, write: if request.auth != null && 
                        resource.data.tenantId == request.auth.uid;
    }
  }
}
```

### Storage Rules (infra/storage.rules)
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /customers/{tenantId}/{customerId}/{fileName} {
      allow read, write: if request.auth != null && 
                        request.auth.uid == tenantId;
    }
    match /loans/{tenantId}/{loanId}/{fileName} {
      allow read, write: if request.auth != null && 
                        request.auth.uid == tenantId;
    }
  }
}
```

## 📞 Next Steps

1. Create the Firebase projects in the console
2. Enable required services
3. Use `firebase use giravi-dev` to set active project
4. Start emulators for local development: `firebase emulators:start`
5. Deploy when ready: `firebase deploy --only functions`

## 🆘 Troubleshooting

### "Project not found" error
- Verify project exists in Firebase Console
- Check project ID matches `.firebaserc`
- Run `firebase login` to authenticate

### "Permission denied" error
- Ensure you have owner/editor access to the Firebase project
- Check if billing is enabled (required for some features)

### "Bucket not found" error
- Enable Storage in Firebase Console
- Bucket name should be `{project-id}.appspot.com`

### Local development issues
- Use Firebase Emulators: `firebase emulators:start`
- Don't run verification against real Firebase during development