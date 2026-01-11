import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useAuth } from '../../contexts/AuthContext'
import { isValidEmail } from '../../utils'
import { ConfirmationResult, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth'
import { auth } from '../../config/firebase'
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Stack,
  Divider,
  Alert,
  CircularProgress,
  IconButton,
  InputAdornment,
  Container,
} from '@mui/material'
import {
  Visibility,
  VisibilityOff,
  Login as LoginIcon,
  Phone as PhoneIcon,
  ArrowBack,
} from '@mui/icons-material'

interface LoginFormData { 
  email: string
  password: string
}

interface PhoneFormData {
  phoneNumber: string
  otp: string
}

export default function LoginForm() {
  const { login, loginWithGoogle, loginWithPhone, verifyOtp } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isPhoneLoading, setIsPhoneLoading] = useState(false)
  const [showPhoneAuth, setShowPhoneAuth] = useState(true)
  const [otpSent, setOtpSent] = useState(false)
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginFormData>()

  const {
    register: registerPhone,
    handleSubmit: handlePhoneSubmit,
    formState: { errors: phoneErrors },
    setError: setPhoneError,
    setValue
  } = useForm<PhoneFormData>()

  // Initialize reCAPTCHA
  useEffect(() => {
    if (showPhoneAuth && !recaptchaVerifier) {
      const initRecaptcha = async () => {
        try {
          console.log('Initializing reCAPTCHA verifier...')
          const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            size: 'invisible',
            callback: () => {
              console.log('reCAPTCHA solved')
            },
            'expired-callback': () => {
              console.log('reCAPTCHA expired')
            }
          })

          // Render the verifier
          await verifier.render()
          setRecaptchaVerifier(verifier)
          console.log('reCAPTCHA verifier initialized successfully')
        } catch (error) {
          console.error('Error initializing reCAPTCHA:', error)
        }
      }

      initRecaptcha()
    }

    return () => {
      if (recaptchaVerifier) {
        console.log('Cleaning up reCAPTCHA verifier')
        try {
          recaptchaVerifier.clear()
        } catch (error) {
          console.error('Error clearing reCAPTCHA:', error)
        }
      }
    }
  }, [showPhoneAuth])

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true)
      await login(data.email, data.password)
    } catch (error) {
      // Error is already handled in AuthContext with toast
      setError('root', {
        message: error instanceof Error ? error.message : 'Login failed'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      setIsGoogleLoading(true)
      await loginWithGoogle()
    } catch (error) {
      // Error is already handled in AuthContext with toast
      console.error('Google login error:', error)
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const onPhoneSubmit = async (data: PhoneFormData) => {
    if (!otpSent) {
      // Send OTP
      try {
        setIsPhoneLoading(true)
        if (!recaptchaVerifier) {
          throw new Error('reCAPTCHA not initialized')
        }

        // Format phone number with country code if not present
        let formattedPhone = data.phoneNumber.trim()
        if (!formattedPhone.startsWith('+')) {
          formattedPhone = '+91' + formattedPhone // Default to India
        }

        console.log('Sending OTP to:', formattedPhone)
        const result = await signInWithPhoneNumber(auth, formattedPhone, recaptchaVerifier)
        // const result = await loginWithPhone(formattedPhone, recaptchaVerifier)
        console.log('OTP sent successfully, confirmation result received')
        setConfirmationResult(result)
        setOtpSent(true)

      } catch (error) {
        console.error('Phone auth error:', error)
        setPhoneError('root', {
          message: error instanceof Error ? error.message : 'Failed to send OTP'
        })
      } finally {
        setIsPhoneLoading(false)
      }
    } else {
      // Verify OTP
      try {
        setIsPhoneLoading(true)
        await handleVerifyOtp(data.otp)
      } catch (error) {
        setPhoneError('root', {
          message: error instanceof Error ? error.message : 'Invalid OTP'
        })
      } finally {
        setIsPhoneLoading(false)
      }
    }
  }

  const handleVerifyOtp = async (otp: string) => {
    try {
      if (confirmationResult) {
        await confirmationResult.confirm(otp);
        // alert("Phone number successfully verified and user logged in!");
        // Handle successful login (e.g., redirect user)
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      // alert("Failed to verify OTP: " + error.message);
    }
  };

  const handleBackToOptions = () => {
    setShowPhoneAuth(true)
    setValue('phoneNumber', '')
    setOtpSent(false)
    if (recaptchaVerifier) {
      recaptchaVerifier.clear()
      setRecaptchaVerifier(null)
    }
  }

  console.log('OTP sent:', otpSent)

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        py: { xs: 4, sm: 8 },
        px: { xs: 2, sm: 3 },
      }}
    >
      <Container maxWidth="sm">
        <Paper
          elevation={2}
          sx={{
            p: { xs: 3, sm: 5 },
            borderRadius: { xs: 3, sm: 4 },
            maxWidth: 440,
            mx: 'auto',
          }}
        >
          <Stack spacing={{ xs: 3, sm: 4 }}>
            {/* Header */}
            <Box sx={{ textAlign: 'center' }}>
              <Typography
                variant="h4"
                component="h2"
                fontWeight="bold"
                gutterBottom
                sx={{
                  fontSize: { xs: '1.75rem', sm: '2rem' },
                  mb: 1,
                }}
              >
                Sign in to Giravi
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: { xs: '0.875rem', sm: '1rem' },
                }}
              >
                Loan Management System
              </Typography>
            </Box>

            {!showPhoneAuth ? (
              <>
                {/* Google Sign In Button */}
                <Button
                  fullWidth
                  variant="outlined"
                  size="large"
                  onClick={handleGoogleLogin}
                  disabled={isGoogleLoading || isLoading}
                  startIcon={
                    isGoogleLoading ? (
                      <CircularProgress size={20} />
                    ) : (
                      <Box
                        component="svg"
                        sx={{ width: { xs: 18, sm: 20 }, height: { xs: 18, sm: 20 } }}
                        viewBox="0 0 24 24"
                      >
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </Box>
                    )
                  }
                  sx={{
                    py: { xs: 1.5, sm: 1.75 },
                    fontSize: { xs: '0.9375rem', sm: '1rem' },
                    fontWeight: 500,
                  }}
                >
                  {isGoogleLoading ? 'Signing in...' : 'Continue with Google'}
                </Button>

                <Divider>
                  <Typography variant="body2" color="text.secondary">
                    Or
                  </Typography>
                </Divider>

                {/* Phone Sign In Button */}
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={() => setShowPhoneAuth(true)}
                  disabled={isGoogleLoading || isLoading}
                  startIcon={<PhoneIcon />}
                  sx={{
                    py: { xs: 1.5, sm: 1.75 },
                    fontSize: { xs: '0.9375rem', sm: '1rem' },
                    fontWeight: 500,
                  }}
                >
                  Continue with Phone
                </Button>
              </>
            ) : (
              <>
                {/* Back Button */}


                {/* Phone Authentication Form */}
                <Box component="form" onSubmit={handlePhoneSubmit(onPhoneSubmit)}>
                  <Stack spacing={3}>
                    {!otpSent ? (
                      <>
                        <TextField
                          fullWidth
                          id="phoneNumber"
                          label="Phone Number"
                          type="tel"
                          placeholder="Enter your phone number"
                          error={!!phoneErrors.phoneNumber}
                          helperText={phoneErrors.phoneNumber?.message || ''}
                          {...registerPhone('phoneNumber', {
                            required: 'Phone number is required',
                            pattern: {
                              value: /^(\+91)?[6-9]\d{9}$/,
                              message: 'Please enter a valid 10-digit Indian phone number'
                            }
                          })}
                        />

                        {phoneErrors.root && (
                          <Alert severity="error">{phoneErrors.root.message}</Alert>
                        )}

                        <Button
                          fullWidth
                          type="submit"
                          variant="contained"
                          size="large"
                          disabled={isPhoneLoading}
                          startIcon={
                            isPhoneLoading ? <CircularProgress size={20} /> : <PhoneIcon />
                          }
                        >
                          {isPhoneLoading ? 'Sending OTP...' : 'Send OTP'}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Alert severity="info">
                          OTP has been sent to your phone number. Please enter it below.
                        </Alert>

                        <TextField
                          fullWidth
                          id="otp"
                          label="OTP"
                          type="text"
                          placeholder="Enter 6-digit OTP"
                          error={!!phoneErrors.otp}
                          helperText={phoneErrors.otp?.message}
                          inputProps={{ maxLength: 6 }}
                          {...registerPhone('otp', {
                            required: 'OTP is required',
                            pattern: {
                              value: /^\d{6}$/,
                              message: 'OTP must be 6 digits'
                            }
                          })}
                        />

                        {phoneErrors.root && (
                          <Alert severity="error">{phoneErrors.root.message}</Alert>
                        )}

                        <Button
                          fullWidth
                          type="submit"
                          variant="contained"
                          size="large"
                          disabled={isPhoneLoading}
                          startIcon={
                            isPhoneLoading ? <CircularProgress size={20} /> : <LoginIcon />
                          }
                        >
                          {isPhoneLoading ? 'Verifying...' : 'Verify OTP'}
                        </Button>

                        <Button
                          fullWidth
                          variant="text"
                          onClick={handleBackToOptions}
                          disabled={isPhoneLoading}
                        >
                          Use a different number
                        </Button>
                      </>
                    )}
                  </Stack>
                </Box>

                {/* reCAPTCHA container */}
                <Box id="recaptcha-container" />
              </>
            )}

            {/* Divider */}
            {/* <Divider>
              <Typography variant="body2" color="text.secondary">
                Or continue with email
              </Typography>
            </Divider> */}

            {/* Email/Password Form */}
            {/*<Box component="form" onSubmit={handleSubmit(onSubmit)}>
              <Stack spacing={3}>
                <TextField
                  fullWidth
                  id="email"
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  {...register('email', {
                    required: 'Email is required',
                    validate: (value) =>
                      isValidEmail(value) || 'Please enter a valid email address',
                  })}
                />

                <TextField
                  fullWidth
                  id="password"
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  error={!!errors.password}
                  helperText={errors.password?.message}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 6,
                      message: 'Password must be at least 6 characters',
                    },
                  })}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="toggle password visibility"
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />

                {errors.root && (
                  <Alert severity="error">{errors.root.message}</Alert>
                )}

                <Button
                  fullWidth
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={isLoading || isGoogleLoading}
                  startIcon={
                    isLoading ? <CircularProgress size={20} /> : <LoginIcon />
                  }
                >
                  {isLoading ? 'Signing in...' : 'Sign in with Email'}
                </Button>
              </Stack>
            </Box> */}

            {/* Demo Credentials */}
            {/* <Paper
              variant="outlined"
              sx={{
                p: 2,
                bgcolor: 'primary.50',
                borderColor: 'primary.200',
              }}
            >
              <Typography variant="body2" fontWeight="medium" color="primary.dark" gutterBottom>
                Demo Credentials
              </Typography>
              <Stack spacing={0.5}>
                <Typography variant="body2" color="primary.dark">
                  <strong>Email:</strong> admin@giravi.com
                </Typography>
                <Typography variant="body2" color="primary.dark">
                  <strong>Password:</strong> admin123
                </Typography>
                <Typography variant="caption" color="primary.main" sx={{ mt: 1 }}>
                  Create this user in Firebase Console → Authentication → Users
                </Typography>
              </Stack>
            </Paper> */}
          </Stack>
        </Paper>
      </Container>
    </Box>
  )
}