# Firebase Phone Authentication Setup Guide

## Overview
Phone authentication with OTP has been implemented in the Giravi app. Users can now sign in using their mobile number and receive an OTP for verification.

## Changes Made

### 1. AuthContext Updates (`apps/web/src/contexts/AuthContext.tsx`)
- Added `signInWithPhoneNumber`, `ConfirmationResult`, and `RecaptchaVerifier` imports from Firebase Auth
- Implemented `loginWithPhone()` method to send OTP to phone number
- Implemented `verifyOtp()` method to verify the OTP code
- Added proper error handling for phone auth specific errors

### 2. Type Definitions (`apps/web/src/types/index.ts`)
- Updated `AuthContextType` interface to include:
  - `loginWithPhone: (phoneNumber: string, appVerifier: any) => Promise<any>`
  - `verifyOtp: (verificationId: string, otp: string) => Promise<void>`

### 3. LoginForm Component (`apps/web/src/components/auth/LoginForm.tsx`)
- Added phone authentication UI with two-step process:
  1. Enter phone number → Send OTP
  2. Enter OTP → Verify and sign in
- Implemented reCAPTCHA verification (invisible)
- Added form validation for phone numbers (Indian format: +91XXXXXXXXXX)
- Added OTP input with 6-digit validation
- Included back navigation to switch between auth methods

## Firebase Console Setup Required

### Step 1: Enable Phone Authentication
1. Go to Firebase Console → Authentication → Sign-in method
2. Enable "Phone" provider
3. Add your domain to authorized domains (for production)

### Step 2: Configure Phone Numbers for Testing (Optional)
For development/testing without sending real SMS:
1. Go to Firebase Console → Authentication → Sign-in method
2. Scroll to "Phone numbers for testing"
3. Add test phone numbers with their verification codes
   - Example: +919999999999 → 123456

### Step 3: Set up reCAPTCHA (Production)
For production, you may need to:
1. Register your domain with Google reCAPTCHA
2. Add the site key to your Firebase project
3. Configure reCAPTCHA settings in Firebase Console

## Usage

### User Flow
1. User clicks "Continue with Phone"
2. Enters phone number (format: +91XXXXXXXXXX or 10 digits)
3. Clicks "Send OTP"
4. Receives OTP via SMS
5. Enters 6-digit OTP
6. Clicks "Verify OTP"
7. Successfully signed in

### Phone Number Format
- Accepts: `+919876543210` or `9876543210`
- Automatically adds `+91` prefix if not provided
- Validates Indian phone numbers (starts with 6-9, 10 digits)

## Testing

### With Firebase Emulator
The phone auth works with Firebase Auth emulator. No real SMS is sent.

### With Test Phone Numbers
Use the test phone numbers configured in Firebase Console for development.

### Production Testing
Ensure you have SMS quota and billing enabled in Firebase/Google Cloud Console.

## Important Notes

1. **SMS Quota**: Firebase has SMS quota limits. Monitor usage in Firebase Console.

2. **reCAPTCHA**: The invisible reCAPTCHA is automatically initialized when phone auth is selected.

3. **Security**: 
   - OTPs expire after a short time
   - Rate limiting is applied to prevent abuse
   - Phone numbers are validated before sending OTP

4. **Error Handling**: All errors are displayed to users with friendly messages:
   - Invalid phone number format
   - Too many requests
   - Invalid/expired OTP
   - Network errors

## Troubleshooting

### "reCAPTCHA not initialized"
- Ensure the `recaptcha-container` div is rendered
- Check browser console for reCAPTCHA errors

### "SMS quota exceeded"
- Check Firebase Console → Usage
- Enable billing if needed
- Use test phone numbers for development

### "Invalid phone number"
- Ensure correct format: +91XXXXXXXXXX
- Phone number must start with 6-9 (Indian numbers)
- Must be exactly 10 digits after country code

### OTP not received
- Check Firebase Console → Authentication → Usage
- Verify phone number is correct
- Check SMS quota
- Try test phone numbers for development

## Next Steps

1. Test the implementation with Firebase emulator
2. Configure test phone numbers in Firebase Console
3. Test with real phone numbers (ensure billing is enabled)
4. Monitor SMS usage and costs
5. Consider adding phone number verification for existing users
6. Add "Resend OTP" functionality if needed
