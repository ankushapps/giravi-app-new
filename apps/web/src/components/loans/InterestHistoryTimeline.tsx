import React from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Chip,
  Divider,
  Alert
} from '@mui/material'
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Remove as RemoveIcon,
  AddCircle as AddCircleIcon,
  Payment as PaymentIcon,
  AccountBalance as AccountBalanceIcon,
  Timeline as TimelineIcon
} from '@mui/icons-material'
import { InterestHistoryEntry } from '../../types'

interface InterestHistoryTimelineProps {
  history: InterestHistoryEntry[]
}

const InterestHistoryTimeline: React.FC<InterestHistoryTimelineProps> = ({ history }) => {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'loan_creation':
        return <AddCircleIcon sx={{ color: 'primary.main' }} />
      case 'principal_payment':
        return <PaymentIcon sx={{ color: 'success.main' }} />
      case 'interest_payment':
        return <AccountBalanceIcon sx={{ color: 'info.main' }} />
      case 'top_up':
        return <TrendingUpIcon sx={{ color: 'warning.main' }} />
      case 'accrual':
        return <TimelineIcon sx={{ color: 'secondary.main' }} />
      default:
        return <RemoveIcon />
    }
  }

  const getEventLabel = (eventType: string) => {
    switch (eventType) {
      case 'loan_creation':
        return 'Loan Created'
      case 'principal_payment':
        return 'Principal Payment'
      case 'interest_payment':
        return 'Interest Payment'
      case 'top_up':
        return 'Top-Up'
      case 'accrual':
        return 'Interest Accrual'
      default:
        return eventType
    }
  }

  const getEventColor = (eventType: string) => {
    switch (eventType) {
      case 'loan_creation':
        return 'primary'
      case 'principal_payment':
        return 'success'
      case 'interest_payment':
        return 'info'
      case 'top_up':
        return 'warning'
      case 'accrual':
        return 'secondary'
      default:
        return 'default'
    }
  }

  const calculatePercentageChange = (current: number, previous: number): number => {
    if (previous === 0) return 0
    return ((current - previous) / previous) * 100
  }

  // Sort history by date (most recent first)
  const sortedHistory = [...history].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  if (!history || history.length === 0) {
    return (
      <Alert severity="info">
        No interest history available yet. History will be recorded as payments and changes occur.
      </Alert>
    )
  }

  return (
    <Box>
      <Stack spacing={2}>
        {sortedHistory.map((entry, index) => {
          const previousEntry = sortedHistory[index + 1]
          const hasChange = previousEntry && entry.perPeriodInterest !== previousEntry.perPeriodInterest
          const percentageChange = previousEntry 
            ? calculatePercentageChange(entry.perPeriodInterest, previousEntry.perPeriodInterest)
            : 0

          return (
            <Card 
              key={index}
              variant="outlined"
              sx={{
                position: 'relative',
                borderLeft: hasChange ? 4 : 1,
                borderColor: hasChange 
                  ? (percentageChange > 0 ? 'warning.main' : 'success.main')
                  : 'divider',
                bgcolor: hasChange ? 'action.hover' : 'background.paper'
              }}
            >
              <CardContent>
                <Stack spacing={2}>
                  {/* Header */}
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Stack direction="row" spacing={2} alignItems="center">
                      {getEventIcon(entry.eventType)}
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {getEventLabel(entry.eventType)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(entry.date)}
                        </Typography>
                      </Box>
                    </Stack>
                    <Chip
                      label={getEventLabel(entry.eventType)}
                      color={getEventColor(entry.eventType) as any}
                      size="small"
                    />
                  </Stack>

                  <Divider />

                  {/* Details */}
                  <Stack direction="row" spacing={4} flexWrap="wrap">
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Principal Amount
                      </Typography>
                      <Typography variant="body1" fontWeight="medium">
                        {formatCurrency(entry.principal)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Per-Period Interest
                      </Typography>
                      <Typography variant="body1" fontWeight="bold" color="primary.main">
                        {entry.perPeriodInterestDisplay}
                      </Typography>
                    </Box>
                  </Stack>

                  {/* Change Indicator */}
                  {hasChange && (
                    <Alert 
                      severity={percentageChange > 0 ? 'warning' : 'success'}
                      icon={percentageChange > 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
                      sx={{ mt: 1 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography variant="body2" fontWeight="medium">
                          Per-period interest {percentageChange > 0 ? 'increased' : 'decreased'} by
                        </Typography>
                        <Chip
                          label={`${Math.abs(percentageChange).toFixed(1)}%`}
                          size="small"
                          color={percentageChange > 0 ? 'warning' : 'success'}
                          sx={{ fontWeight: 'bold' }}
                        />
                        <Typography variant="body2" color="text.secondary">
                          from {previousEntry.perPeriodInterestDisplay}
                        </Typography>
                      </Stack>
                    </Alert>
                  )}

                  {/* Note */}
                  {entry.note && (
                    <Box sx={{ bgcolor: 'action.hover', p: 1.5, borderRadius: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        {entry.note}
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </CardContent>
            </Card>
          )
        })}
      </Stack>
    </Box>
  )
}

export default InterestHistoryTimeline
