import { apiClient } from './api'
import { Transaction, TransactionInput } from '../types'

export const transactionService = {
  // Add transaction to a loan
  async addTransaction(
    loanId: string, 
    transactionData: TransactionInput
  ): Promise<{ success: boolean; data: Transaction }> {
    return apiClient.post(`/v1/loans/${loanId}/transactions`, transactionData)
  },

  // Get transactions for a loan (if needed in the future)
  async getLoanTransactions(loanId: string): Promise<{ success: boolean; data: Transaction[] }> {
    return apiClient.get(`/v1/loans/${loanId}/transactions`)
  },

  // Update transaction
  async updateTransaction(
    loanId: string,
    transactionId: string,
    transactionData: Partial<TransactionInput>
  ): Promise<{ success: boolean; data: Transaction }> {
    return apiClient.put(`/v1/loans/${loanId}/transactions/${transactionId}`, transactionData)
  },

  // Delete transaction
  async deleteTransaction(
    loanId: string,
    transactionId: string
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.delete(`/v1/loans/${loanId}/transactions/${transactionId}`)
  },
}