import React from 'react'
import { TextField, TextFieldProps } from '@mui/material'

export interface InputProps extends Omit<TextFieldProps, 'variant'> {
  // Extend MUI TextField props
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (props, ref) => {
    return (
      <TextField
        fullWidth
        variant="outlined"
        inputRef={ref}
        {...props}
      />
    )
  }
)

Input.displayName = 'Input'

export { Input }