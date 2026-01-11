import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'

const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true'

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-api-key",
    authDomain: useEmulator ? "localhost" : (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "giravi-prod.firebaseapp.com"),
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "giravi-prod",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "giravi-prod.appspot.com",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789:web:abcdef"
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app)

// Only connect to emulator if explicitly enabled
if (useEmulator && !auth.emulatorConfig) {
    try {
        connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })
        console.log('Connected to Firebase Auth emulator')
    } catch (error) {
        console.log('Auth emulator connection failed:', error)
    }
}

export default app