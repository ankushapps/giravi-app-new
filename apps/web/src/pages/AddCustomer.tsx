import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  Container,
  IconButton,
  Typography,
  TextField,
  Button,
  Alert,
  Box,
  Stack,
  CircularProgress
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DescriptionIcon from '@mui/icons-material/Description'
import CreditCardIcon from '@mui/icons-material/CreditCard'
import { customerService } from '../services/customerService'
import { useNotificationContext } from '../components/common/NotificationProvider'
import { useAuth } from '../contexts/AuthContext'
import FileUploadField from '../components/common/FileUploadField'

interface CustomerFormData {
  firstName: string
  middleName?: string
  lastName: string
  address: string
  mobile: string
  alternateNumber?: string
  email?: string
  note?: string
}

export default function AddCustomer() {
  const navigate = useNavigate()
  const { showNotification } = useNotificationContext()
  const { user, loading: authLoading } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [aadharFile, setAadharFile] = useState<File | null>(null)
  const [panFile, setPanFile] = useState<File | null>(null)
  const [aadharUploading, setAadharUploading] = useState(false)
  const [panUploading, setPanUploading] = useState(false)
  // const [aadharUrl, setAadharUrl] = useState<string | null>(null)
  // const [panUrl, setPanUrl] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<CustomerFormData>()

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      showNotification('Please login to continue', 'error')
      navigate('/login')
    }
  }, [authLoading, user, navigate, showNotification])

  // Show loading while checking auth
  if (authLoading) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    )
  }

  // Don't render if not authenticated
  if (!user) {
    return null
  }

  const handleFileChange = async (type: 'aadhar' | 'pan', file: File | null) => {
    if (type === 'aadhar') {
      setAadharFile(file)
      // setAadharUrl(null) // Reset URL when file changes

      // if (file) {
      //   setAadharUploading(true)
      //   try {
      //     const response = await customerService.uploadFile(file)
      //     if (response.success) {
      //       setAadharUrl(response.data.url)
      //       showNotification('Aadhar card uploaded successfully!', 'success')
      //     } else {
      //       showNotification('Failed to upload Aadhar card', 'error')
      //     }
      //   } catch (error) {
      //     console.error('Aadhar upload error:', error)
      //     showNotification('Failed to upload Aadhar card', 'error')
      //   } finally {
      //     setAadharUploading(false)
      //   }
      // }
    } else {
      setPanFile(file)
      // setPanUrl(null) // Reset URL when file changes

      // if (file) {
      //   setPanUploading(true)
      //   try {
      //     const response = await customerService.uploadFile(file)
      //     if (response.success) {
      //       setPanUrl(response.data.url)
      //       showNotification('PAN card uploaded successfully!', 'success')
      //     } else {
      //       showNotification('Failed to upload PAN card', 'error')
      //     }
      //   } catch (error) {
      //     console.error('PAN upload error:', error)
      //     showNotification('Failed to upload PAN card', 'error')
      //   } finally {
      //     setPanUploading(false)
      //   }
      // }
    }
  }

  const onSubmit = async (data: CustomerFormData) => {
    try {
      setIsSubmitting(true)

      console.log('=== FORM SUBMISSION DEBUG ===')
      console.log('Form data:', data)
      // console.log('Aadhar URL:', aadharUrl)
      // console.log('PAN URL:', panUrl)

      // Check if we have document URLs
      const hasDocuments = aadharFile || panFile
      console.log('Has documents:', hasDocuments)

      if (hasDocuments) {
        const files = [{name: 'aadhar', file: aadharFile}, {name: 'pan', file: panFile}];
        let aadharUrl = '';
        let panUrl = '';
        
        for (let index = 0; index < files.length; index++) {
          const file = files[index];
          if (file.file && file.file.size > 0) {
            const imageResponse = await customerService.uploadFile(file.file);
            if (imageResponse.success && imageResponse.data?.url) {
              if(file.name === 'aadhar'){
                aadharUrl = imageResponse.data.url;
              } else{
                panUrl = imageResponse.data.url;
              }
            }
          }
        }
        console.log('Creating customer with document URLs')
        // Create customer with document URLs
        const documentUrls: { aadharCardUrl?: string; panCardUrl?: string } = {}
        if (aadharUrl) documentUrls.aadharCardUrl = aadharUrl
        if (panUrl) documentUrls.panCardUrl = panUrl

        await customerService.createCustomerWithUrls(data, documentUrls)
      } else {
        console.log('Creating customer without documents')
        // Create customer without documents
        await customerService.createCustomer(data)
      }

      showNotification('Customer created successfully!', 'success')
      navigate('/customers')
    } catch (error) {
      console.error('Failed to create customer:', error)
      showNotification('Failed to create customer. Please try again.', 'error')
      setError('root', {
        message: error instanceof Error ? error.message : 'Failed to create customer'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <IconButton
          onClick={() => navigate('/customers')}
          edge="start"
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" component="h1">
          Add Customer
        </Typography>
      </Stack>

      {/* Form */}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* First Name */}
        <TextField
          fullWidth
          label="First Name"
          placeholder="Enter first name"
          required
          error={!!errors.firstName}
          helperText={errors.firstName?.message}
          {...register('firstName', { required: 'First name is required' })}
        />

        {/* Middle Name */}
        <TextField
          fullWidth
          label="Middle Name"
          placeholder="Enter middle name"
          {...register('middleName')}
        />

        {/* Last Name */}
        <TextField
          fullWidth
          label="Last Name"
          placeholder="Enter last name"
          required
          error={!!errors.lastName}
          helperText={errors.lastName?.message}
          {...register('lastName', { required: 'Last name is required' })}
        />

        {/* Address */}
        <TextField
          fullWidth
          label="Address"
          placeholder="Enter full address"
          required
          multiline
          rows={3}
          error={!!errors.address}
          helperText={errors.address?.message}
          {...register('address', { required: 'Address is required' })}
        />

        {/* Mobile Number */}
        <TextField
          fullWidth
          label="Mobile Number"
          placeholder="Enter mobile number"
          type="tel"
          required
          error={!!errors.mobile}
          helperText={errors.mobile?.message}
          {...register('mobile', {
            required: 'Mobile number is required',
            pattern: {
              value: /^[0-9+\-\s()]+$/,
              message: 'Please enter a valid mobile number'
            }
          })}
        />

        {/* Alternate Number */}
        <TextField
          fullWidth
          label="Alternate Number"
          placeholder="Enter alternate number"
          type="tel"
          error={!!errors.alternateNumber}
          helperText={errors.alternateNumber?.message}
          {...register('alternateNumber', {
            pattern: {
              value: /^[0-9+\-\s()]*$/,
              message: 'Please enter a valid phone number'
            }
          })}
        />

        {/* Email */}
        <TextField
          fullWidth
          label="Email"
          placeholder="Enter email address"
          type="email"
          error={!!errors.email}
          helperText={errors.email?.message}
          {...register('email', {
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: 'Please enter a valid email address'
            }
          })}
        />

        {/* Notes */}
        <TextField
          fullWidth
          label="Notes"
          placeholder="Add any relevant notes here"
          multiline
          rows={4}
          {...register('note')}
        />

        {/* Upload Documents */}
        <Box>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Upload Documents
          </Typography>

          <Stack spacing={2}>
            {/* Aadhar Card */}
            <FileUploadField
              label="Aadhar Card"
              file={aadharFile}
              uploading={aadharUploading}
              onFileChange={(file) => handleFileChange('aadhar', file)}
              icon={<DescriptionIcon color="action" />}
            />

            {/* PAN Card */}
            <FileUploadField
              label="PAN Card"
              file={panFile}
              uploading={panUploading}
              onFileChange={(file) => handleFileChange('pan', file)}
              icon={<CreditCardIcon color="action" />}
            />
          </Stack>
        </Box>

        {/* Error Message */}
        {errors.root && (
          <Alert severity="error">
            {errors.root.message}
          </Alert>
        )}

        {/* Submit Button */}
        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={isSubmitting || aadharUploading || panUploading}
          startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : undefined}
        >
          {isSubmitting ? 'Creating Customer...' :
            aadharUploading || panUploading ? 'Uploading Files...' :
              'Submit'}
        </Button>
      </Box>
    </Container>
  )
}