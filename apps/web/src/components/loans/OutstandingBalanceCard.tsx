import React from 'react'
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Stack,
  Divider,
  LinearProgress
} from '@mui/material'
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  AccountBalance as BalanceIcon
} from '@mui/icons-material'
import { PaymentSchedule } from '../../services/paymentService'
import { Loan } from '../../types'

interface OutstandingBalanceCardProps {
  loan: Loan
  paymentSchedule: PaymentSchedule | null
  loading?: boolean
}

export default function OutstandingBalanceCard({
  loan,
  paymentSchedule,
  loading = false
}: OutstandingBalanceCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)
  }

  // Calculate per-period interest for current principal
  const calculateCurrentPerPeriodInterest = (principal: number): string => {
    const perPeriodAmount = (principal * loan.interestRate) / 100
    
    let periodText: string
    switch (loan.interestCalculationType) {
      case 'daywise':
        periodText = '/ day'
        break
      case '15-day wise':
        periodText = '/ 15 days'
        break
      case 'monthly':
        periodText = '/month'
        break
      default:
        periodText = 'per period'
    }
    
    return `${formatCurrency(perPeriodAmount)} ${periodText}`
  }

  // Calculate total interest for full tenure
  const calculateTotalInterestForTenure = (): number => {
    const perPeriodAmount = (loan.loanAmount * loan.interestRate) / 100
    
    let numberOfPeriods: number
    switch (loan.interestCalculationType) {
      case 'daywise':
        numberOfPeriods = loan.tenureType === 'days' ? loan.tenure : loan.tenure * 30
        break
      case '15-day wise':
        const daysTotal = loan.tenureType === 'days' ? loan.tenure : loan.tenure * 30
        numberOfPeriods = Math.ceil(daysTotal / 15)
        break
      case 'monthly':
        numberOfPeriods = loan.tenureType === 'months' ? loan.tenure : Math.ceil(loan.tenure / 30)
        break
      default:
        numberOfPeriods = 1
    }
    
    return perPeriodAmount * numberOfPeriods
  }

  // Calculate outstanding balances from transactions
  const calculateBalances = () => {
    if (!loan.transactions || loan.transactions.length === 0) {
      // Calculate expected interest for full tenure
      const expectedInterest = calculateTotalInterestForTenure()
      
      return {
        principalOutstanding: loan.loanAmount,
        interestOutstanding: expectedInterest,
        totalOutstanding: loan.loanAmount + expectedInterest,
        principalPaid: 0,
        interestPaid: 0,
        totalPaid: 0
      }
    }

    let principalPaid = 0
    let interestPaid = 0
    let currentPrincipal = loan.loanAmount

    // Process transactions in order
    loan.transactions.forEach(transaction => {
      const transactionType = (transaction as any).transactionType || transaction.transactionType

      if (transactionType === 'loan creation') {
        // Initial loan amount
        currentPrincipal = transaction.amount
      } else if (transactionType === 'top-up') {
        // Top-up increases principal
        currentPrincipal += transaction.amount
      } else if (transactionType === 'principal payment' || transactionType === 'interest payment') {
        // Check if transaction has allocation data
        // const allocation = (transaction as any).allocation
        // if (allocation) {
        //   principalPaid += allocation.principalAllocated || 0
        //   interestPaid += allocation.interestAllocated || 0
        // } else {
          // Fallback: treat as interest payment if type is interest payment
          if (transactionType === 'interest payment') {
            interestPaid += transaction.amount
          } else {
            principalPaid += transaction.amount
          }
        //}
      } else if (transactionType === 'closure') {
        // Closure transaction
        const allocation = (transaction as any).allocation
        if (allocation) {
          principalPaid += allocation.principalAllocated || 0
          interestPaid += allocation.interestAllocated || 0
        }
      }
    })

    const principalOutstanding = currentPrincipal - principalPaid
    const expectedInterest = calculateTotalInterestForTenure()
    const interestOutstanding = Math.max(0, expectedInterest - interestPaid)
    const totalOutstanding = principalOutstanding + interestOutstanding
    const totalPaid = principalPaid + interestPaid

    return {
      principalOutstanding,
      interestOutstanding,
      totalOutstanding,
      principalPaid,
      interestPaid,
      totalPaid
    }
  }

  const balances = calculateBalances()
  const totalInterestForTenure = calculateTotalInterestForTenure()
  const currentPrincipal = loan.loanAmount - balances.principalPaid
  const currentPerPeriodInterest = calculateCurrentPerPeriodInterest(currentPrincipal)
  const expectedPerPeriodInterest = calculateCurrentPerPeriodInterest(loan.loanAmount)

  // Calculate progress percentage
  const totalLoanAmount = paymentSchedule?.totalAmount || loan.loanAmount
  const progressPercentage = totalLoanAmount > 0 
    ? (balances.totalPaid / totalLoanAmount) * 100 
    : 0

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Outstanding Balance</Typography>
          <Box sx={{ py: 4 }}>
            <LinearProgress />
          </Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          {/* Header */}
          <Box>
            <Typography variant="h6" gutterBottom>Loan Summary</Typography>
            <Typography variant="body2" color="text.secondary">
              Expected, Paid, and Pending breakdown with per-period interest
            </Typography>
          </Box>

          {/* Progress Bar */}
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Payment Progress
              </Typography>
              <Typography variant="body2" fontWeight="medium">
                {progressPercentage.toFixed(1)}%
              </Typography>
            </Stack>
            <LinearProgress 
              variant="determinate" 
              value={progressPercentage} 
              sx={{ 
                height: 8, 
                borderRadius: 1,
                bgcolor: 'grey.200',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 1,
                  bgcolor: progressPercentage === 100 ? 'success.main' : 'primary.main'
                }
              }}
            />
          </Box>

          <Divider />

          {/* Expected Section */}
          <Box>
            <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
              Expected (Full Tenure)
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'primary.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'primary.light'
                  }}
                >
                  <Typography variant="caption" color="text.secondary" gutterBottom>
                    Principal
                  </Typography>
                  <Typography variant="h6" color="primary.main" fontWeight="bold">
                    {formatCurrency(loan.loanAmount)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'primary.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'primary.light'
                  }}
                >
                  <Typography variant="caption" color="text.secondary" gutterBottom>
                    Total Interest
                  </Typography>
                  <Typography variant="h6" color="primary.main" fontWeight="bold">
                    {formatCurrency(totalInterestForTenure)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    for {loan.tenure} {loan.tenureType}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'primary.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'primary.light'
                  }}
                >
                  <Typography variant="caption" color="text.secondary" gutterBottom>
                    Interest
                  </Typography>
                  <Typography variant="body1" color="primary.main" fontWeight="bold">
                    {expectedPerPeriodInterest}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Paid Section */}
          <Box>
            <Typography variant="subtitle1" fontWeight="bold" color="success.main" gutterBottom>
              Paid to Date
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'success.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'success.light'
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <TrendingDownIcon sx={{ fontSize: 18, color: 'success.main' }} />
                    <Typography variant="caption" color="text.secondary">
                      Principal Paid
                    </Typography>
                  </Stack>
                  <Typography variant="h6" color="success.main" fontWeight="bold">
                    {formatCurrency(balances.principalPaid)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'success.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'success.light'
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <TrendingDownIcon sx={{ fontSize: 18, color: 'success.main' }} />
                    <Typography variant="caption" color="text.secondary">
                      Interest Paid
                    </Typography>
                  </Stack>
                  <Typography variant="h6" color="success.main" fontWeight="bold">
                    {formatCurrency(balances.interestPaid)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'success.lighter', 
                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: 'success.main'
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <BalanceIcon sx={{ fontSize: 18, color: 'success.main' }} />
                    <Typography variant="caption" color="text.secondary" fontWeight="medium">
                      Total Paid
                    </Typography>
                  </Stack>
                  <Typography variant="h5" color="success.main" fontWeight="bold">
                    {formatCurrency(balances.totalPaid)}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>

          <Divider />

          {/* Pending Section */}
          <Box>
            <Typography variant="subtitle1" fontWeight="bold" color="error.main" gutterBottom>
              Pending
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'error.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'error.light'
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <TrendingUpIcon sx={{ fontSize: 18, color: 'error.main' }} />
                    <Typography variant="caption" color="text.secondary">
                      Outstanding Principal
                    </Typography>
                  </Stack>
                  <Typography variant="h6" color="error.main" fontWeight="bold">
                    {formatCurrency(balances.principalOutstanding)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'warning.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'warning.light'
                  }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <TrendingUpIcon sx={{ fontSize: 18, color: 'warning.main' }} />
                    <Typography variant="caption" color="text.secondary">
                      Accrued Interest
                    </Typography>
                  </Stack>
                  <Typography variant="h6" color="warning.main" fontWeight="bold">
                    {formatCurrency(balances.interestOutstanding)}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box 
                  sx={{ 
                    p: 2, 
                    bgcolor: 'error.lighter', 
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'error.light'
                  }}
                >
                  <Typography variant="caption" color="text.secondary" gutterBottom>
                    Current Per-Period Interest
                  </Typography>
                  <Typography variant="body1" color="error.main" fontWeight="bold">
                    {currentPerPeriodInterest}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    on {formatCurrency(currentPrincipal)}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
            <Box sx={{ mt: 2 }}>
              <Box 
                sx={{ 
                  p: 2, 
                  bgcolor: 'error.lighter', 
                  borderRadius: 2,
                  border: '2px solid',
                  borderColor: 'error.main'
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <BalanceIcon sx={{ fontSize: 20, color: 'error.main' }} />
                  <Typography variant="body2" color="text.secondary" fontWeight="medium">
                    Total Outstanding
                  </Typography>
                </Stack>
                <Typography variant="h4" color="error.main" fontWeight="bold">
                  {formatCurrency(balances.totalOutstanding)}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Summary */}
          {/* <Box sx={{ bgcolor: 'grey.50', p: 2, borderRadius: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  Total Loan Amount
                </Typography>
                <Typography variant="body1" fontWeight="medium">
                  {formatCurrency(totalLoanAmount)}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="body2" color="text.secondary">
                  Loan Status
                </Typography>
                <Typography 
                  variant="body1" 
                  fontWeight="medium"
                  sx={{ 
                    textTransform: 'capitalize',
                    color: loan.status === 'closed' ? 'success.main' : 
                           loan.status === 'defaulted' ? 'error.main' : 
                           'primary.main'
                  }}
                >
                  {loan.status || 'Active'}
                </Typography>
              </Grid>
            </Grid>
          </Box> */}
        </Stack>
      </CardContent>
    </Card>
  )
}
