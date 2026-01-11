# Firebase Authentication Setup Guide

## 🔥 Firebase Console Configuration

### 1. Enable Authentication

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your `giravi-dev` project
3. Navigate to **Authentication** → **Get started**
4. Go to **Sign-in method** tab
5. Enable **Email/Password** provider
6. Click **Save**

### 2. Create Test Users

1. Go to **Authentication** → **Users** tab
2. Click **Add user**
3. Create these test accounts:

**Admin User:**
- Email: `admin@giravi.com`
- Password: `admin123`

**Demo User:**
- Email: `demo@giravi.com`
- Password: `demo123`

### 3. Get Firebase Configuration

1. Go to **Project Settings** (gear icon)
2. Scroll down to **Your apps** section
3. Click **Add app** → **Web** (if not already created)
4. Register app with name: `Giravi Admin Dashboard`
5. Copy the Firebase configuration object

## 🔧 Environment Setup

### 1. Create Environment File

Create `apps/web/.env.local` with your Firebase config:

```env
# Firebase Configuration (replace with your actual values)
VITE_FIREBASE_API_KEY=AIzaSyC...
VITE_FIREBASE_AUTH_DOMAIN=giravi-dev.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=giravi-dev
VITE_FIREBASE_STORAGE_BUCKET=giravi-dev.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef

# API Configuration
VITE_API_BASE_URL=https://us-central1-giravi-dev.cloudfunctions.net/api
```

### 2. Install Dependencies

```bash
cd apps/web
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

## 📱 Mobile-Optimized Features

### Responsive Design
- **Mobile-first approach** with touch-friendly interface
- **Collapsible sidebar** for mobile navigation
- **Large touch targets** (minimum 44px) for buttons and links
- **Optimized forms** with proper input types and validation

### Touch Interactions
- **Swipe gestures** for sidebar (coming in future updates)
- **Touch-friendly buttons** with proper spacing
- **Mobile keyboard optimization** with correct input types
- **Haptic feedback** support (where available)

### Performance
- **Fast loading** with optimized bundle size
- **Offline support** (coming in future updates)
- **Progressive Web App** features (coming in future updates)

## 🧪 Testing Authentication

### 1. Test Login Flow

1. Open the app: `http://localhost:3000`
2. You should see the login page
3. Try logging in with invalid credentials (should show error)
4. Login with valid credentials:
   - Email: `admin@giravi.com`
   - Password: `admin123`
5. Should redirect to dashboard

### 2. Test Protected Routes

1. After login, try navigating to different pages
2. Logout and try accessing `/dashboard` directly
3. Should redirect to login page

### 3. Test Mobile Experience

1. Open browser dev tools
2. Switch to mobile view (iPhone/Android)
3. Test login form on mobile
4. Test sidebar navigation on mobile

## 🔐 Security Features

### Authentication Security
- **Firebase ID tokens** for secure authentication
- **Automatic token refresh** handled by Firebase SDK
- **Secure session management** with proper logout
- **Input validation** on all form fields

### Error Handling
- **User-friendly error messages** for common auth errors
- **Network error handling** with retry suggestions
- **Form validation** with real-time feedback
- **Loading states** to prevent multiple submissions

## 🚨 Troubleshooting

### Common Issues

#### "Firebase configuration not found"
- Ensure `.env.local` file exists with correct Firebase config
- Check that all environment variables start with `VITE_`
- Restart development server after adding environment variables

#### "Auth domain not authorized"
- Go to Firebase Console → Authentication → Settings
- Add your domain to authorized domains
- For local development, `localhost` should be automatically authorized

#### "User not found" error
- Ensure you've created test users in Firebase Console
- Check that Email/Password provider is enabled
- Verify email and password are correct

#### Mobile layout issues
- Clear browser cache and reload
- Check that Tailwind CSS is properly loaded
- Verify responsive classes are applied correctly

### Debug Mode

Enable debug logging by adding to your `.env.local`:

```env
VITE_FIREBASE_DEBUG=true
```

## 📚 Next Steps

After authentication is working:

1. **API Integration** - Connect to your deployed backend API
2. **Customer Management** - Build customer CRUD interface
3. **Loan Management** - Implement loan creation and management
4. **Transaction Tracking** - Add transaction recording features
5. **File Uploads** - Implement document upload functionality

## 🔗 Useful Links

- [Firebase Auth Documentation](https://firebase.google.com/docs/auth/web/start)
- [React Hook Form Documentation](https://react-hook-form.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)