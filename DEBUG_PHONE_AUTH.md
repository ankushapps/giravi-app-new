# Phone Authentication Debugging Guide

## Issues Fixed

### 1. Missing Environment Variables
- Added `VITE_USE_FIREBASE_EMULATOR=true` to `.env.local`
- Fixed environment variable prefixes (Vite requires `VITE_` prefix)
- Updated: `FIREBASE_*` → `VITE_FIREBASE_*`

### 2. Code Issues
- Removed `debugger` statement that was blocking execution
- Added console logs for better debugging
- Fixed reCAPTCHA cleanup in useEffect dependencies

## Testing Steps

### 1. Restart Your Dev Server
```bash
# Stop the current dev server (Ctrl+C)
# Then restart it
npm run dev
```

**Important**: Environment variable changes require a server restart!

### 2. Start Firebase Emulators
```bash
firebase emulators:start
```

Make sure the Auth emulator is running on port 9099.

### 3. Test Phone Auth Flow

1. Open the app in your browser
2. Click "Continue with Phone"
3. Open browser console (F12) to see logs
4. Enter a test phone number: `9999999999` or `+919999999999`
5. Click "Send OTP"

### Expected Console Logs
```
Initializing reCAPTCHA verifier...
reCAPTCHA verifier initialized successfully
Sending OTP to: +919999999999
OTP sent successfully, confirmation result stored
```

### 4. Check for OTP Input
After clicking "Send OTP", you should see:
- Success notification: "OTP sent successfully!"
- The form should switch to show the OTP input field
- An info alert saying "OTP has been sent to your phone number"

### 5. Enter OTP
When using Firebase emulator, the OTP is typically: `123456`

You can also check the emulator UI at `http://localhost:4000` to see the verification code.

## Common Issues & Solutions

### Issue: "reCAPTCHA not initialized"
**Solution**: 
- Make sure the `recaptcha-container` div is rendered
- Check if reCAPTCHA initialization logs appear in console
- Try refreshing the page

### Issue: OTP input doesn't show
**Solution**:
- Check browser console for errors
- Verify `setOtpSent(true)` is being called
- Look for the success notification

### Issue: "Failed to send OTP"
**Solution**:
- Ensure Firebase emulator is running
- Check that `VITE_USE_FIREBASE_EMULATOR=true` in `.env.local`
- Verify the phone number format is correct
- Check emulator logs for errors

### Issue: Environment variables not working
**Solution**:
- Restart your dev server (environment changes require restart)
- Verify all Firebase env vars have `VITE_` prefix
- Check that `.env.local` is in the root directory

## Debugging Tips

### 1. Check Browser Console
Look for these logs:
- reCAPTCHA initialization
- Phone number formatting
- OTP send success/failure
- Any Firebase errors

### 2. Check Firebase Emulator UI
- Go to `http://localhost:4000`
- Navigate to Authentication tab
- You should see the verification code there

### 3. Check Network Tab
- Open DevTools → Network tab
- Look for requests to Firebase Auth
- Check for any failed requests

### 4. Verify State Changes
Add this temporarily to see state changes:
```tsx
console.log('otpSent:', otpSent)
console.log('recaptchaVerifier:', recaptchaVerifier)
console.log('showPhoneAuth:', showPhoneAuth)
```

## Test Phone Numbers (Emulator)

When using Firebase emulator, you can use any phone number. Common test numbers:
- `+919999999999`
- `+919876543210`
- `9999999999` (will be auto-prefixed with +91)

Default OTP in emulator: `123456`

## Production Setup (When Ready)

For production, you'll need to:
1. Set `VITE_USE_FIREBASE_EMULATOR=false`
2. Configure test phone numbers in Firebase Console
3. Enable billing for SMS quota
4. Add your domain to authorized domains

## Next Steps

If you're still having issues:
1. Share the browser console logs
2. Check the Firebase emulator logs
3. Verify the emulator is running on the correct ports
4. Try with a different browser (to rule out cache issues)
