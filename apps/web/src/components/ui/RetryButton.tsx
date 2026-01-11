import React, { useState } from 'react'
import { Button, CircularProgress } from '@mui/material'
import { Refresh as RefreshIcon } from '@mui/icons-material'

interface RetryButtonProps {
  onRetry: () => Promise<void> | void
  disabled?: boolean
  className?: string
  children?: React.ReactNode
}

/**
 * RetryButton component with built-in loading state and retry logic
 */
export default function RetryButton({ 
  onRetry, 
  disabled = false, 
  className = '', 
  children = 'Try Again' 
}: RetryButtonProps) {
  const [isRetrying, setIsRetrying] = useState(false)

  const handleRetry = async () => {
    if (disabled || isRetrying) return

    try {
      setIsRetrying(true)
      await onRetry()
    } catch (error) {
      console.error('Retry failed:', error)
    } finally {
      setIsRetrying(false)
    }
  }

  return (
    <Button
      onClick={handleRetry}
      disabled={disabled || isRetrying}
      variant="contained"
      className={className}
      startIcon={
        isRetrying ? (
          <CircularProgress size={16} color="inherit" />
        ) : (
          <RefreshIcon />
        )
      }
    >
      {isRetrying ? 'Retrying...' : children}
    </Button>
  )
}