import { useState } from 'react'
import { customerService } from '../services/customerService'
import { CustomerInput, Customer } from '../types'
import { useFileUpload } from './useFileUpload'

interface CustomerCreationState {
  creating: boolean
  error: string | null
  customer: Customer | null
}

export const useCustomerCreation = () => {
  const [state, setState] = useState<CustomerCreationState>({
    creating: false,
    error: null,
    customer: null
  })

  const aadharUpload = useFileUpload()
  const panUpload = useFileUpload()

  const createCustomerWithFiles = async (
    customerData: CustomerInput,
    files: { aadharCard?: File; panCard?: File }
  ): Promise<Customer | null> => {
    setState({ creating: true, error: null, customer: null })

    try {
      // Step 1: Upload files if provided
      const documentUrls: { aadharCardUrl?: string; panCardUrl?: string } = {}

      if (files.aadharCard) {
        const aadharUrl = await aadharUpload.uploadFile(files.aadharCard)
        if (!aadharUrl) {
          setState({ 
            creating: false, 
            error: aadharUpload.error || 'Failed to upload Aadhar card', 
            customer: null 
          })
          return null
        }
        documentUrls.aadharCardUrl = aadharUrl
      }

      if (files.panCard) {
        const panUrl = await panUpload.uploadFile(files.panCard)
        if (!panUrl) {
          setState({ 
            creating: false, 
            error: panUpload.error || 'Failed to upload PAN card', 
            customer: null 
          })
          return null
        }
        documentUrls.panCardUrl = panUrl
      }

      // Step 2: Create customer with URLs
      const response = await customerService.createCustomerWithUrls(customerData, documentUrls)

      if (response.success) {
        setState({ 
          creating: false, 
          error: null, 
          customer: response.data 
        })
        return response.data
      } else {
        setState({ 
          creating: false, 
          error: 'Failed to create customer', 
          customer: null 
        })
        return null
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create customer'
      setState({ 
        creating: false, 
        error: errorMessage, 
        customer: null 
      })
      return null
    }
  }

  const reset = () => {
    setState({ creating: false, error: null, customer: null })
    aadharUpload.reset()
    panUpload.reset()
  }

  return {
    ...state,
    createCustomerWithFiles,
    reset,
    aadharUpload,
    panUpload
  }
}