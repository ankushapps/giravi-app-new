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
  CardContent
} from '@mui/material'
import { Close as CloseIcon, Info as InfoIcon } from '@mui/icons-material'
import { paymentService, TopUpInput, TransactionInput, PaymentSchedule } from '../../services/paymentService'
import NumberField from '../ui/NumberField'

interface TopUpDialogProps {
  isOpen: boolean
  onClose: () => void
  loanId: string
  currentPrincipal: number
  onTopUpProcessed: () => void
}

export default function TopUpDialog({
  isOpen,
  onClose,
  loanId,
  currentPrincipal,
  onTopUpProcessed
}: TopUpDialogProps) {
  const [topUpAmount, setTopUpAmount] = useState<number>(0)
  const [formData, setFormData] = useState<TransactionInput>({
    transactionType: 'top-up',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    paidBy: 'cash',
    note: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [newSchedule, setNewSchedule] = useState<PaymentSchedule | null>(null)

  // Update transaction amount when top-up amount changes
  useEffect(() => {
    setFormData(prev => ({ ...prev, amount: topUpAmount }))
  }, [topUpAmount])

  const handleInputChange = (field: keyof TransactionInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleTopUpAmountChange = (value: number) => {
    setTopUpAmount(value)
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!topUpAmount || topUpAmount <= 0) {
      setError('Please enter a valid top-up amount')
      return
    }

    if (!formData.date) {
      setError('Please select a date')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const topUpInput: TopUpInput = {
        amount: topUpAmount,
        transaction: formData
      }

      const response = await paymentService.processTopUp(loanId, topUpInput)
      
      if (response.success && response.data) {
        setNewSchedule(response.data.newSchedule)
        setSuccess(true)
        
        // Call the callback after a short delay to show the result
        setTimeout(() => {
          onTopUpProcessed()
          handleClose()
        }, 2000)
      } else {
        setError('Failed to process top-up')
      }
    } catch (err) {
      console.error('Failed to process top-up:', err)
      setError(err instanceof Error ? err.message : 'Failed to process top-up')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setTopUpAmount(0)
      setFormData({
        transactionType: 'top-up',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        paidBy: 'cash',
        note: ''
      })
      setError(null)
      setSuccess(false)
      setNewSchedule(null)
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

  const newPrincipal = currentPrincipal + topUpAmount

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">Top-Up Loan</Typography>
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

      <form onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={3}>
            {error && (
              <Alert severity="error" onClose={() => setError(null)}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success">
                Top-up processed successfully! Payment schedule has been regenerated.
              </Alert>
            )}

            <Alert severity="info" icon={<InfoIcon />}>
              A top-up adds additional funds to your existing loan. The payment schedule will be regenerated with the new principal amount.
            </Alert>

            {/* Top-Up Amount */}
            <NumberField
              fullWidth
              // type="number"
              label="Top-Up Amount (₹)"
              required
              value={topUpAmount || ''}
              onChange={(e) => handleTopUpAmountChange(parseFloat(e.target.value))}
              disabled={loading || success}
              inputProps={{
                min: 0.01,
                step: 0.01
              }}
              placeholder="Enter top-up amount"
              helperText="Enter the additional amount to add to the loan"
            />

            {/* Display New Principal Amount */}
            {topUpAmount > 0 && (
              <Card variant="outlined" sx={{ bgcolor: 'primary.lighter' }}>
                <CardContent>
                  <Typography variant="subtitle2" gutterBottom fontWeight="bold" color="primary">
                    Principal Amount Summary
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  <Stack spacing={1.5}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Current Principal:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {formatCurrency(currentPrincipal)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Top-Up Amount:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium" color="success.main">
                        + {formatCurrency(topUpAmount)}
                      </Typography>
                    </Box>
                    <Divider />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="subtitle2" color="primary">
                        New Principal:
                      </Typography>
                      <Typography variant="subtitle2" color="primary" fontWeight="bold">
                        {formatCurrency(newPrincipal)}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            )}

            {/* Date */}
            <TextField
              fullWidth
              type="date"
              label="Transaction Date"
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
              placeholder="Add any additional notes about the top-up..."
            />

            {/* Impact on Payment Schedule */}
            {topUpAmount > 0 && !success && (
              <Alert severity="warning">
                <Typography variant="body2" fontWeight="bold" gutterBottom>
                  Impact on Payment Schedule:
                </Typography>
                <Typography variant="body2">
                  • The payment schedule will be regenerated with the new principal amount
                </Typography>
                <Typography variant="body2">
                  • Remaining installments will be recalculated
                </Typography>
                <Typography variant="body2">
                  • Previous payment history will be preserved
                </Typography>
              </Alert>
            )}

            {/* New Schedule Info */}
            {success && newSchedule && (
              <Card variant="outlined" sx={{ bgcolor: 'success.lighter' }}>
                <CardContent>
                  <Typography variant="subtitle2" gutterBottom fontWeight="bold" color="success.main">
                    New Payment Schedule Generated
                  </Typography>
                  <Divider sx={{ my: 1.5 }} />
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Schedule Version:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        v{newSchedule.version}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Total Principal:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {formatCurrency(newSchedule.totalPrincipal)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Total Interest:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {formatCurrency(newSchedule.totalInterest)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Number of Installments:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {newSchedule.schedule.length}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            )}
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
            <Button
              type="submit"
              variant="contained"
              disabled={loading || topUpAmount <= 0}
              startIcon={loading ? <CircularProgress size={20} /> : null}
            >
              {loading ? 'Processing...' : 'Process Top-Up'}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}
