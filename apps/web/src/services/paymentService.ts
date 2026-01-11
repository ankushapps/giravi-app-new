import { apiClient } from './api'
import { ApiResponse } from '../types'

// Payment-related types
export interface TransactionInput {
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure'
  date: string
  amount: number
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer'
  note?: string
}

export interface PaymentAllocation {
  transactionId: string
  totalAmount: number
  allocations: Array<{
    installmentIndex: number
    principalPaid: number
    interestPaid: number
    totalPaid: number
    isFullyPaid: boolean
  }>
  remainingAmount: number
}

export interface PaymentScheduleItem {
  installmentNumber: number
  dueDate: string
  principalAmount: number
  interestAmount: number
  totalAmount: number
  isPaid: boolean
  isPartiallyPaid: boolean
  paidAmount: number
  principalPaid: number
  interestPaid: number
  paidDate?: string
  transactionIds: string[]
  isOverdue: boolean
  daysOverdue: number
}

export interface PaymentSchedule {
  id: string
  loanId: string
  tenantId: string
  version: number
  totalPrincipal: number
  totalInterest: number
  totalAmount: number
  schedule: PaymentScheduleItem[]
  createdAt: string
  updatedAt: string
  isActive: boolean
}

export interface NextPaymentDue {
  installmentNumber: number
  dueDate: string
  principalAmount: number
  interestAmount: number
  totalAmount: number
}

export interface OverduePayment {
  installmentNumber: number
  dueDate: string
  principalAmount: number
  interestAmount: number
  totalAmount: number
  daysOverdue: number
}

export interface OverduePaymentsResponse {
  loanId: string
  overdueCount: number
  overdueInstallments: OverduePayment[]
}

export interface ClosureDetails {
  principalOutstanding: number
  interestOutstanding: number
  accruedInterest: number
  totalClosureAmount: number
}

export interface TopUpInput {
  amount: number
  transaction: TransactionInput
}

export interface ClosureInput {
  amount: number
  transaction: TransactionInput
}

export const paymentService = {
  /**
   * Record a payment transaction
   * POST /v1/loans/:loanId/transactions
   */
  async recordPayment(
    loanId: string,
    transactionInput: TransactionInput
  ): Promise<ApiResponse<{
    loan: any
    allocation: PaymentAllocation
    updatedSchedule: PaymentSchedule
  }>> {
    return apiClient.post(`/v1/loans/${loanId}/transactions`, transactionInput)
  },

  /**
   * Get payment schedule for a loan
   * GET /v1/loans/:loanId/payment-schedule
   */
  async getPaymentSchedule(loanId: string): Promise<ApiResponse<PaymentSchedule>> {
    return apiClient.get(`/v1/loans/${loanId}/payment-schedule`)
  },

  /**
   * Get next payment due
   * GET /v1/loans/:loanId/next-payment
   */
  async getNextPayment(loanId: string): Promise<ApiResponse<NextPaymentDue | null>> {
    return apiClient.get(`/v1/loans/${loanId}/next-payment`)
  },

  /**
   * Get overdue payments
   * GET /v1/loans/:loanId/overdue-payments
   */
  async getOverduePayments(loanId: string): Promise<ApiResponse<OverduePaymentsResponse>> {
    return apiClient.get(`/v1/loans/${loanId}/overdue-payments`)
  },

  /**
   * Get loan closure details
   * GET /v1/loans/:loanId/closure-details
   */
  async getClosureDetails(loanId: string): Promise<ApiResponse<ClosureDetails>> {
    return apiClient.get(`/v1/loans/${loanId}/closure-details`)
  },

  /**
   * Close a loan
   * POST /v1/loans/:loanId/close
   */
  async closeLoan(
    loanId: string,
    closureInput: ClosureInput
  ): Promise<ApiResponse<any>> {
    return apiClient.post(`/v1/loans/${loanId}/close`, closureInput)
  },

  /**
   * Process a top-up
   * POST /v1/loans/:loanId/top-up
   */
  async processTopUp(
    loanId: string,
    topUpInput: TopUpInput
  ): Promise<ApiResponse<{
    loan: any
    newSchedule: PaymentSchedule
  }>> {
    return apiClient.post(`/v1/loans/${loanId}/top-up`, topUpInput)
  },
}
