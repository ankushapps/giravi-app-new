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
  Grid
} from '@mui/material'
import { Close as CloseIcon, Info as InfoIcon, TrendingDown as TrendingDownIcon, TrendingUp as TrendingUpIcon } from '@mui/icons-material'
import { paymentService, TransactionInput, PaymentAllocation } from '../../services/paymentService'
import { loanService } from '../../services/loanService'
import { Loan } from '../../types'
import { calculateBalances } from '@/utils/interestCalculationUtil'
import NumberField from '../ui/NumberField'

interface RecordPaymentDialogProps {
  isOpen: boolean
  onClose: () => void
  loanId: string
  onPaymentRecorded: () => void,
  loan: Loan
}

export default function RecordPaymentDialog({
  isOpen,
  onClose,
  loanId,
  loan,
  onPaymentRecorded
}: RecordPaymentDialogProps) {
  const [formData, setFormData] = useState<TransactionInput>({
    transactionType: 'interest payment',
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    paidBy: 'cash',
    note: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [allocation, setAllocation] = useState<PaymentAllocation | null>(null)
  const [success, setSuccess] = useState(false)
  // const [loan, setLoan] = useState<Loan | null>(null)
  const [loanLoading, setLoanLoading] = useState(false)

  // Fetch loan data when dialog opens
  // useEffect(() => {
  //   if (isOpen && loanId) {
  //     fetchLoanData()
  //   }
  // }, [isOpen, loanId])

  // const fetchLoanData = async () => {
  //   try {
  //     setLoanLoading(true)
  //     const response = loan //await loanService.getLoanById(loanId)
  //     if (response.success && response.data) {
  //       setLoan(response.data)
  //     }
  //   } catch (err) {
  //     console.error('Failed to fetch loan data:', err)
  //   } finally {
  //     setLoanLoading(false)
  //   }
  // }

  const handleInputChange = (field: keyof TransactionInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!formData.amount || formData.amount <= 0) {
      setError('Please enter a valid amount')
      return
    }

    if (!formData.date) {
      setError('Please select a date')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await paymentService.recordPayment(loanId, formData)
      
      if (response.success && response.data) {
        setAllocation(response.data.allocation)
        setSuccess(true)
        
        // Call the callback after a short delay to show the allocation
        setTimeout(() => {
          onPaymentRecorded()
          handleClose()
        }, 2000)
      } else {
        setError('Failed to record payment')
      }
    } catch (err) {
      console.error('Failed to record payment:', err)
      setError(err instanceof Error ? err.message : 'Failed to record payment')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setFormData({
        transactionType: 'interest payment',
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        paidBy: 'cash',
        note: ''
      })
      setError(null)
      setAllocation(null)
      setSuccess(false)
      onClose()
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      // maximumFractionDigits: 0
    }).format(amount)
  }

  const balances = calculateBalances(loan)

  // Calculate current interest context
  // const calculateInterestContext = () => {
  //   debugger
  //   if (!loan) return null

  //   const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0)
  //   const perPeriodInterest = (currentPrincipal * loan.interestRate) / 100
    
  //   // Calculate accrued interest
  //   const lastAccrualDate = loan.lastInterestAccrualDate 
  //     ? new Date(loan.lastInterestAccrualDate) 
  //     : new Date(loan.loanDate)
  //   const today = new Date()
  //   const diffMs = today.getTime() - lastAccrualDate.getTime()
  //   const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
  //   let periodsElapsed = 0
  //   let periodText = ''
    
  //   switch (loan.interestCalculationType) {
  //     case 'daywise':
  //       periodsElapsed = diffDays
  //       periodText = `${periodsElapsed} day${periodsElapsed !== 1 ? 's' : ''}`
  //       break
  //     case '15-day wise':
  //       periodsElapsed = Math.floor(diffDays / 15)
  //       periodText = `${periodsElapsed} period${periodsElapsed !== 1 ? 's' : ''} (15 days each)`
  //       break
  //     case 'monthly':
  //       const startYear = lastAccrualDate.getFullYear()
  //       const startMonth = lastAccrualDate.getMonth()
  //       const endYear = today.getFullYear()
  //       const endMonth = today.getMonth()
  //       periodsElapsed = (endYear - startYear) * 12 + (endMonth - startMonth)
  //       periodText = `${periodsElapsed} month${periodsElapsed !== 1 ? 's' : ''}`
  //       break
  //   }
    
  //   const accruedInterest = perPeriodInterest * periodsElapsed
  //   const totalOutstanding = currentPrincipal + (Number(loan.outstandingInterest) || 0) + Number(accruedInterest)
    
  //   return {
  //     currentPrincipal,
  //     perPeriodInterest,
  //     periodsElapsed,
  //     periodText,
  //     accruedInterest,
  //     outstandingInterest: (loan.outstandingInterest || 0) + accruedInterest,
  //     totalOutstanding,
  //     perPeriodDisplay: loan.perPeriodInterestDisplay || `₹${perPeriodInterest.toFixed(2)} per ${
  //       loan.interestCalculationType === 'daywise' ? 'day' : 
  //       loan.interestCalculationType === '15-day wise' ? '15 days' : 'month'
  //     }`
  //   }
  // }

  // // Calculate payment impact preview
  // const calculatePaymentImpact = () => {
  //   if (!loan || !formData.amount || formData.amount <= 0) return null

  //   const context = calculateInterestContext()
  //   if (!context) return null

  //   let newPrincipal = context.currentPrincipal
  //   let principalReduction = 0

  //   // Determine how payment affects principal based on transaction type
  //   if (formData.transactionType === 'principal payment') {
  //     principalReduction = Math.min(formData.amount, context.currentPrincipal)
  //     newPrincipal = context.currentPrincipal - principalReduction
  //   } else if (formData.transactionType === 'top-up') {
  //     newPrincipal = context.currentPrincipal + formData.amount
  //     principalReduction = -formData.amount // Negative means increase
  //   }

  //   // Calculate new per-period interest if principal changed
  //   const oldPerPeriodInterest = context.perPeriodInterest
  //   const newPerPeriodInterest = (newPrincipal * loan.interestRate) / 100
  //   const changeAmount = newPerPeriodInterest - oldPerPeriodInterest
  //   const changePercentage = oldPerPeriodInterest !== 0 
  //     ? (changeAmount / oldPerPeriodInterest) * 100 
  //     : 0

  //   return {
  //     oldPrincipal: context.currentPrincipal,
  //     newPrincipal,
  //     principalReduction,
  //     oldPerPeriodInterest,
  //     newPerPeriodInterest,
  //     changeAmount,
  //     changePercentage,
  //     willChange: Math.abs(changeAmount) > 0.01 // Only show if meaningful change
  //   }
  // }

  // const interestContext = calculateInterestContext()
  // const paymentImpact = calculatePaymentImpact()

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
          <Typography variant="h6">Record Payment</Typography>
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

            {success && allocation && (
              <Alert severity="success">
                Payment recorded successfully!
              </Alert>
            )}

            {/* Current Interest Context Section */}
            {loanLoading ? (
              <Card variant="outlined" sx={{ bgcolor: 'grey.50' }}>
                <CardContent sx={{ textAlign: 'center', py: 3 }}>
                  <CircularProgress size={24} sx={{ mb: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    Loading loan details...
                  </Typography>
                </CardContent>
              </Card>
            ) : balances && (
              <Card variant="outlined" sx={{ bgcolor: 'info.lighter', borderColor: 'info.main' }}>
                <CardContent>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                    <InfoIcon color="info" fontSize="small" />
                    <Typography variant="subtitle2" fontWeight="bold" color="info.dark">
                      Current Loan Status
                    </Typography>
                  </Stack>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Outstanding Principal
                      </Typography>
                      <Typography variant="h6" fontWeight="bold" color="text.primary">
                        {formatCurrency(balances.principalPending)}
                      </Typography>
                    </Grid>
                    
                    {/* <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Interest
                      </Typography>
                      <Typography variant="h6" fontWeight="bold" color="info.dark">
                        {balances.perDayInterest} {`(per ${loan.tenureType})`}
                      </Typography>
                    </Grid> */}
                    
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Outstanding Interest
                      </Typography>
                      <Typography variant="body1" fontWeight="medium" color="warning.dark">
                        {formatCurrency(balances.interestPending)}
                      </Typography>
                      {/* <Typography variant="caption" color="text.secondary">
                        {interestContext.periodText} × {formatCurrency(interestContext.perPeriodInterest)}
                      </Typography> */}
                    </Grid>
                    
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Total Outstanding
                      </Typography>
                      <Typography variant="body1" fontWeight="bold" color="error.main">
                        {formatCurrency(balances.currentPrincipal + balances.interestPending)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Principal + Interest
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            )}

            {/* Transaction Type */}
            <FormControl fullWidth required>
              <InputLabel id="transaction-type-label">Transaction Type</InputLabel>
              <Select
                labelId="transaction-type-label"
                value={formData.transactionType}
                label="Transaction Type"
                onChange={(e) => handleInputChange('transactionType', e.target.value)}
                disabled={loading || success}
              >
                <MenuItem value="interest payment">Interest Payment</MenuItem>
                <MenuItem value="principal payment">Principal Payment</MenuItem>
                <MenuItem value="top-up">Top-Up</MenuItem>
              </Select>
            </FormControl>

            {/* Amount */}
            <NumberField
              fullWidth
              // type="number"
              label="Amount (₹)"
              required
              value={formData.amount || ''}
              onChange={(e) => handleInputChange('amount', parseFloat(e.target.value))}
              disabled={loading || success}
              inputProps={{
                min: 0.01,
                step: 0.01
              }}
              placeholder="Enter payment amount"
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
              placeholder="Add any additional notes..."
            />

            {/* Payment Impact Preview */}
            {/* {paymentImpact && paymentImpact.willChange && !success && (
              <Card 
                variant="outlined" 
                sx={{ 
                  bgcolor: paymentImpact.changeAmount < 0 ? 'success.lighter' : 'warning.lighter',
                  borderColor: paymentImpact.changeAmount < 0 ? 'success.main' : 'warning.main'
                }}
              >
                <CardContent>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                    {paymentImpact.changeAmount < 0 ? (
                      <TrendingDownIcon color="success" fontSize="small" />
                    ) : (
                      <TrendingUpIcon color="warning" fontSize="small" />
                    )}
                    <Typography 
                      variant="subtitle2" 
                      fontWeight="bold" 
                      color={paymentImpact.changeAmount < 0 ? 'success.dark' : 'warning.dark'}
                    >
                      Payment Impact Preview
                    </Typography>
                  </Stack>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" color="text.secondary">
                          Principal Change:
                        </Typography>
                        <Typography variant="body1" fontWeight="medium">
                          {formatCurrency(paymentImpact.oldPrincipal)} → {formatCurrency(paymentImpact.newPrincipal)}
                        </Typography>
                      </Stack>
                    </Grid>
                    
                    <Grid item xs={12}>
                      <Divider />
                    </Grid>
                    
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary" fontWeight="bold" display="block" gutterBottom>
                        Per-Period Interest Impact:
                      </Typography>
                      
                      <Stack spacing={1}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            Current:
                          </Typography>
                          <Typography variant="body1" fontWeight="medium">
                            {formatCurrency(paymentImpact.oldPerPeriodInterest)}
                          </Typography>
                        </Stack>
                        
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            After Payment:
                          </Typography>
                          <Typography 
                            variant="body1" 
                            fontWeight="bold"
                            color={paymentImpact.changeAmount < 0 ? 'success.main' : 'warning.main'}
                          >
                            {formatCurrency(paymentImpact.newPerPeriodInterest)}
                          </Typography>
                        </Stack>
                        
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            Change:
                          </Typography>
                          <Typography 
                            variant="body1" 
                            fontWeight="bold"
                            color={paymentImpact.changeAmount < 0 ? 'success.main' : 'warning.main'}
                          >
                            {paymentImpact.changeAmount < 0 ? '' : '+'}{formatCurrency(paymentImpact.changeAmount)}
                            {' '}
                            ({paymentImpact.changePercentage > 0 ? '+' : ''}{paymentImpact.changePercentage.toFixed(1)}%)
                          </Typography>
                        </Stack>
                      </Stack>
                    </Grid>
                  </Grid>
                  
                  <Alert 
                    severity={paymentImpact.changeAmount < 0 ? 'success' : 'info'} 
                    sx={{ mt: 2 }}
                  >
                    <Typography variant="caption">
                      {paymentImpact.changeAmount < 0 
                        ? `Your per-period interest will decrease by ${formatCurrency(Math.abs(paymentImpact.changeAmount))}, saving you money on future interest.`
                        : `Your per-period interest will increase by ${formatCurrency(paymentImpact.changeAmount)} due to the top-up.`
                      }
                    </Typography>
                  </Alert>
                </CardContent>
              </Card>
            )} */}

            {/* Payment Allocation Result */}
            {allocation && (
              <Card variant="outlined" sx={{ bgcolor: 'success.lighter' }}>
                <CardContent>
                  <Typography variant="subtitle2" gutterBottom fontWeight="bold">
                    Payment Allocation
                  </Typography>
                  <Divider sx={{ my: 1 }} />
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Total Amount:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {formatCurrency(allocation.totalAmount)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Installments Paid:
                      </Typography>
                      <Typography variant="body2" fontWeight="medium">
                        {allocation.allocations.filter(a => a.isFullyPaid).length}
                      </Typography>
                    </Box>
                    {allocation.remainingAmount > 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">
                          Remaining Amount:
                        </Typography>
                        <Typography variant="body2" fontWeight="medium" color="warning.main">
                          {formatCurrency(allocation.remainingAmount)}
                        </Typography>
                      </Box>
                    )}
                    
                    {allocation.allocations.length > 0 && (
                      <>
                        <Divider sx={{ my: 1 }} />
                        <Typography variant="caption" color="text.secondary" fontWeight="bold">
                          Allocation Details:
                        </Typography>
                        {allocation.allocations.map((alloc, index) => (
                          <Box key={index} sx={{ pl: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                              Installment #{alloc.installmentIndex + 1}:
                            </Typography>
                            <Stack direction="row" spacing={2} sx={{ pl: 1 }}>
                              <Typography variant="caption">
                                Principal: {formatCurrency(alloc.principalPaid)}
                              </Typography>
                              <Typography variant="caption">
                                Interest: {`${formatCurrency(alloc.interestPaid)} (per ${loan.interestCalculationType})`}
                              </Typography>
                              {alloc.isFullyPaid && (
                                <Typography variant="caption" color="success.main" fontWeight="bold">
                                  ✓ Paid
                                </Typography>
                              )}
                            </Stack>
                          </Box>
                        ))}
                      </>
                    )}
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
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : null}
            >
              {loading ? 'Recording...' : 'Record Payment'}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  )
}
