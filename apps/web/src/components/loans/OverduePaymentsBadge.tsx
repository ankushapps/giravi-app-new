import React from 'react'
import { Box, Chip, Stack, Typography } from '@mui/material'
import { Warning as WarningIcon } from '@mui/icons-material'

interface OverduePaymentsBadgeProps {
  overdueCount: number
  totalOverdueAmount: number
  size?: 'small' | 'medium'
}

/**
 * OverduePaymentsBadge component displays overdue payment information
 * Shows count of overdue payments and total overdue amount with warning styling
 */
export default function OverduePaymentsBadge({ 
  overdueCount, 
  totalOverdueAmount,
  size = 'medium'
}: OverduePaymentsBadgeProps) {
  if (overdueCount === 0) {
    return null
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        px: size === 'small' ? 1.5 : 2,
        py: size === 'small' ? 0.5 : 1,
        bgcolor: 'error.lighter',
        border: 1,
        borderColor: 'error.main',
        borderRadius: 1,
      }}
    >
      <WarningIcon 
        sx={{ 
          color: 'error.main',
          fontSize: size === 'small' ? 16 : 20
        }} 
      />
      <Stack direction="row" spacing={1} alignItems="center">
        <Chip
          label={`${overdueCount} Overdue`}
          color="error"
          size={size}
          sx={{ 
            fontWeight: 'bold',
            height: size === 'small' ? 20 : 24
          }}
        />
        <Typography 
          variant={size === 'small' ? 'caption' : 'body2'}
          color="error.main"
          fontWeight="bold"
        >
          {formatCurrency(totalOverdueAmount)}
        </Typography>
      </Stack>
    </Box>
  )
}
