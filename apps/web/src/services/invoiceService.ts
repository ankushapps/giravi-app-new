import { apiClient } from './api'
import { Invoice, InvoiceInput, PaginatedInvoicesResponse } from '../types'

export const invoiceService = {
  /**
   * Create a new invoice
   * @param invoiceData - Invoice data to create
   * @returns Promise with success status and created invoice
   */
  async createInvoice(
    invoiceData: InvoiceInput
  ): Promise<{ success: boolean; data: Invoice }> {
    try {
      return await apiClient.post('/v1/invoices', invoiceData)
    } catch (error) {
      console.error('Error creating invoice:', error)
      throw error
    }
  },

  /**
   * Get invoice by ID
   * @param id - Invoice ID
   * @returns Promise with success status and invoice data
   */
  async getInvoiceById(id: string): Promise<{ success: boolean; data: Invoice }> {
    try {
      return await apiClient.get(`/v1/invoices/${id}`)
    } catch (error) {
      console.error(`Error fetching invoice ${id}:`, error)
      throw error
    }
  },

  /**
   * Get all invoices with pagination
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   * @returns Promise with success status and paginated invoices
   */
  async getAllInvoices(
    page: number = 1,
    limit: number = 10
  ): Promise<{ success: boolean; data: PaginatedInvoicesResponse }> {
    try {
      return await apiClient.get(`/v1/invoices?page=${page}&limit=${limit}`)
    } catch (error) {
      console.error('Error fetching invoices:', error)
      throw error
    }
  },

  /**
   * Get next invoice number for the tenant
   * @returns Promise with success status and next invoice number
   */
  async getNextInvoiceNumber(): Promise<{ success: boolean; data: { nextInvoiceNumber: string } }> {
    try {
      return await apiClient.get('/v1/invoices/next-number')
    } catch (error) {
      console.error('Error fetching next invoice number:', error)
      throw error
    }
  },
}
