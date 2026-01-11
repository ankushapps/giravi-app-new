import { apiClient } from './api'
import { Customer, CustomerInput, ApiResponse, PaginatedCustomersResponse } from '../types'

export const customerService = {
  // Get all customers (tenant-filtered automatically by backend)
  async getCustomers(page = 1, limit = 10, search?: string): Promise<ApiResponse<PaginatedCustomersResponse>> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    })

    if (search) {
      params.append('search', search)
    }

    return apiClient.get(`/v1/customers?${params.toString()}`)
  },

  // Get single customer by ID
  async getCustomer(id: string): Promise<{ success: boolean; data: Customer }> {
    return apiClient.get(`/v1/customers/${id}`)
  },

  // Create new customer
  async createCustomer(customerData: CustomerInput): Promise<{ success: boolean; data: Customer }> {
    return apiClient.post('/v1/customers', customerData)
  },

  // Create customer with file uploads (documents)
  async createCustomerWithFiles(
    customerData: CustomerInput,
    files: { aadharCard?: File[]; panCard?: File[] }
  ): Promise<{ success: boolean; data: Customer }> {
    console.log('=== CLIENT SIDE FORM DATA DEBUG ===')
    console.log('Customer data:', customerData)
    console.log('Files:', files)

    // Try multipart upload first
    console.log('Attempting multipart file upload...')

    const formData = new FormData()

    // Add customer data
    Object.entries(customerData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        console.log(`Adding field: ${key} = ${value}`)
        formData.append(key, value.toString())
      }
    })

    // Add files
    if (files.aadharCard) {
      files.aadharCard.forEach((file, index) => {
        console.log(`Adding aadharCard[${index}]:`, file.name, file.size, file.type)
        formData.append('aadharCard', file)
      })
    }

    if (files.panCard) {
      files.panCard.forEach((file, index) => {
        console.log(`Adding panCard[${index}]:`, file.name, file.size, file.type)
        formData.append('panCard', file)
      })
    }

    return apiClient.upload('/v1/customers', formData)

    // TODO: Fix multipart form data issue
    /*
    const formData = new FormData()

    // Add customer data
    Object.entries(customerData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        console.log(`Adding field: ${key} = ${value}`)
        formData.append(key, value.toString())
      }
    })

    // Add files
    if (files.aadharCard) {
      files.aadharCard.forEach((file, index) => {
        console.log(`Adding aadharCard[${index}]:`, file.name, file.size, file.type)
        formData.append('aadharCard', file)
      })
    }

    if (files.panCard) {
      files.panCard.forEach((file, index) => {
        console.log(`Adding panCard[${index}]:`, file.name, file.size, file.type)
        formData.append('panCard', file)
      })
    }

    return apiClient.upload('/v1/customers', formData)
    */
  },

  // Upload a single file and get URL
  async uploadFile(file: File): Promise<{ success: boolean; data: { url: string; fileName: string; originalName: string; size: number } }> {
    const formData = new FormData()
    formData.append('file', file)

    return apiClient.uploadV2('/uploadme', formData)
  },

  // Create customer with document URLs (no file upload needed)
  async createCustomerWithUrls(
    customerData: CustomerInput,
    documentUrls?: { aadharCardUrl?: string; panCardUrl?: string }
  ): Promise<{ success: boolean; data: Customer }> {
    const payload = {
      ...customerData,
      ...documentUrls
    }

    return apiClient.post('/v1/customers/create-with-urls', payload)
  },

  // Update customer documents
  async updateCustomerDocuments(
    customerId: string,
    files: { aadharCard?: File[]; panCard?: File[] }
  ): Promise<{ success: boolean; data: Customer }> {
    const formData = new FormData()

    if (files.aadharCard) {
      files.aadharCard.forEach(file => {
        formData.append('aadharCard', file)
      })
    }

    if (files.panCard) {
      files.panCard.forEach(file => {
        formData.append('panCard', file)
      })
    }

    return apiClient.upload(`/v1/customers/${customerId}/documents`, formData)
  },
}