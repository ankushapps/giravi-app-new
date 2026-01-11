import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  IconButton,
  Typography,
  Alert,
  CircularProgress,
  Stack,
  Divider,
  Card,
  CardContent,
  Step,
  Stepper,
  StepLabel
} from '@mui/material'
import { Close as CloseIcon, Warning as WarningIcon } from '@mui/icons-material'
import { paymentService, ClosureDetails, TransactionInput } from '../../services/paymentService'
import NumberField from '../ui/NumberField'

interface LoanClosureDialogProps {
  isOpen: boolean
  onClose: () => void
  loanId: string
  onLoanClosed: () => void
}

export default function LoanClosureDialog({
  isOpen,
  onClose,
  loanId,
  onLoanClosed
}: LoanClosureDialogProps) {
  const [activeStep, setActiveStep] = useState(0)
  const [closureDetails, setClosureDetails] = useState<ClosureDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const [formData, setFormData] = useState<TransactionInput>({
    transactionType: 'closure',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    paidBy: 'cash',
    note: ''
  })

  const steps = ['Review Closure Amount', 'Record Payment', 'Confirmation']

  useEffect(() => {
    if (isOpen) {
      fetchClosureDetails()
    }
  }, [isOpen, loanId])

  const fetchClosureDetails = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await paymentService.getClosureDetails(loanId)
      
      if (response.success && response.data) {
        setClosureDetails(response.data)
        setFormData(prev => ({
          ...prev,
          amount: response.data.totalClosureAmount
        }))
      } else {
        setError('Failed to fetch closure details')
      }
    } catch (err) {
      console.error('Failed to fetch closure details:', err)
      setError(err instanceof Error ? err.message : 'Failed to fetch closure details')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: keyof TransactionInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleNext = () => {
    if (activeStep === 0) {
      // Validate closure amount matches
      if (!closureDetails) {
        setError('Closure details not loaded')
        return
      }
      setActiveStep(1)
    } else if (activeStep === 1) {
      // Validate payment form
      if (!formData.amount || formData.amount <= 0) {
        setError('Please enter a valid amount')
        return
      }
      if (!formData.date) {
        setError('Please select a date')
        return
      }
      if (closureDetails && Math.abs(formData.amount - closureDetails.totalClosureAmount) > 0.01) {
        setError(`Payment amount must match closure amount: ${formatCurrency(closureDetails.totalClosureAmount)}`)
        return
      }
      setActiveStep(2)
    }
  }

  const handleBack = () => {
    setActiveStep(prev => prev - 1)
    setError(null)
  }

  const handleSubmit = async () => {
    if (!closureDetails) {
      setError('Closure details not loaded')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await paymentService.closeLoan(loanId, {
        amount: formData.amount,
        transaction: formData
      })
      
      if (response.success) {
        setSuccess(true)
        
        // Call the callback after a short delay
        setTimeout(() => {
          onLoanClosed()
          handleClose()
        }, 2000)
      } else {
        setError('Failed to close loan')
      }
    } catch (err) {
      console.error('Failed to close loan:', err)
      setError(err instanceof Error ? err.message : 'Failed to close loan')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setActiveStep(0)
      setClosureDetails(null)
      setFormData({
        transactionType: 'closure',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        paidBy: 'cash',
        note: ''
      })
      setError(null)
      setSuccess(false)
      onClose()
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Stack spacing={3}>
            {loading && !closureDetails ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <CircularProgress sx={{ mb: 2 }} />
                <Typography color="text.secondary">Loading closure details...</Typography>
              </Box>
            ) : closureDetails ? (
              <>
                <Alert severity="info" icon={<WarningIcon />}>
                  This action will permanently close the loan. Please review the closure amount carefully.
                </Alert>

                <Card variant="outlined" sx={{ bgcolor: 'background.default' }}>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom fontWeight="bold" color="primary">
                      Closure Amount Breakdown
                    </Typography>
                    <Divider sx={{ my: 2 }} />
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Principal Outstanding:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(closureDetails.principalOutstanding)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Interest Outstanding:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(closureDetails.interestOutstanding)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Accrued Interest:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(closureDetails.accruedInterest)}
                        </Typography>
                      </Box>
                      <Divider />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="h6" color="primary">
                          Total Closure Amount:
                        </Typography>
                        <Typography variant="h6" color="primary" fontWeight="bold">
                          {formatCurrency(closureDetails.totalClosureAmount)}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>

                <Typography variant="body2" color="text.secondary">
                  Click "Next" to proceed with recording the closure payment.
                </Typography>
              </>
            ) : null}
          </Stack>
        )

      case 1:
        return (
          <Stack spacing={3}>
            <Alert severity="warning">
              Please record the closure payment. The amount must match the total closure amount.
            </Alert>

            {/* Amount (Read-only) */}
            <NumberField
              fullWidth
              // type="number"
              label="Closure Amount (₹)"
              required
              value={formData.amount || ''}
              disabled
              InputProps={{
                readOnly: true
              }}
              helperText="This amount is calculated based on outstanding balances"
            />

            {/* Date */}
            <TextField
              fullWidth
              type="date"
              label="Payment Date"
              required
              value={formData.date}
              onChange={(e) => handleInputChange('date', e.target.value)}
              disabled={loading || success}
              InputLabelProps={{
                shrink: true
              }}
            />

            {/* Payment Method */}
            <FormControl fullWidth required>
              <InputLabel id="payment-method-label">Payment Method</InputLabel>
              <Select
                labelId="payment-method-label"
                value={formData.paidBy}
                label="Payment Method"
                onChange={(e) => handleInputChange('paidBy', e.target.value)}
                disabled={loading || success}
              >
                <MenuItem value="cash">Cash</MenuItem>
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="card">Card</MenuItem>
                <MenuItem value="bank transfer">Bank Transfer</MenuItem>
              </Select>
            </FormControl>

            {/* Note */}
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Note (Optional)"
              value={formData.note}
              onChange={(e) => handleInputChange('note', e.target.value)}
              disabled={loading || success}
              placeholder="Add any additional notes about the closure..."
            />
          </Stack>
        )

      case 2:
        return (
          <Stack spacing={3}>
            {success ? (
              <Alert severity="success">
                Loan closed successfully! Redirecting...
              </Alert>
            ) : (
              <>
                <Alert severity="warning" icon={<WarningIcon />}>
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                    Confirm Loan Closure
                  </Typography>
                  <Typography variant="body2">
                    You are about to close this loan. This action cannot be undone.
                  </Typography>
                </Alert>

                <Card variant="outlined" sx={{ bgcolor: 'background.default' }}>
                  <CardContent>
                    <Typography variant="subtitle2" gutterBottom fontWeight="bold">
                      Closure Summary
                    </Typography>
                    <Divider sx={{ my: 2 }} />
                    <Stack spacing={1.5}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Closure Amount:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(formData.amount)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Payment Date:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {new Date(formData.date).toLocaleDateString('en-IN')}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Payment Method:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium" sx={{ textTransform: 'capitalize' }}>
                          {formData.paidBy}
                        </Typography>
                      </Box>
                      {formData.note && (
                        <Box>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Note:
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {formData.note}
                          </Typography>
                        </Box>
                      )}
                    </Stack>
                  </CardContent>
                </Card>

                <Typography variant="body2" color="text.secondary">
                  Click "Close Loan" to confirm and complete the closure process.
                </Typography>
              </>
            )}
          </Stack>
        )

      default:
        return null
    }
  }

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Close Loan</Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            sx={{ color: 'text.secondary' }}
            disabled={loading}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={4}>
          {/* Stepper */}
          <Stepper activeStep={activeStep} alternativeLabel>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Error Alert */}
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Step Content */}
          {renderStepContent()}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button
          onClick={handleClose}
          disabled={loading}
          variant="outlined"
        >
          {success ? 'Close' : 'Cancel'}
        </Button>
        {!success && (
          <>
            {activeStep > 0 && (
              <Button
                onClick={handleBack}
                disabled={loading}
              >
                Back
              </Button>
            )}
            {activeStep < steps.length - 1 ? (
              <Button
                onClick={handleNext}
                variant="contained"
                disabled={loading || !closureDetails}
              >
                Next
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                variant="contained"
                color="error"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
              >
                {loading ? 'Closing...' : 'Close Loan'}
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  )
}
