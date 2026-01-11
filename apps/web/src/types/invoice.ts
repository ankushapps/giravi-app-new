import { timestamp } from "@/utils/dateUtil"

export interface InvoiceItem {
  description: string
  weight: number
  rate: number
  total: number
}

export interface LoanDetails {
  loanAmount: number,
  loanDate: any,
  interestRate: number
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly'
  interestType: 'simple' | 'compound'
  tenure: number
  tenureType: 'days' | 'months'
  perPeriodInterest?: number
  totalInterest?: number
  maturityDate?: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  date: string | timestamp
  customerName: string
  customerAddress?: string
  customerMobile?: string
  items: InvoiceItem[]
  subtotal: number
  total: number
  loanDetails?: LoanDetails
  notes?: string
}

export interface InvoiceProps {
  invoice: Invoice
  onPrint?: () => void
}
