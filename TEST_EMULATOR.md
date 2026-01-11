# Testing Firebase Emulator Connection

## Quick Checks

### 1. Verify Emulator is Running
Open your browser and go to:
```
http://localhost:4000
```

You should see the Firebase Emulator UI.

### 2. Check Auth Emulator Specifically
```
http://localhost:9099
```

You should see a response (even if it's just JSON or an error page).

### 3. Check Console Logs

After restarting your dev server, you should see:
```
Connected to Firebase Auth emulator
```

If you don't see this, the emulator connection failed.

## Common Issues with auth/internal-error

### Issue 1: Emulator Not Running
**Solution**: Start the emulator first
```bash
firebase emulators:start
```

### Issue 2: Wrong Port
**Solution**: Verify the emulator is on port 9099
- Check `firebase.json` → `emulators.auth.port`
- Check `.env.local` → `FIREBASE_AUTH_EMULATOR_HOST`

### Issue 3: reCAPTCHA Not Rendering
**Solution**: The reCAPTCHA container must be in the DOM before initialization

Check in browser DevTools:
```javascript
document.getElementById('recaptcha-container')
```

Should return an element, not null.

### Issue 4: Firebase Config Missing
**Solution**: Ensure all required env vars are set:
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_USE_FIREBASE_EMULATOR`

## Testing Phone Auth in Emulator

### Step 1: Start Emulator
```bash
firebase emulators:start
```

### Step 2: Restart Dev Server
```bash
# Stop current server (Ctrl+C)
npm run dev
```

### Step 3: Open Browser Console
Press F12 and go to Console tab

### Step 4: Test Phone Auth
1. Click "Continue with Phone"
2. Watch console for:
   - "Initializing reCAPTCHA verifier..."
   - "reCAPTCHA verifier initialized successfully"
3. Enter phone: `9999999999`
4. Click "Send OTP"
5. Watch console for:
   - "Attempting to send OTP to: +919999999999"
   - "Auth emulator config: ..." (should show emulator URL)
   - "OTP sent successfully"

### Step 5: Check Emulator UI
Go to `http://localhost:4000` → Authentication tab

You should see the verification code there.

### Step 6: Enter OTP
The default OTP in emulator is usually `123456`

## Debugging Commands

### Check if ports are in use:
```bash
# Windows
netstat -ano | findstr :9099
netstat -ano | findstr :4000

# If something is using the port, kill it or change the port in firebase.json
```

### Check Firebase CLI version:
```bash
firebase --version
```

Should be 11.0.0 or higher for best emulator support.

### Check Node version:
```bash
node --version
```

Should be 18.x or higher.

## Alternative: Use Test Phone Numbers

Instead of using the emulator, you can configure test phone numbers in Firebase Console:

1. Go to Firebase Console → Authentication → Sign-in method
2. Scroll to "Phone numbers for testing"
3. Add: `+919999999999` → `123456`

Then set `VITE_USE_FIREBASE_EMULATOR=false` and test with the real Firebase (no SMS will be sent for test numbers).

## Still Not Working?

Share these details:
1. Output of `firebase emulators:start`
2. Browser console logs (all of them)
3. Network tab showing the failed request
4. Output of `npm run dev` showing the env vars loaded
