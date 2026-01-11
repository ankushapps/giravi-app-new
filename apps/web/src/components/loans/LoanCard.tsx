import React, { useState, useEffect } from 'react'
import { Card, CardActionArea, CardContent, Typography, Chip, Stack, Box, Avatar } from '@mui/material'
import { CreditCard as CreditCardIcon, CalendarMonth, Percent, Schedule } from '@mui/icons-material'
import { Loan } from '../../types'
import { paymentService, OverduePayment } from '../../services/paymentService'
import OverduePaymentsBadge from './OverduePaymentsBadge'

interface LoanCardProps {
  loan: Loan
  onClick?: (loan: Loan) => void
}

/**
 * LoanCard component displays loan information in a card format
 * Shows loan amount, customer info, interest rate, tenure, and status
 */
export default function LoanCard({ loan, onClick }: LoanCardProps) {
  const [overduePayments, setOverduePayments] = useState<OverduePayment[]>([])
  const [loadingOverdue, setLoadingOverdue] = useState(false)

  useEffect(() => {
    // Only fetch overdue payments for active loans
    if (loan.status === 'active') {
      // fetchOverduePayments()
    }
  }, [loan.id, loan.status])

  const fetchOverduePayments = async () => {
    try {
      setLoadingOverdue(true)
      const response = await paymentService.getOverduePayments(loan.id)
      if (response.success && response.data) {
        setOverduePayments(response.data.overdueInstallments)
      }
    } catch (err) {
      console.error('Failed to fetch overdue payments:', err)
      // Silently fail - don't show error for overdue payments
    } finally {
      setLoadingOverdue(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatPerPeriodInterest = () => {
    if (loan.perPeriodInterest !== undefined && loan.perPeriodInterest !== null) {
      // Use the short format from backend if available
      if (loan.perPeriodInterestDisplay) {
        // Extract short format from display text (e.g., "₹50.00 per day" -> "₹50/day")
        const amount = Math.round(loan.perPeriodInterest)
        let period = ''
        switch (loan.interestCalculationType) {
          case 'daywise':
            period = '/day'
            break
          case '15-day wise':
            period = '/15 days'
            break
          case 'monthly':
            period = '/month'
            break
        }
        return `₹${amount.toLocaleString('en-IN')}${period}`
      }
    }
    return null
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusColor = (status?: string): 'success' | 'default' | 'error' | 'warning' => {
    switch (status) {
      case 'active':
        return 'success'
      case 'closed':
        return 'default'
      case 'defaulted':
        return 'error'
      default:
        return 'warning'
    }
  }

  const getStatusLabel = (status?: string): string => {
    switch (status) {
      case 'active':
        return 'Active'
      case 'closed':
        return 'Closed'
      case 'defaulted':
        return 'Defaulted'
      default:
        return 'Unknown'
    }
  }

  const handleClick = () => {
    if (onClick) {
      onClick(loan)
    }
  }

  const totalOverdueAmount = overduePayments?.reduce((sum, payment) => sum + payment.totalAmount, 0)

  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea onClick={handleClick} sx={{ height: '100%' }}>
        <CardContent>
          {/* Header with amount and status */}
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0, flexGrow: 1 }}>
              <Avatar sx={{ bgcolor: 'primary.light' }}>
                <CreditCardIcon />
              </Avatar>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography variant="h6" noWrap>
                  {formatCurrency(loan.loanAmount)}
                </Typography>
                {formatPerPeriodInterest() && (
                  <Typography variant="body2" color="primary.main" fontWeight="medium" noWrap>
                    {formatPerPeriodInterest()}
                  </Typography>
                )}
                {!formatPerPeriodInterest() && (
                  <Typography variant="body2" color="text.secondary" noWrap>
                    Loan ID: {loan.id.slice(0, 8)}...
                  </Typography>
                )}
              </Box>
            </Stack>
            <Chip 
              label={getStatusLabel(loan.status)} 
              color={getStatusColor(loan.status)} 
              size="small"
              sx={{ 
                fontWeight: 'bold',
                minWidth: 80
              }}
            />
          </Stack>

          {/* Overdue Payments Badge */}
          {!loadingOverdue && overduePayments.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <OverduePaymentsBadge
                overdueCount={overduePayments.length}
                totalOverdueAmount={totalOverdueAmount}
                size="small"
              />
            </Box>
          )}

          {/* Loan details */}
          <Stack spacing={1.5}>
            {/* Customer info */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Customer:
              </Typography>
              <Typography variant="body2" fontWeight="medium" noWrap sx={{ ml: 2 }}>
                {loan.customer ? 
                  `${loan.customer.firstName} ${loan.customer.lastName}` : 
                  loan.customerId.slice(0, 8) + '...'
                }
              </Typography>
            </Stack>

            {/* Interest rate with calculation type */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Percent sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Interest Rate:
                </Typography>
              </Stack>
              <Typography variant="body2" fontWeight="medium" sx={{ textTransform: 'capitalize' }}>
                {loan.interestRate}% ({loan.interestCalculationType})
              </Typography>
            </Stack>

            {/* Tenure */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={0.5} alignItems="center">
                <Schedule sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Tenure:
                </Typography>
              </Stack>
              <Typography variant="body2" fontWeight="medium">
                {loan.tenure} {loan.tenureType}
              </Typography>
            </Stack>

            {/* Loan date */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={0.5} alignItems="center">
                <CalendarMonth sx={{ fontSize: 14, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  Loan Date:
                </Typography>
              </Stack>
              <Typography variant="body2" fontWeight="medium">
                {formatDate(loan.loanDate)}
              </Typography>
            </Stack>

            {/* Items count */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Items:
              </Typography>
              <Typography variant="body2" fontWeight="medium">
                {loan.items.length} item{loan.items.length !== 1 ? 's' : ''}
              </Typography>
            </Stack>
          </Stack>

          {/* Footer with additional info */}
          <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="caption" color="text.secondary">
                Interest Type: {loan.interestType}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Created: {formatDate(loan.createdAt)}
              </Typography>
            </Stack>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}