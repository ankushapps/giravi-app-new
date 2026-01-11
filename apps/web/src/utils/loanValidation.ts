import * as yup from 'yup'
import { Customer, LoanInput, LoanItemInput } from '../types'

export interface ValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

export interface LoanFormData {
  customer?: Customer
  loanData: Partial<LoanInput>
  items: LoanItemInput[]
}

// Yup validation schemas
export const itemSchema = yup.object().shape({
  itemName: yup
    .string()
    .trim()
    .required('Item name is required')
    .min(2, 'Item name must be at least 2 characters')
    .max(100, 'Item name cannot exceed 100 characters'),

  itemType: yup
    .string()
    .required('Item type is required')
    .oneOf(['Gold', 'Silver'], 'Item type must be either Gold or Silver'),

  itemWorth: yup
    .number()
    .required('Item worth is required')
    .positive('Item worth must be a positive number')
    .min(1, 'Item worth must be at least ₹1')
    .max(10000000, 'Item worth cannot exceed ₹1,00,00,000'),


  grossWeight: yup
    .number()
    .required('Gross weight is required')
    .positive('Gross weight must be a positive number')
    .min(0.1, 'Gross weight must be at least 0.1 grams')
    .max(100000, 'Gross weight cannot exceed 100,000 grams')
    .test('gross-weight-validation', 'Gross weight must be greater than or equal to net weight', function (value) {
      const { netWeight } = this.parent
      if (netWeight && value && value < netWeight) {
        return false
      }
      return true
    }),

  netWeight: yup
    .number()
    .required('Net weight is required')
    .positive('Net weight must be a positive number')
    .min(0.1, 'Net weight must be at least 0.1 grams')
    .max(100000, 'Net weight cannot exceed 100,000 grams')
    .test('net-weight-validation', 'Net weight cannot be greater than gross weight', function (value) {
      const { grossWeight } = this.parent
      if (grossWeight && value && value > grossWeight) {
        return false
      }
      return true
    })
})

export const loanDataSchema = yup.object().shape({
  loanDate: yup
    .string()
    .required('Loan date is required')
    .test('date-format', 'Invalid date format', (value) => {
      if (!value) return false
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      return dateRegex.test(value)
    }),

  tenureType: yup
    .string()
    .required('Tenure type is required')
    .oneOf(['days', 'months'], 'Tenure type must be either days or months'),

  tenure: yup
    .number()
    .required('Tenure is required')
    .positive('Tenure must be a positive number')
    .integer('Tenure must be a whole number')
    .test('tenure-limit', 'Tenure exceeds maximum allowed', function (value) {
      const { tenureType } = this.parent
      if (!value || !tenureType) return true

      if (tenureType === 'months' && value > 120) {
        return this.createError({ message: 'Tenure cannot exceed 120 months' })
      }
      if (tenureType === 'days' && value > 3650) {
        return this.createError({ message: 'Tenure cannot exceed 3650 days (10 years)' })
      }
      return true
    }),

  interestCalculationType: yup
    .string()
    .required('Interest calculation type is required')
    .oneOf(['daywise', '15-day wise', 'monthly'], 'Invalid interest calculation type'),

  interestRate: yup
    .number()
    .required('Interest rate is required')
    .positive('Interest rate must be a positive number')
    .min(0.1, 'Interest rate must be at least 0.1%')
    .max(100, 'Interest rate cannot exceed 100%'),

  interestType: yup
    .string()
    .required('Interest type is required')
    .oneOf(['simple', 'compound'], 'Interest type must be either simple or compound'),

  loanAmount: yup
    .number()
    .required('Loan amount is required')
    .positive('Loan amount must be a positive number')
    .min(100, 'Loan amount must be at least ₹100')
    .max(10000000, 'Loan amount cannot exceed ₹1,00,00,000')
})

export const loanFormSchema = yup.object().shape({
  customer: yup
    .object()
    .required('Please select a customer')
    .nullable(),

  loanData: loanDataSchema,

  items: yup
    .array()
    .of(itemSchema)
    .min(1, 'At least one item is required')
    .required('Items are required')
})

/**
 * Comprehensive validation utilities for loan forms
 */
export class LoanValidator {
  /**
   * Validate customer selection
   */
  static validateCustomer(customer?: Customer): string {
    if (!customer) {
      return 'Please select a customer'
    }
    return ''
  }

  /**
   * Validate loan date
   */
  static validateLoanDate(loanDate?: string): string {
    if (!loanDate) {
      return 'Loan date is required'
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(loanDate)) {
      return 'Invalid loan date format'
    }

    // Get today's date in YYYY-MM-DD format
    const today = new Date()
    const todayString = today.getFullYear() + '-' +
      String(today.getMonth() + 1).padStart(2, '0') + '-' +
      String(today.getDate()).padStart(2, '0')

    // Compare date strings directly (avoids timezone issues)
    // if (loanDate > todayString) {
    //   return 'Loan date cannot be in the future'
    // }

    return ''
  }

  /**
   * Validate tenure
   */
  static validateTenure(tenure?: number | string, tenureType?: string): string {
    if (!tenure) {
      return 'Tenure is required'
    }

    const tenureNum = Number(tenure)
    if (isNaN(tenureNum) || tenureNum <= 0) {
      return 'Tenure must be a positive number'
    }

    if (!Number.isInteger(tenureNum)) {
      return 'Tenure must be a whole number'
    }

    if (tenureType === 'months' && tenureNum > 120) {
      return 'Tenure cannot exceed 120 months'
    }

    if (tenureType === 'days' && tenureNum > 3650) {
      return 'Tenure cannot exceed 3650 days (10 years)'
    }

    return ''
  }

  /**
   * Validate interest rate
   */
  static validateInterestRate(interestRate?: number | string): string {
    if (!interestRate) {
      return 'Interest rate is required'
    }

    const rateNum = Number(interestRate)
    if (isNaN(rateNum) || rateNum <= 0) {
      return 'Interest rate must be a positive number'
    }

    if (rateNum < 0.1) {
      return 'Interest rate must be at least 0.1%'
    }

    if (rateNum > 100) {
      return 'Interest rate cannot exceed 100%'
    }

    return ''
  }

  /**
   * Validate loan amount
   */
  static validateLoanAmount(loanAmount?: number | string): string {
    if (!loanAmount) {
      return 'Loan amount is required'
    }

    const amountNum = Number(loanAmount)
    if (isNaN(amountNum) || amountNum <= 0) {
      return 'Loan amount must be a positive number'
    }

    if (amountNum < 100) {
      return 'Loan amount must be at least ₹100'
    }

    if (amountNum > 10000000) { // 1 crore
      return 'Loan amount cannot exceed ₹1,00,00,000'
    }

    return ''
  }

  /**
   * Validate item name
   */
  static validateItemName(itemName?: string): string {
    if (!itemName || itemName.trim() === '') {
      return 'Item name is required'
    }

    if (itemName.trim().length < 2) {
      return 'Item name must be at least 2 characters'
    }

    if (itemName.length > 100) {
      return 'Item name cannot exceed 100 characters'
    }

    return ''
  }

  /**
   * Validate item type
   */
  static validateItemType(itemType?: string): string {
    if (!itemType || itemType.trim() === '') {
      return 'Item type is required'
    }

    if (itemType.trim().length < 2) {
      return 'Item type must be at least 2 characters'
    }

    if (itemType.length > 50) {
      return 'Item type cannot exceed 50 characters'
    }

    return ''
  }

  /**
   * Validate item worth
   */
  static validateItemWorth(itemWorth?: number | string): string {
    if (!itemWorth) {
      return 'Item worth is required'
    }

    const worthNum = Number(itemWorth)
    if (isNaN(worthNum) || worthNum <= 0) {
      return 'Item worth must be a positive number'
    }

    if (worthNum < 1) {
      return 'Item worth must be at least ₹1'
    }

    if (worthNum > 10000000) { // 1 crore
      return 'Item worth cannot exceed ₹1,00,00,000'
    }

    return ''
  }

  /**
   * Validate weight (net or gross)
   */
  static validateWeight(weight?: number | string, weightType: 'net' | 'gross' = 'net'): string {
    if (!weight) {
      return `${weightType === 'net' ? 'Net' : 'Gross'} weight is required`
    }

    const weightNum = Number(weight)
    if (isNaN(weightNum) || weightNum <= 0) {
      return `${weightType === 'net' ? 'Net' : 'Gross'} weight must be a positive number`
    }

    if (weightNum < 0.1) {
      return `${weightType === 'net' ? 'Net' : 'Gross'} weight must be at least 0.1 grams`
    }

    if (weightNum > 100000) { // 100 kg
      return `${weightType === 'net' ? 'Net' : 'Gross'} weight cannot exceed 100,000 grams`
    }

    return ''
  }

  /**
   * Validate net weight against gross weight
   */
  static validateNetWeight(netWeight?: number | string, grossWeight?: number | string): string {
    const basicError = this.validateWeight(netWeight, 'net')
    if (basicError) return basicError

    if (!grossWeight) return ''

    const netNum = Number(netWeight)
    const grossNum = Number(grossWeight)

    if (!isNaN(netNum) && !isNaN(grossNum) && netNum > grossNum) {
      return 'Net weight cannot be greater than gross weight'
    }

    return ''
  }

  /**
   * Validate gross weight against net weight
   */
  static validateGrossWeight(grossWeight?: number | string, netWeight?: number | string): string {
    const basicError = this.validateWeight(grossWeight, 'gross')
    if (basicError) return basicError

    if (!netWeight) return ''

    const grossNum = Number(grossWeight)
    const netNum = Number(netWeight)

    if (!isNaN(grossNum) && !isNaN(netNum) && grossNum < netNum) {
      return 'Gross weight must be greater than or equal to net weight'
    }

    return ''
  }

  /**
   * Validate a single item
   */
  static validateItem(item: LoanItemInput, index: number): Record<string, string> {
    const errors: Record<string, string> = {}

    const itemNameError = this.validateItemName(item.itemName)
    if (itemNameError) {
      errors[`items.${index}.itemName`] = itemNameError
    }

    const itemTypeError = this.validateItemType(item.itemType)
    if (itemTypeError) {
      errors[`items.${index}.itemType`] = itemTypeError
    }

    const itemWorthError = this.validateItemWorth(item.itemWorth)
    if (itemWorthError) {
      errors[`items.${index}.itemWorth`] = itemWorthError
    }

    const netWeightError = this.validateNetWeight(item.netWeight, item.grossWeight)
    if (netWeightError) {
      errors[`items.${index}.netWeight`] = netWeightError
    }

    const grossWeightError = this.validateGrossWeight(item.grossWeight, item.netWeight)
    if (grossWeightError) {
      errors[`items.${index}.grossWeight`] = grossWeightError
    }

    return errors
  }

  /**
   * Validate all items
   */
  static validateItems(items: LoanItemInput[]): Record<string, string> {
    const errors: Record<string, string> = {}

    if (items.length === 0) {
      errors.items = 'At least one item is required'
      return errors
    }

    items.forEach((item, index) => {
      const itemErrors = this.validateItem(item, index)
      Object.assign(errors, itemErrors)
    })

    return errors
  }

  /**
   * Validate entire loan form using Yup
   */
  static async validateLoanForm(formData: LoanFormData): Promise<ValidationResult> {
    try {
      await loanFormSchema.validate(formData, { abortEarly: false })
      return { isValid: true, errors: {} }
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const errors: Record<string, string> = {}

        error.inner.forEach((err) => {
          if (err.path) {
            errors[err.path] = err.message
          }
        })

        return { isValid: false, errors }
      }

      return { isValid: false, errors: { general: 'Validation failed' } }
    }
  }

  /**
   * Validate loan form synchronously (for real-time validation)
   */
  static validateLoanFormSync(formData: LoanFormData): ValidationResult {
    try {
      loanFormSchema.validateSync(formData, { abortEarly: false })
      return { isValid: true, errors: {} }
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        const errors: Record<string, string> = {}

        error.inner.forEach((err) => {
          if (err.path) {
            errors[err.path] = err.message
          }
        })

        return { isValid: false, errors }
      }

      return { isValid: false, errors: { general: 'Validation failed' } }
    }
  }

  /**
   * Validate individual field using Yup
   */
  static async validateField(fieldPath: string, value: any, fullData?: any): Promise<string> {
    try {
      if (fieldPath.startsWith('items.')) {
        // Handle item field validation
        const [, indexStr, fieldName] = fieldPath.split('.')
        const index = parseInt(indexStr, 10)

        if (fullData?.items?.[index]) {
          await itemSchema.validateAt(fieldName, fullData.items[index])
        }
      } else if (fieldPath.startsWith('loanData.')) {
        // Handle loan data field validation
        const fieldName = fieldPath.replace('loanData.', '')
        if (fullData?.loanData) {
          await loanDataSchema.validateAt(fieldName, fullData.loanData)
        }
      } else if (fieldPath === 'customer') {
        if (!value) {
          return 'Please select a customer'
        }
      }

      return ''
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        return error.message
      }
      return 'Validation error'
    }
  }

  /**
   * Validate individual field synchronously
   */
  static validateFieldSync(fieldPath: string, value: any, fullData?: any): string {
    try {
      if (fieldPath.startsWith('items.')) {
        // Handle item field validation
        const [, indexStr, fieldName] = fieldPath.split('.')
        const index = parseInt(indexStr, 10)

        if (fullData?.items?.[index]) {
          itemSchema.validateSyncAt(fieldName, fullData.items[index])
        }
      } else if (fieldPath.startsWith('loanData.')) {
        // Handle loan data field validation
        const fieldName = fieldPath.replace('loanData.', '')
        if (fullData?.loanData) {
          loanDataSchema.validateSyncAt(fieldName, fullData.loanData)
        }
      } else if (fieldPath === 'customer') {
        if (!value) {
          return 'Please select a customer'
        }
      }

      return ''
    } catch (error) {
      if (error instanceof yup.ValidationError) {
        return error.message
      }
      return 'Validation error'
    }
  }

  /**
   * Get validation rules for display
   */
  static getValidationRules() {
    return {
      loanDate: 'Required, cannot be in the future',
      tenure: 'Required positive integer, max 120 months or 3650 days',
      interestRate: 'Required, 0.1% to 100%',
      loanAmount: 'Required, minimum ₹100, maximum ₹1,00,00,000',
      itemName: 'Required, 2-100 characters',
      itemType: 'Required, 2-50 characters',
      itemWorth: 'Required positive number, minimum ₹1',
      netWeight: 'Required positive number, minimum 0.1 grams',
      grossWeight: 'Required, must be ≥ net weight'
    }
  }
}