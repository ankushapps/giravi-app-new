import { timestamp } from "@/utils/dateUtil"

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data: T
  timestamp: string
}

export interface ApiError {
  success: false
  error: {
    code: string
    message: string
    details?: any
  }
  timestamp: string
}

// Customer Types
export interface Customer {
  id: string
  tenantId: string
  firstName: string
  middleName?: string
  lastName: string
  address: string
  mobile: string
  alternateNumber?: string
  email?: string
  aadharCardUrl?: string
  panCardUrl?: string
  note?: string
  createdAt: string
  updatedAt: string
}

export interface CustomerInput {
  firstName: string
  middleName?: string
  lastName: string
  address: string
  mobile: string
  alternateNumber?: string
  email?: string
  note?: string
}

// Loan Types (Updated to match backend structure)
export interface LoanItem {
  itemName: string
  itemType: string
  itemWorth: number
  netWeight: number
  grossWeight: number
  imageUrl: string
}

export interface LoanItemInput {
  itemName: string
  itemType: string
  itemWorth: number
  netWeight: number
  grossWeight: number
  itemImageUrl: string
}

export interface InterestHistoryEntry {
  date: string
  eventType: 'loan_creation' | 'principal_payment' | 'interest_payment' | 'top_up' | 'accrual'
  principal: number
  perPeriodInterest: number
  perPeriodInterestDisplay: string
  note?: string
}

export interface Loan {
  id: string
  tenantId: string
  customerName?: string
  customerMobile?: string
  customerId: string
  customer?: Customer
  loanDate: any
  tenureType: 'days' | 'months'
  tenure: number
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly'
  interestRate: number
  interestType: 'simple' | 'compound'
  items: LoanItem[]
  transactions: Transaction[]
  loanAmount: number
  status?: 'active' | 'closed' | 'defaulted'
  closureDate?: string
  totalPaid?: number
  principalPaid?: number
  interestPaid?: number

  // Per-period interest tracking
  perPeriodInterest?: number
  perPeriodInterestDisplay?: string

  // Interest accrual tracking
  outstandingInterest: number
  outstandingPrinciple: number
  lastInterestAccrualDate?: string
  lastInterestPaymentDate?: string

  // Historical tracking
  interestHistory?: InterestHistoryEntry[]

  createdAt: string
  updatedAt: string
}

export interface LoanInput {
  customerId: string
  customerFullName: string
  customerMobile: string
  loanDate: string
  tenureType: 'months' | 'days'
  tenure: number
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly'
  interestRate: number
  interestType: 'simple' | 'compound'
  items: LoanItemInput[]
  loanAmount: number
}

export interface LoanFormData extends LoanInput {
  itemImages?: File[]
}

export interface PaymentSchedule {
  installmentNumber: number
  dueDate: string
  principalAmount: number
  interestAmount: number
  totalAmount: number
  status: 'pending' | 'paid' | 'overdue'
}

// Transaction Types
export interface Transaction {
  id: string;
  tenantId: string;
  loanId: string;
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
  date: any;
  amount: number;
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string;
  allocation?: {
    installmentsPaid?: number[];
    principalAllocated: number;
    interestAllocated: number;
    excessAmount: number;
  };
  createdAt?: string;
  createdBy?: string;
}

export interface TransactionInput {
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
  amount: number
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string
  date?: any
}

// Invoice Types
export interface Invoice {
  id: string
  tenantId: string
  invoiceNumber: string
  date: string | timestamp
  customerName: string
  address: string
  mobile: string
  items: InvoiceItem[]
  totalAmount: number
  createdAt: string
  updatedAt: string
}

export interface InvoiceItem {
  description: string
  weight: number
  rate: number
  total: number
}

export interface InvoiceInput {
  invoiceNumber: string
  date: string
  customerName: string
  address: string
  mobile: string
  items: InvoiceItemInput[]
}

export interface InvoiceItemInput {
  description: string
  weight: number
  rate: number
}

export interface PaginatedInvoicesResponse {
  invoices: Invoice[]
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

// Interest Calculation Types
export interface InterestCalculationInput {
  principal: number
  interestRate: number
  tenure: number
  calculationType: 'flat' | 'reducing'
}

export interface InterestCalculationResult {
  monthlyPayment: number
  totalInterest: number
  totalAmount: number
  paymentSchedule: PaymentSchedule[]
}

// Dashboard Types
export interface DashboardStats {
  totalCustomers: number
  activeLoans: number
  totalLoanAmount: number
  totalCollections: number
  overdueLoans: number
  recentTransactions: Transaction[]
  recentLoans: Loan[]
}

export interface InterestIncomeStats {
  totalDailyInterestIncome: number
  totalMonthlyInterestIncome: number
  breakdown: {
    daywise: {
      count: number
      totalDailyInterest: number
    }
    fifteenDayWise: {
      count: number
      totalDailyInterest: number
    }
    monthly: {
      count: number
      totalDailyInterest: number
    }
  }
}

// Auth Types
export interface User {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
}

export interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  loginWithPhone: (phoneNumber: string, appVerifier: any) => Promise<any>
  verifyOtp: (verificationId: string, otp: string) => Promise<void>
  logout: () => Promise<void>
  getIdToken: () => Promise<string | null>
}

// Form Types
export interface FormField {
  name: string
  label: string
  type: 'text' | 'email' | 'tel' | 'number' | 'textarea' | 'select' | 'file'
  placeholder?: string
  required?: boolean
  options?: { value: string; label: string }[]
  validation?: {
    pattern?: RegExp
    min?: number
    max?: number
    minLength?: number
    maxLength?: number
  }
}

// UI Component Types
export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  children: React.ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
}

export interface InputProps {
  label?: string
  error?: string
  required?: boolean
  className?: string
}

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

// Table Types
export interface TableColumn<T> {
  key: keyof T | string
  label: string
  sortable?: boolean
  render?: (value: any, row: T) => React.ReactNode
  className?: string
}

export interface TableProps<T> {
  data: T[]
  columns: TableColumn<T>[]
  loading?: boolean
  emptyMessage?: string
  onRowClick?: (row: T) => void
}

// Pagination Types
export interface PaginationInfo {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationInfo
}

export interface PaginatedCustomersResponse {
  customers: Customer[]
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

export interface PaginatedLoansResponse {
  loans: Loan[]
  pagination: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
}

// File Upload Types
export interface FileUploadProps {
  accept?: string
  multiple?: boolean
  maxSize?: number
  onUpload: (files: File[]) => void
  loading?: boolean
  error?: string
}

export interface UploadedFile {
  name: string
  url: string
  size: number
  type: string
  uploadedAt: string
}