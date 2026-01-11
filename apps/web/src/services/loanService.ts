import { apiClient } from './api'
import { Loan, LoanInput, ApiResponse, PaginatedLoansResponse } from '../types'

export const loanService = {
  // Get all loans with pagination and search
  async getLoans(page = 1, limit = 10, search?: string): Promise<ApiResponse<PaginatedLoansResponse>> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    })

    if (search) {
      params.append('search', search)
    }

    return apiClient.get(`/v1/loans?${params.toString()}`)
  },

  // Get single loan by ID
  async getLoanById(id: string): Promise<ApiResponse<Loan>> {
    return apiClient.get(`/v1/loans/${id}`)
  },

  // Create new loan with item images
  async createLoan(loanData: LoanInput, itemImages?: File[]): Promise<ApiResponse<Loan>> {
    const formData = new FormData()

    // Add loan data (excluding itemImages from the loan data)
    Object.entries(loanData).forEach(([key, value]) => {
      if (key === 'items') {
        // Add each item as a separate form field
        (value as any[]).forEach((item, index) => {
          Object.entries(item).forEach(([itemKey, itemValue]) => {
            // Skip any image-related fields from items as they're handled separately
            if (itemKey !== 'image' && itemKey !== 'imageUrl') {
              formData.append(`items[${index}][${itemKey}]`, itemValue?.toString() || '')
            }
          })
        })
      } else if (value !== undefined && value !== null) {
        formData.append(key, value.toString())
      }
    })

    // Add item images if provided - these will be handled by multer as req.files
    // if (itemImages && itemImages.length > 0) {
    //   itemImages.forEach(async (file, index) => {
    //     const imageFormData = new FormData();
    //     // Use a consistent field name that multer can recognize
    //     if (file && file.size > 0) {
    //       imageFormData.append('itemImages', file)
    //       await apiClient.uploadV2('/uploadme', formData)
    //     }
    //   })
    // }

    return apiClient.upload('/v1/loans', formData)
  },

  // Get loan details with interest information
  async getLoanDetails(id: string): Promise<ApiResponse<any>> {
    return apiClient.get(`/v1/loans/${id}/details`)
  },

  // Get payment schedule for a loan
  async getPaymentSchedule(id: string): Promise<ApiResponse<any>> {
    return apiClient.get(`/v1/loans/${id}/schedule`)
  },

  // Calculate interest for given parameters
  async calculateInterest(params: {
    principal: number
    interestRate: number
    tenure: number
    tenureType: 'days' | 'months'
    interestType: 'simple' | 'compound'
    calculationType: 'daywise' | '15-day wise' | 'monthly'
  }): Promise<ApiResponse<any>> {
    return apiClient.post('/v1/loans/calculate-interest', params)
  },

  // Get loans by customer ID
  async getLoansByCustomer(customerId: string): Promise<ApiResponse<{ loans: Loan[]; count: number }>> {
    return apiClient.get(`/v1/loans/customer/${customerId}`)
  }
}