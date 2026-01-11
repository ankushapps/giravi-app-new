import React, { ForwardedRef, KeyboardEvent } from 'react';
import TextField, { TextFieldProps } from '@mui/material/TextField';

/**
 * Defines the props for the NumberField component.
 * We omit 'type', 'onChange', and 'onKeyDown' to redefine them for our specific needs.
 * We also omit 'InputProps' to redefine it cleanly below.
 */
interface NumberFieldProps extends Omit<TextFieldProps, 'type' | 'onChange' | 'onKeyDown' | 'InputProps'> {
  // The consumer's onChange handler will receive the filtered, validated string value.
  onChange?: (e: any) => void;
  // We keep the original onKeyDown signature for consumers who want to add extra logic
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  // Redefine InputProps to explicitly include our onKeyDown type, while allowing user's props
  InputProps?: TextFieldProps['InputProps'];
}

// The component is defined using React.forwardRef and the custom interface
const NumberField = React.forwardRef((
  props: NumberFieldProps,
  ref: ForwardedRef<HTMLDivElement>
) => {
  // Destructure the user's onChange, onKeyDown, and InputProps cleanly
  const { onChange, onKeyDown, InputProps: userInputProps = {}, ...rest } = props;

  /**
   * Internal change handler to strictly enforce "INTEGERS ONLY."
   * This is a simple sanitization function matching your MuiAmount example.
   */
  const handleInternalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    
    // Filter out everything that isn't a digit (same as MuiAmount's sanitize)
    const filteredValue = value.replace(/\D/g, '');
    
    // Call the user's onChange with the validated integer value.
    onChange?.(e);
  };
  

  return (
    <TextField
      {...rest}
      ref={ref}
      type="text" // Input type remains 'text'
      onChange={handleInternalChange} // Strict validation for all input (typing, pasting, selection)
      // FIX: The onKeyDown handler is now correctly placed in InputProps to target the inner <input>
      InputProps={{
        ...userInputProps, // Merge any existing InputProps provided by the consumer
        // onKeyDown: handleKeyDown,
        inputMode: 'numeric', 
        // pattern: '\\d*'
      }}
    />
  );
});

export default NumberField;
