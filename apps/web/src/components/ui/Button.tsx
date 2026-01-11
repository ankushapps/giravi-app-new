import React from 'react'
import { Button as MuiButton, ButtonProps as MuiButtonProps, CircularProgress } from '@mui/material'

export interface ButtonProps extends Omit<MuiButtonProps, 'variant' | 'size'> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  children: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading = false, disabled, children, ...props }, ref) => {
    const getMuiVariant = (): MuiButtonProps['variant'] => {
      if (variant === 'ghost') return 'text'
      if (variant === 'secondary') return 'outlined'
      return 'contained'
    }

    const getMuiColor = (): MuiButtonProps['color'] => {
      if (variant === 'danger') return 'error'
      if (variant === 'secondary' || variant === 'ghost') return 'inherit'
      return 'primary'
    }

    const getMuiSize = (): MuiButtonProps['size'] => {
      if (size === 'sm') return 'small'
      if (size === 'lg') return 'large'
      return 'medium'
    }

    return (
      <MuiButton
        variant={getMuiVariant()}
        color={getMuiColor()}
        size={getMuiSize()}
        disabled={loading || disabled}
        ref={ref}
        startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
        {...props}
      >
        {children}
      </MuiButton>
    )
  }
)

Button.displayName = 'Button'

export { Button }