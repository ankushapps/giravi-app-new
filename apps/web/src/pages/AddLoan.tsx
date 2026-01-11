import { useState, useEffect, useRef, ReactHTMLElement } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Container,
  Box,
  Typography,
  IconButton,
  Button,
  CircularProgress,
  Paper
} from '@mui/material'
import { ArrowBack } from '@mui/icons-material'
import { Customer, LoanInput, LoanItemInput } from '../types'
import { loanService } from '../services/loanService'
import { customerService } from '../services/customerService'
import { LoanValidator } from '../utils/loanValidation'
import CustomerSelector from '../components/loans/CustomerSelector'
import LoanForm from '../components/loans/LoanForm'
import ItemManager from '../components/loans/ItemManager'
import Breadcrumb from '../components/ui/Breadcrumb'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { useNotificationContext } from '../components/common/NotificationProvider'

interface FormErrors {
  [key: string]: string
}

export default function AddLoan() {
  const navigate = useNavigate()
  const customerRef = useRef<any>(null);
  const [searchParams] = useSearchParams()
  const { showNotification } = useNotificationContext()
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | undefined>()
  const [loanData, setLoanData] = useState<Partial<LoanInput>>({
    loanDate: new Date().toISOString().split('T')[0],
    tenureType: 'months',
    interestCalculationType: 'monthly',
    interestType: 'simple'
  })
  const [items, setItems] = useState<LoanItemInput[]>([])
  const [itemImages, setItemImages] = useState<File[]>([])
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [loadingCustomer, setLoadingCustomer] = useState(false)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const customerId = searchParams.get('customerId')
  // Fetch customer details if customerId is in query params
  useEffect(() => {

    if (customerId) {
      fetchCustomerDetails(customerId)
    }
  }, [searchParams])

  const fetchCustomerDetails = async (customerId: string) => {
    try {
      setLoadingCustomer(true)
      const response = await customerService.getCustomer(customerId)

      if (response.success && response.data) {
        setSelectedCustomer(response.data)
        showNotification('Customer selected', 'success')
      } else {
        showNotification('Failed to load customer details', 'error')
      }
    } catch (error) {
      console.error('Error fetching customer:', error)
      showNotification('Failed to load customer details', 'error')
    } finally {
      setLoadingCustomer(false)
    }
  }

  const validateForm = (): boolean => {
    const validationResult = LoanValidator.validateLoanFormSync({
      customer: selectedCustomer,
      loanData: loanData,
      items: items
    })

    setErrors(validationResult.errors)
    return validationResult.isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitAttempted(true)

    if (!validateForm()) {
      showNotification('Something is missing', 'error')
      // Scroll to first error
      const firstErrorElement = document.querySelector('.custom-error')
      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }

    if (!selectedCustomer) {
      showNotification('Please select a customer', 'error')
      return
    }

    // Show confirmation dialog
    setShowConfirmDialog(true)
  }

  const handleConfirmSubmit = async () => {
    try {
      setLoading(true)
      setShowConfirmDialog(false)

      const validImages = itemImages.filter(file => file && file.size > 0)
      console.log('Item images:', validImages)

      // Upload images and update items with URLs
      const newItems = [...items];
      for (let index = 0; index < validImages.length; index++) {
        const file = validImages[index];
        if (file && file.size > 0) {
          const imageResponse = await customerService.uploadFile(file);
          if (imageResponse.success && imageResponse.data?.url) {
            newItems[index].itemImageUrl = imageResponse.data.url;
          }
        }
      }

      // Prepare loan data
      const loanInput: LoanInput = {
        customerId: selectedCustomer!.id,
        customerFullName: selectedCustomer!.firstName + ' ' + selectedCustomer!.lastName,
        customerMobile: selectedCustomer!.mobile,
        loanDate: loanData.loanDate!,
        tenureType: loanData.tenureType!,
        tenure: Number(loanData.tenure!),
        interestCalculationType: loanData.interestCalculationType!,
        interestRate: Number(loanData.interestRate!),
        interestType: loanData.interestType!,
        items: newItems,
        loanAmount: Number(loanData.loanAmount!)
      }

      console.log('loan input:', loanInput)

      // Create loan with detailed error handling
      const response = await loanService.createLoan(loanInput, validImages)

      if (response.success && response.data) {
        showNotification(`Loan created successfully!`, 'success')
        navigate('/loans')
      } else {
        throw new Error('Failed to create loan - invalid response')
      }
    } catch (error) {
      console.error('Error creating loan:', error)

      let errorMessage = 'Failed to create loan'
      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Network error. Please check your connection and try again.'
        } else if (error.message.includes('validation')) {
          errorMessage = 'Validation error. Please check your input and try again.'
        } else {
          errorMessage = error.message
        }
      }

      showNotification(`Failed to create loan: ${errorMessage}`, 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer)
    // Clear customer error if it exists
    if (errors.customer) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors.customer
        return newErrors
      })
    }
  }

  const handleLoanDataChange = (data: Partial<LoanInput>) => {
    setLoanData(data)

    // Clear related errors when data changes
    if (submitAttempted) {
      const newErrors = { ...errors }
      Object.keys(data).forEach(key => {
        const errorKey = `loanData.${key}`
        if (newErrors[errorKey]) {
          delete newErrors[errorKey]
        }
      })
      setErrors(newErrors)
    }
  }

  const handleItemsChange = (newItems: LoanItemInput[]) => {
    setItems(newItems)

    // Clear items-related errors when items change
    if (submitAttempted) {
      const newErrors = { ...errors }

      // Clear general items error
      if (newErrors.items) {
        delete newErrors.items
      }

      // Clear individual item errors that no longer exist
      Object.keys(newErrors).forEach(key => {
        if (key.startsWith('items.')) {
          const [, indexStr] = key.split('.')
          const index = parseInt(indexStr, 10)
          if (index >= newItems.length) {
            delete newErrors[key]
          }
        }
      })

      setErrors(newErrors)
    }
  }

  const handleItemImagesChange = (images: File[]) => {
    setItemImages(images)
  }

  const formatCustomerName = (customer: Customer) => {
    const parts = [customer.firstName, customer.middleName, customer.lastName].filter(Boolean)
    return parts.join(' ')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  return (
    <ErrorBoundary>
      <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
        {/* Header */}
        <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Container maxWidth="lg">
            <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <IconButton
                  onClick={() => navigate('/loans')}
                  aria-label="Go back to loans"
                >
                  <ArrowBack />
                </IconButton>
                <Typography variant="h5" fontWeight="bold">
                  Add Loan
                </Typography>
              </Box>
              <Breadcrumb
                items={[
                  { label: 'Loans', path: '/loans' },
                  { label: 'Add Loan', current: true }
                ]}
              />
            </Box>
          </Container>
        </Box>

        {/* Form */}
        <Container maxWidth="md" sx={{ pb: 3 }}>
          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Customer Selection */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Customer
              </Typography>
              {loadingCustomer ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 2 }}>
                  <CircularProgress size={20} />
                  <Typography>Loading customer details...</Typography>
                </Box>
              ) : (
                <>
                  <CustomerSelector
                    selectedCustomer={selectedCustomer}
                    onCustomerSelect={handleCustomerSelect}
                    error={errors.customer}
                    disabled={loading || customerId !== null}
                  />
                </>
              )}
            </Paper>

            {/* Loan Details */}
            <Paper sx={{ p: 3 }}>
              <LoanForm
                formData={loanData}
                onFormChange={handleLoanDataChange}
                errors={errors}
                disabled={loading}
              />
            </Paper>

            {/* Items */}
            <Paper sx={{ p: 3 }}>
              <ItemManager
                items={items}
                onItemsChange={handleItemsChange}
                itemImages={itemImages}
                onItemImagesChange={handleItemImagesChange}
                errors={errors}
                disabled={loading}
              />
              {errors.items && (
                <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                  {errors.items}
                </Typography>
              )}
            </Paper>

            {/* Submit Button */}
            <Box sx={{ pt: 2 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                sx={{ py: 2 }}
              >
                {loading ? (
                  <>
                    <CircularProgress size={20} sx={{ mr: 1 }} color="inherit" />
                    Creating Loan...
                  </>
                ) : (
                  'Submit Loan'
                )}
              </Button>
            </Box>
          </Box>
        </Container>

        {/* Loading Overlay */}
        {loading && (
          <Box
            sx={{
              position: 'fixed',
              inset: 0,
              bgcolor: 'rgba(0, 0, 0, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1300,
            }}
          >
            <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <CircularProgress size={24} />
              <Typography>Creating loan...</Typography>
            </Paper>
          </Box>
        )}

        {/* Confirmation Dialog */}
        <ConfirmDialog
          isOpen={showConfirmDialog}
          onClose={() => setShowConfirmDialog(false)}
          onConfirm={handleConfirmSubmit}
          title="Create Loan"
          message={
            selectedCustomer && loanData.loanAmount
              ? `Are you sure you want to create a loan of ${formatCurrency(Number(loanData.loanAmount))} for ${formatCustomerName(selectedCustomer)}?`
              : 'Are you sure you want to create this loan?'
          }
          confirmText="Create Loan"
          cancelText="Review Again"
          type="info"
          loading={loading}
        />
      </Box>
    </ErrorBoundary>
  )
}