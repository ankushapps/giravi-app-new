import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  AuthError,
  signInWithPhoneNumber,
  ConfirmationResult,
  RecaptchaVerifier
} from 'firebase/auth'
import { auth } from '../config/firebase'
import { User, AuthContextType } from '../types'
import { useNotificationContext } from '../components/common/NotificationProvider'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: React.ReactNode
}

// Convert Firebase User to our User type
function mapFirebaseUser(firebaseUser: FirebaseUser): User {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName: firebaseUser.displayName,
    photoURL: firebaseUser.photoURL,
  }
}

// Get user-friendly error message
function getAuthErrorMessage(error: AuthError): string {
  switch (error.code) {
    case 'auth/user-not-found':
      return 'No account found with this email address'
    case 'auth/wrong-password':
      return 'Incorrect password'
    case 'auth/invalid-email':
      return 'Invalid email address'
    case 'auth/user-disabled':
      return 'This account has been disabled'
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later'
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection'
    case 'auth/invalid-credential':
      return 'Invalid email or password'
    default:
      return error.message || 'An error occurred during authentication'
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { showNotification } = useNotificationContext()

  useEffect(() => {
    // Set up Firebase Auth state listener
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(mapFirebaseUser(firebaseUser))
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    // Cleanup subscription on unmount
    return () => unsubscribe()
  }, [])

  const login = async (email: string, password: string): Promise<void> => {
    try {
      setLoading(true)
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      setUser(mapFirebaseUser(userCredential.user))
      showNotification('Successfully logged in!', 'success')
    } catch (error) {
      const authError = error as AuthError
      const errorMessage = getAuthErrorMessage(authError)
      showNotification(errorMessage, 'error')
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const loginWithGoogle = async (): Promise<void> => {
    try {
      setLoading(true)
      const provider = new GoogleAuthProvider()
      provider.addScope('email')
      provider.addScope('profile')

      // Set custom parameters for emulator
      provider.setCustomParameters({
        prompt: 'select_account'
      })

      const userCredential = await signInWithPopup(auth, provider)
      setUser(mapFirebaseUser(userCredential.user))
      showNotification('Successfully logged in with Google!', 'success')
    } catch (error) {
      const authError = error as AuthError
      let errorMessage = 'Failed to sign in with Google'

      if (authError.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Sign-in cancelled'
      } else if (authError.code === 'auth/popup-blocked') {
        errorMessage = 'Popup blocked. Please allow popups and try again'
      } else if (authError.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Sign-in cancelled'
      } else if (authError.code === 'auth/unauthorized-domain') {
        errorMessage = 'This domain is not authorized. Please add localhost to Firebase Console authorized domains.'
      } else {
        errorMessage = getAuthErrorMessage(authError)
      }

      console.error('Google Sign-In Error:', authError)
      showNotification(errorMessage, 'error')
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const loginWithPhone = async (phoneNumber: string, appVerifier: RecaptchaVerifier): Promise<ConfirmationResult> => {
    try {
      setLoading(true)
      console.log('Attempting to send OTP to:', phoneNumber)
      console.log('Auth emulator config:', auth.emulatorConfig)
      
      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier)
      //showNotification('OTP sent successfully!', 'success')
      return confirmationResult
    } catch (error) {
      const authError = error as AuthError
      console.error('Phone auth error details:', {
        code: authError.code,
        message: authError.message,
        customData: authError.customData
      })
      
      let errorMessage = 'Failed to send OTP'
      
      if (authError.code === 'auth/invalid-phone-number') {
        errorMessage = 'Invalid phone number format'
      } else if (authError.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later'
      } else if (authError.code === 'auth/quota-exceeded') {
        errorMessage = 'SMS quota exceeded. Please try again later'
      } else if (authError.code === 'auth/internal-error') {
        errorMessage = 'Internal error. Make sure Firebase emulator is running and reCAPTCHA is initialized.'
      } else {
        errorMessage = getAuthErrorMessage(authError)
      }
      
      showNotification(errorMessage, 'error')
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (verificationId: string, otp: string): Promise<void> => {
    try {
      setLoading(true)
      const confirmationResult = (window as any).confirmationResult as ConfirmationResult
      
      if (!confirmationResult) {
        throw new Error('No verification in progress')
      }
      
      const userCredential = await confirmationResult.confirm(otp)
      setUser(mapFirebaseUser(userCredential.user))
      showNotification('Successfully logged in!', 'success')
    } catch (error) {
      const authError = error as AuthError
      let errorMessage = 'Invalid OTP'
      
      if (authError.code === 'auth/invalid-verification-code') {
        errorMessage = 'Invalid OTP code'
      } else if (authError.code === 'auth/code-expired') {
        errorMessage = 'OTP has expired. Please request a new one'
      } else {
        errorMessage = getAuthErrorMessage(authError)
      }
      
      showNotification(errorMessage, 'error')
      throw new Error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await signOut(auth)
      setUser(null)
      showNotification('Successfully logged out', 'success')
    } catch (error) {
      const authError = error as AuthError
      const errorMessage = getAuthErrorMessage(authError)
      showNotification(errorMessage, 'error')
      throw new Error(errorMessage)
    }
  }

  // Function to get current user's ID token
  const getIdToken = async (): Promise<string | null> => {
    if (!auth.currentUser) {
      return null
    }
    try {
      return await auth.currentUser.getIdToken()
    } catch (error) {
      console.error('Failed to get ID token:', error)
      return null
    }
  }

  const value: AuthContextType = {
    user,
    loading,
    login,
    loginWithGoogle,
    loginWithPhone,
    verifyOtp,
    logout,
    getIdToken,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}