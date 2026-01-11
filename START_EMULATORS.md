    # How to Start Firebase Emulators

## Option 1: Start All Emulators
```bash
# From project root
npm run emulators:start
```

## Option 2: Start Emulators with Development
```bash
# From project root - starts emulators and functions in watch mode
npm run emulators:dev
```

## Option 3: Manual Firebase CLI
```bash
# From project root
firebase emulators:start --project giravi-dev
```

## Emulator URLs
Once started, you can access:
- **Emulator UI**: http://localhost:4000
- **Auth Emulator**: http://localhost:9099
- **Functions**: http://localhost:5001
- **Firestore**: http://localhost:8080
- **Storage**: http://localhost:9199

## To Use Emulators in Web App
Set this in your `.env.local`:
```
VITE_USE_FIREBASE_EMULATOR=true
```

## To Use Real Firebase
Set this in your `.env.local`:
```
VITE_USE_FIREBASE_EMULATOR=false
```