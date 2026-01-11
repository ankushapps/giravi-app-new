import React, { useEffect, useState } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography
} from '@mui/material';
import { Delete } from '@mui/icons-material';
import NumberField from '../ui/NumberField';

export interface InvoiceItemRowData {
  id: string;
  description: string;
  weight: number;
  rate: number;
  total: number;
}

interface InvoiceItemRowProps {
  item: InvoiceItemRowData;
  onUpdate: (id: string, field: keyof InvoiceItemRowData, value: any) => void;
  onRemove: (id: string) => void;
  readOnly?: boolean;
  errors?: {
    description?: string;
    weight?: string;
    rate?: string;
  };
}

/**
 * InvoiceItemRow component for managing individual invoice items
 * Handles description, weight, rate inputs with auto-calculation of total
 */
const InvoiceItemRow: React.FC<InvoiceItemRowProps> = ({
  item,
  onUpdate,
  onRemove,
  readOnly = false,
  errors = {}
}) => {
  const [localWeight, setLocalWeight] = useState<string>(item.weight?.toString() || '');
  const [localRate, setLocalRate] = useState<string>(item.rate?.toString() || '');

  // Auto-calculate total when weight or rate changes
  useEffect(() => {
    const weight = parseFloat(localWeight) || 0;
    const rate = parseFloat(localRate) || 0;
    const calculatedTotal = weight * rate;
    
    if (calculatedTotal !== item.total) {
      onUpdate(item.id, 'total', calculatedTotal);
    }
  }, [localWeight, localRate, item.id, item.total, onUpdate]);

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate(item.id, 'description', e.target.value);
  };

  const handleWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalWeight(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      onUpdate(item.id, 'weight', numValue);
    } else if (value === '') {
      onUpdate(item.id, 'weight', 0);
    }
  };

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalRate(value);
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      onUpdate(item.id, 'rate', numValue);
    } else if (value === '') {
      onUpdate(item.id, 'rate', 0);
    }
  };

  const handleRemove = () => {
    onRemove(item.id);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        gap: { xs: 1.5, sm: 2 },
        alignItems: 'flex-start',
        mb: 2,
        pb: 2,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-child': {
          borderBottom: 'none',
          mb: 0,
          pb: 0
        },
        flexWrap: { xs: 'wrap', md: 'nowrap' },
        minWidth: { xs: '100%', md: 'auto' }
      }}
    >
      {/* Description Field */}
      <TextField
        label="Description"
        value={item.description}
        onChange={handleDescriptionChange}
        disabled={readOnly}
        error={!!errors.description}
        helperText={errors.description}
        placeholder="Item description"
        size="small"
        sx={{ 
          flex: { xs: '1 1 100%', md: '2' }, 
          minWidth: { xs: '100%', sm: 200 }
        }}
        required
        autoComplete="off"
      />

      {/* Weight and Rate Fields - Grouped on mobile */}
      <Box sx={{ 
        display: 'flex', 
        gap: 1.5,
        flex: { xs: '1 1 100%', md: 'auto' },
        width: { xs: '100%', md: 'auto' }
      }}>
        {/* Weight Field */}
        <NumberField
          label="Weight (g)"
          // type="number"
          value={localWeight}
          onChange={handleWeightChange}
          disabled={readOnly}
          error={!!errors.weight}
          helperText={errors.weight}
          placeholder="0"
          size="small"
          sx={{ 
            flex: { xs: 1, md: 'initial' },
            minWidth: { xs: 0, md: 110 }
          }}
          inputProps={{ 
            min: 0, 
            step: 0.01,
            inputMode: 'decimal'
          }}
          required
        />

        {/* Rate Field */}
        <NumberField
          label="Rate (₹)"
          // type="number"
          value={localRate}
          onChange={handleRateChange}
          disabled={readOnly}
          error={!!errors.rate}
          helperText={errors.rate}
          placeholder="0"
          size="small"
          sx={{ 
            flex: { xs: 1, md: 'initial' },
            minWidth: { xs: 0, md: 110 }
          }}
          inputProps={{ 
            min: 0, 
            step: 0.01,
            inputMode: 'decimal'
          }}
          required
        />
      </Box>

      {/* Total Display and Remove Button */}
      <Box
        sx={{
          flex: { xs: '1 1 100%', md: 'initial' },
          minWidth: { xs: '100%', md: 140 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          bgcolor: { xs: 'grey.50', md: 'transparent' },
          p: { xs: 1.5, md: 0 },
          borderRadius: { xs: 1, md: 0 },
          mt: { xs: 1, md: 0 }
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            flex: 1
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Total
          </Typography>
          <Typography 
            variant="body1" 
            sx={{ 
              fontWeight: 700, 
              color: 'primary.main',
              fontSize: { xs: '1.125rem', sm: '1rem' }
            }}
          >
            ₹{item.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Typography>
        </Box>

        {/* Remove Button */}
        {!readOnly && (
          <IconButton
            onClick={handleRemove}
            size="small"
            sx={{
              color: 'error.main',
              '&:hover': {
                backgroundColor: 'error.lighter',
                color: 'error.dark'
              }
            }}
            aria-label="Remove item"
          >
            <Delete fontSize="small" />
          </IconButton>
        )}
      </Box>
    </Box>
  );
};

export default InvoiceItemRow;
