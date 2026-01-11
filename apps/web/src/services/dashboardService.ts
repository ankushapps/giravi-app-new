import { apiClient } from './api'
import { ApiResponse, DashboardStats, Loan, Transaction, InterestIncomeStats } from '../types'

export const dashboardService = {
  // Get dashboard statistics
  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await apiClient.get<ApiResponse<DashboardStats>>('/v1/dashboard/stats')
    return response.data
  },

  // Get interest income statistics
  getInterestIncome: async (): Promise<InterestIncomeStats> => {
    const response = await apiClient.get<ApiResponse<InterestIncomeStats>>('/v1/dashboard/interest-income')
    return response.data
  },

  // Get total daily interest income
  getDailyInterest: async (): Promise<number> => {
    const response = await apiClient.get<ApiResponse<{ totalDailyInterestIncome: number }>>('/v1/dashboard/daily-interest')
    return response.data.totalDailyInterestIncome
  },

  // Get projected monthly interest income
  getMonthlyInterest: async (): Promise<number> => {
    const response = await apiClient.get<ApiResponse<{ totalMonthlyInterestIncome: number }>>('/v1/dashboard/monthly-interest')
    return response.data.totalMonthlyInterestIncome
  },

  // Get recent activity (loans and transactions)
  getRecentActivity: async (limit: number = 10): Promise<{
    recentLoans: Loan[]
    recentTransactions: Transaction[]
  }> => {
    const response = await apiClient.get<ApiResponse<any>>(
      `/v1/dashboard/recent-activity?limit=${limit}`
    )
    return response.data
  },

  // Get analytics data for charts
  getAnalytics: async (period: 'week' | 'month' | 'quarter' | 'year' = 'month'): Promise<{
    loanTrends: Array<{ date: string; amount: number; count: number }>
    paymentTrends: Array<{ date: string; amount: number; count: number }>
    customerGrowth: Array<{ date: string; count: number }>
    loansByStatus: Array<{ status: string; count: number; amount: number }>
    transactionsByType: Array<{ type: string; count: number; amount: number }>
  }> => {
    const response = await apiClient.get<ApiResponse<any>>(
      `/v1/dashboard/analytics?period=${period}`
    )
    return response.data
  },

  // Get overdue loans summary
  getOverdueLoans: async (): Promise<{
    count: number
    totalAmount: number
    loans: Array<{
      id: string
      customerName: string
      amount: number
      dueDate: string
      daysPastDue: number
    }>
  }> => {
    const response = await apiClient.get<ApiResponse<any>>('/v1/dashboard/overdue-loans')
    return response.data
  },

  // Get upcoming payments
  getUpcomingPayments: async (days: number = 7): Promise<Array<{
    loanId: string
    customerName: string
    amount: number
    dueDate: string
    daysUntilDue: number
  }>> => {
    const response = await apiClient.get<ApiResponse<any>>(
      `/v1/dashboard/upcoming-payments?days=${days}`
    )
    return response.data
  },

  // Get performance metrics
  getPerformanceMetrics: async (): Promise<{
    collectionRate: number
    defaultRate: number
    averageLoanAmount: number
    averageInterestRate: number
    portfolioGrowth: number
    customerRetention: number
  }> => {
    const response = await apiClient.get<ApiResponse<any>>('/v1/dashboard/performance')
    return response.data
  },
}

export default dashboardService