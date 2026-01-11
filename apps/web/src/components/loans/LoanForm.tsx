import { useState, useEffect, useMemo } from 'react'
import { TextField, Select, MenuItem, FormControl, InputLabel, Typography, Box, Paper, Divider } from '@mui/material'
import { TrendingUp } from '@mui/icons-material'
import { LoanInput } from '../../types'
import { LoanValidator } from '../../utils/loanValidation'
import { formatCurrency } from '../../utils'
import NumberField from '../ui/NumberField'

interface LoanFormProps {
  formData: Partial<LoanInput>
  onFormChange: (data: Partial<LoanInput>) => void
  errors: Record<string, string>
  disabled?: boolean
}

interface ValidationErrors {
  [key: string]: string
}

interface PerPeriodInterest {
  amount: number
  displayText: string
  displayShort: string
  periodText: string
}

/**
 * LoanForm component handles loan details input with validation
 * Includes loan date, tenure, interest settings, and loan amount
 * Enhanced with real-time per-period interest calculation and loan summary preview
 */
export default function LoanForm({ formData, onFormChange, errors, disabled = false }: LoanFormProps) {
  const [localErrors, setLocalErrors] = useState<ValidationErrors>({})

  // Set default loan date to today when component mounts
  useEffect(() => {
    if (!formData.loanDate) {
      const today = new Date().toISOString().split('T')[0]
      onFormChange({ ...formData, loanDate: today })
    }
  }, [])

  /**
   * Calculate per-period interest based on principal, rate, and calculation type
   * Formula: (Principal × Rate) / 100
   */
  const calculatePerPeriodInterest = useMemo((): PerPeriodInterest | null => {
    const principal = Number(formData.loanAmount)
    const rate = Number(formData.interestRate)
    const calculationType = formData.interestCalculationType

    if (!principal || !rate || !calculationType || principal <= 0 || rate <= 0) {
      return null
    }

    const perPeriodAmount = (principal * rate) / 100

    let periodText: string
    let shortText: string

    switch (calculationType) {
      case 'daywise':
        periodText = '/day'
        shortText = '/day'
        break
      case '15-day wise':
        periodText = '/ 15 days'
        shortText = '/15 days'
        break
      case 'monthly':
        periodText = '/month'
        shortText = '/month'
        break
      default:
        return null
    }

    return {
      amount: perPeriodAmount,
      displayText: `₹${perPeriodAmount.toFixed(2)} ${periodText}`,
      displayShort: `₹${Math.round(perPeriodAmount)}${shortText}`,
      periodText
    }
  }, [formData.loanAmount, formData.interestRate, formData.interestCalculationType])

  /**
   * Calculate total interest for full tenure
   */
  const calculateTotalInterest = useMemo((): number | null => {
    if (!calculatePerPeriodInterest) return null

    const tenure = Number(formData.tenure)
    const tenureType = formData.tenureType
    const calculationType = formData.interestCalculationType

    if (!tenure || !tenureType || tenure <= 0) return null

    let numberOfPeriods: number

    switch (calculationType) {
      case 'daywise':
        numberOfPeriods = tenureType === 'days' ? tenure : tenure * 30
        break
      case '15-day wise':
        const daysTotal = tenureType === 'days' ? tenure : tenure * 30
        numberOfPeriods = Math.ceil(daysTotal / 15)
        break
      case 'monthly':
        numberOfPeriods = tenureType === 'months' ? tenure : Math.ceil(tenure / 30)
        break
      default:
        return null
    }

    return calculatePerPeriodInterest.amount * numberOfPeriods
  }, [calculatePerPeriodInterest, formData.tenure, formData.tenureType, formData.interestCalculationType])

  const validateField = (name: string, value: any): string => {
    const fieldPath = `loanData.${name}`
    const fullData = { loanData: formData }
    return LoanValidator.validateFieldSync(fieldPath, value, fullData)
  }

  const handleInputChange = (name: string, value: any) => {
    // Update form data
    const updatedData = { ...formData, [name]: value }
    onFormChange(updatedData)

    // Clear error when user starts typing (only if there was an error)
    if (localErrors[name]) {
      setLocalErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }

    // Special validation for tenure when tenure type changes
    if (name === 'tenureType' && formData.tenure) {
      const tenureError = validateField('tenure', formData.tenure)
      setLocalErrors(prev => ({
        ...prev,
        tenure: tenureError
      }))
    }
  }

  const handleBlur = (name: string, value: any) => {
    // Validate field on blur
    const error = validateField(name, value)
    setLocalErrors(prev => ({
      ...prev,
      [name]: error
    }))
  }

  const getFieldError = (fieldName: string): string => {
    return errors[fieldName] || localErrors[fieldName] || ''
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h6">Loan Details</Typography>

      {/* Loan Date */}
      <TextField
        fullWidth
        type="date"
        label="Loan Date"
        required
        value={formData.loanDate || today}
        onChange={(e) => handleInputChange('loanDate', e.target.value)}
        onBlur={(e) => handleBlur('loanDate', e.target.value)}
        disabled={disabled}
        error={!!getFieldError('loanDate')}
        helperText={getFieldError('loanDate')}
        InputLabelProps={{
          shrink: true,
        }}
      />

      {/* Tenure Type and Tenure */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <FormControl fullWidth required error={!!getFieldError('tenureType')}>
          <InputLabel id="tenureType-label">Tenure Type</InputLabel>
          <Select
            labelId="tenureType-label"
            id="tenureType"
            value={formData.tenureType || 'months'}
            label="Tenure Type"
            onChange={(e) => handleInputChange('tenureType', e.target.value as 'days' | 'months')}
            disabled={disabled}
          >
            <MenuItem value="months">Months</MenuItem>
            <MenuItem value="days">Days</MenuItem>
          </Select>
          {getFieldError('tenureType') && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
              {getFieldError('tenureType')}
            </Typography>
          )}
        </FormControl>

        <NumberField
          fullWidth
          // type="number"
          label="Tenure"
          required
          value={formData.tenure || ''}
          onChange={(e) => handleInputChange('tenure', e.target.value)}
          onBlur={(e) => handleBlur('tenure', e.target.value)}
          disabled={disabled}
          error={!!getFieldError('tenure')}
          helperText={getFieldError('tenure')}
          inputProps={{
            min: 1,
            max: formData.tenureType === 'months' ? 120 : 3650,
          }}
          placeholder={`Enter tenure in ${formData.tenureType || 'days'}`}
        />
      </Box>

      {/* Interest Calculation Type */}
      <FormControl fullWidth required error={!!getFieldError('interestCalculationType')}>
        <InputLabel id="interestCalculationType-label">Interest Calculation Type</InputLabel>
        <Select
          labelId="interestCalculationType-label"
          id="interestCalculationType"
          value={formData.interestCalculationType || 'daywise'}
          label="Interest Calculation Type"
          onChange={(e) => handleInputChange('interestCalculationType', e.target.value)}
          disabled={disabled}
        >
          <MenuItem value="daywise">Daywise</MenuItem>
          <MenuItem value="15-day wise">15-day wise</MenuItem>
          <MenuItem value="monthly">Monthly</MenuItem>
        </Select>
        {getFieldError('interestCalculationType') && (
          <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
            {getFieldError('interestCalculationType')}
          </Typography>
        )}
      </FormControl>

      {/* Interest Rate and Interest Type */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <Box>
          <NumberField
            fullWidth
            // type="number"
            label="Interest Rate (%)"
            required
            value={formData.interestRate || ''}
            onChange={(e) => handleInputChange('interestRate', e.target.value)}
            onBlur={(e) => handleBlur('interestRate', e.target.value)}
            disabled={disabled}
            error={!!getFieldError('interestRate')}
            helperText={getFieldError('interestRate')}
            inputProps={{
              min: 0.1,
              max: 100,
              step: 0.1,
            }}
            placeholder="Enter interest rate"
          />

        </Box>

        <FormControl fullWidth required error={!!getFieldError('interestType')}>
          <InputLabel id="interestType-label">Interest Type</InputLabel>
          <Select
            labelId="interestType-label"
            id="interestType"
            value={formData.interestType || 'simple'}
            label="Interest Type"
            onChange={(e) => handleInputChange('interestType', e.target.value as 'simple' | 'compound')}
            disabled={disabled}
          >
            <MenuItem value="simple">Simple</MenuItem>
            <MenuItem value="compound">Compound</MenuItem>
          </Select>
          {getFieldError('interestType') && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
              {getFieldError('interestType')}
            </Typography>
          )}
        </FormControl>
      </Box>

      {/* Loan Amount */}
      <NumberField
        fullWidth
        // type="number"
        label="Loan Amount (₹)"
        required
        value={formData.loanAmount || ''}
        onChange={(e) => handleInputChange('loanAmount', e.target.value)}
        onBlur={(e) => handleBlur('loanAmount', e.target.value)}
        disabled={disabled}
        error={!!getFieldError('loanAmount')}
        helperText={getFieldError('loanAmount')}
        inputProps={{
          min: 100,
          step: 1,
        }}
        placeholder="Enter loan amount"
      />

      {/* Per-Period Interest Display */}
      {calculatePerPeriodInterest && (
        <Box
          sx={{
            mt: 0.5,
            p: 1.5,
            bgcolor: 'primary.50',
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'primary.200',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            <TrendingUp sx={{ fontSize: 16, color: 'primary.main' }} />
            <Typography variant="caption" color="text.secondary" fontWeight="medium">
              Interest
            </Typography>
          </Box>
          <Typography variant="body1" color="primary.main" fontWeight="bold">
            {calculatePerPeriodInterest.displayText}
          </Typography>
        </Box>
      )}

      {/* Loan Summary Preview */}
      {calculatePerPeriodInterest && calculateTotalInterest !== null && formData.loanAmount && (
        <>
          <Divider sx={{ my: 1 }} />
          <Paper
            elevation={0}
            sx={{
              p: 1,
              bgcolor: 'grey.50',
              border: '1px solid',
              borderColor: 'grey.200',
              borderRadius: 2,
            }}
          >
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              Loan Summary Preview
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Principal Amount */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Principal Amount
                </Typography>
                <Typography variant="body1" fontWeight="bold">
                  {formatCurrency(Number(formData.loanAmount))}
                </Typography>
              </Box>

              {/* Per-Period Interest */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Per-Period Interest
                </Typography>
                <Typography variant="body1" fontWeight="bold" color="primary.main">
                  {calculatePerPeriodInterest.displayText}
                </Typography>
              </Box>

              {/* Tenure Display */}
              {formData.tenure && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    Tenure
                  </Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {formData.tenure} {formData.tenureType}
                  </Typography>
                </Box>
              )}

              <Divider />

              {/* Total Interest for Tenure */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  Total Interest for Tenure
                </Typography>
                <Typography variant="body1" fontWeight="bold" color="warning.main">
                  {formatCurrency(calculateTotalInterest)}
                </Typography>
              </Box>

              {/* Total Amount */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  pt: 1,
                  borderTop: '2px solid',
                  borderColor: 'primary.main',
                }}
              >
                <Typography variant="subtitle1" fontWeight="bold">
                  Total Amount
                </Typography>
                <Typography variant="h6" fontWeight="bold" color="primary.main">
                  {formatCurrency(Number(formData.loanAmount) + calculateTotalInterest)}
                </Typography>
              </Box>
            </Box>
          </Paper>
        </>
      )}
    </Box>
  )
}