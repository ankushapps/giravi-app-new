import { Timestamp } from 'firebase-admin/firestore';
import { Request } from 'express';

// Customer related types
export interface Customer {
  id: string;
  tenantId: string; // Multi-tenancy: Each customer belongs to a tenant
  firstName: string;
  middleName?: string;
  lastName: string;
  address: string;
  mobile: string;
  alternateNumber?: string;
  email?: string;
  aadharCardUrl?: string;
  panCardUrl?: string;
  note?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CustomerInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  address: string;
  mobile: string;
  alternateNumber?: string;
  email?: string;
  note?: string;
}

// Item related types
export interface Item {
  itemName: string;
  itemType: string;
  itemWorth: number; // Value/worth of the item that user calculates manually
  netWeight: number; // in grams
  grossWeight: number; // in grams
  imageUrl?: string; // Optional - not all items have images
}

// Transaction related types
export interface Transaction {
  id: string;
  tenantId: string; // Multi-tenancy: Each transaction belongs to a tenant
  loanId: string; // For easier querying
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
  date: Timestamp;
  amount: number;
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string;
  outstandingInterestAtThatTime?: number;
  // Payment allocation details
  // Note: installmentsPaid is deprecated - we no longer use payment schedules
  allocation?: {
    installmentsPaid?: number[]; // Deprecated - kept for backward compatibility
    principalAllocated: number;
    interestAllocated: number;
    excessAmount: number;
  };
  
  // Metadata
  createdAt: Timestamp;
  createdBy: string; // User ID
  updatedAt?: Timestamp; // Optional - only present if transaction was updated
  updatedBy?: string; // Optional - only present if transaction was updated
}

export interface TransactionInput {
  transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
  date: string; // ISO date string, will be converted to Timestamp
  amount: number;
  paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
  note?: string;
}

// Per-period interest related types
export interface PerPeriodInterest {
  amount: number; // The per-period interest amount (e.g., 50 for ₹50/day)
  displayText: string; // Full display format (e.g., "₹50.00 per day")
  displayShort: string; // Short display format (e.g., "₹50/day")
}

export interface InterestAccrual {
  loanId: string;
  accrualDate: Timestamp;
  periodsElapsed: number;
  perPeriodInterest: number;
  accruedAmount: number;
  previousOutstanding: number;
  newOutstanding: number;
  calculationType: 'daywise' | '15-day wise' | 'monthly';
}

export interface InterestHistoryEntry {
  date: Timestamp;
  eventType: 'loan_creation' | 'principal_payment' | 'interest_payment' | 'top_up' | 'accrual';
  principal: number;
  perPeriodInterest: number;
  perPeriodInterestDisplay: string;
  note?: string;
}

export interface LoanSummaryWithPerPeriod {
  expected: {
    principal: number;
    totalInterest: number;
    perPeriodInterest: PerPeriodInterest;
  };
  paid: {
    principal: number;
    interest: number;
  };
  pending: {
    principal: number;
    accruedInterest: number;
    perPeriodInterest: PerPeriodInterest;
  };
  nextDueDate: Date;
  periodsElapsed: number;
}

// Loan related types
export interface Loan {
  id: string;
  tenantId: string; // Multi-tenancy: Each loan belongs to a tenant
  customerId: string;
  // Denormalized customer data for efficient queries (no extra reads needed)
  customerName: string; // Full name: firstName + lastName
  customerMobile: string;
  loanDate: Timestamp;
  tenureType: 'days' | 'months';
  tenure: number;
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
  interestRate: number;
  interestType: 'simple' | 'compound';
  items: Item[];
  transactions: Transaction[];
  loanAmount: number; // The actual loan amount that user enters manually
  
  // New fields for payment tracking
  status: 'active' | 'closed' | 'defaulted';
  closureDate?: Timestamp;
  totalPaid: number; // Cached for performance
  principalPaid: number; // Cached for performance
  interestPaid: number; // Cached for performance
  
  // Per-period interest tracking
  perPeriodInterest: number; // Cached per-period amount (e.g., 50 for ₹50/day)
  perPeriodInterestDisplay: string; // Cached display text (e.g., "₹50.00 per day")
  
  // Interest accrual tracking
  outstandingInterest: number; // Total interest accrued but not paid
  outstandingPrinciple: number;
  lastInterestAccrualDate?: Timestamp; // Last date interest was added
  lastInterestPaymentDate?: Timestamp; // Last date interest was paid
  nextInterestDueDate?: Timestamp; // Next date interest will be added
  
  // Historical tracking
  interestHistory: InterestHistoryEntry[];
  
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ItemInput {
  itemName: string;
  itemType: string;
  itemWorth: number; // Value/worth of the item that user calculates manually
  netWeight: number;
  grossWeight: number;
  itemImageUrl: string;
}

export interface LoanInput {
  customerId: string;
  customerFullName: string;
  customerMobile: string;
  loanDate: string; // ISO date string, will be converted to Timestamp
  tenureType: 'days' | 'months';
  tenure: number;
  interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
  interestRate: number;
  interestType: 'simple' | 'compound';
  items: ItemInput[];
  loanAmount: number; // The actual loan amount that user enters manually
}

// Payment Schedule related types
export interface PaymentScheduleItem {
  installmentNumber: number;
  dueDate: Timestamp;
  principalAmount: number;
  interestAmount: number;
  totalAmount: number;
  
  // Payment tracking
  isPaid: boolean;
  isPartiallyPaid: boolean;
  paidAmount: number;
  principalPaid: number;
  interestPaid: number;
  paidDate?: Timestamp;
  transactionIds: string[]; // Multiple transactions can pay one installment
  
  // Status
  isOverdue: boolean;
  daysOverdue: number;
}

export interface PaymentSchedule {
  id: string; // Auto-generated
  loanId: string;
  tenantId: string;
  version: number; // Incremented on regeneration (top-up)
  totalPrincipal: number;
  totalInterest: number;
  totalAmount: number;
  schedule: PaymentScheduleItem[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isActive: boolean; // Only latest version is active
}

// File upload related types
export interface FileUploads {
  aadharCard?: Express.Multer.File[];
  panCard?: Express.Multer.File[];
  itemImages?: Express.Multer.File[];
}

export interface DocumentUrls {
  aadharCardUrl: string;
  panCardUrl: string;
}

// Invoice related types
export interface Invoice {
  id: string;
  tenantId: string; // Multi-tenancy: Each invoice belongs to a tenant
  invoiceNumber: string;
  date: Timestamp;
  customerName: string;
  address: string;
  mobile: string;
  items: InvoiceItemData[];
  totalAmount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string; // User ID
  updatedBy?: string; // Optional - only present if invoice was updated
}

export interface InvoiceItemData {
  description: string;
  weight: number;
  rate: number;
  total: number;
}

export interface InvoiceInput {
  invoiceNumber: string;
  date: string; // ISO date string, will be converted to Timestamp
  customerName: string;
  address: string;
  mobile: string;
  items: InvoiceItemInput[];
}

export interface InvoiceItemInput {
  description: string;
  weight: number;
  rate: number;
}

// Pagination types
export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedCustomers {
  customers: Customer[];
  pagination: PaginationInfo;
}

export interface PaginatedInvoices {
  invoices: Invoice[];
  pagination: PaginationInfo;
}

export interface CustomerQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
}

// API Response types
export interface SuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
}

// Authentication types for multi-tenancy
export interface AuthenticatedUser {
  uid: string;
  email?: string;
  tenantId: string;
  customClaims?: Record<string, any>;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

// Custom Error classes
export class CustomValidationError extends Error {
  constructor(message: string, public field: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`);
    this.name = 'NotFoundError';
  }
}

export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

// Payment-related Error classes
export class InsufficientPaymentError extends Error {
  constructor(required: number, provided: number) {
    super(`Insufficient payment: required ${required}, provided ${provided}`);
    this.name = 'InsufficientPaymentError';
  }
}

export class LoanClosedError extends Error {
  constructor(loanId: string) {
    super(`Loan ${loanId} is already closed`);
    this.name = 'LoanClosedError';
  }
}

export class InvalidTransactionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidTransactionError';
  }
}

export class ScheduleNotFoundError extends Error {
  constructor(loanId: string) {
    super(`Payment schedule not found for loan ${loanId}`);
    this.name = 'ScheduleNotFoundError';
  }
}

// Per-period interest related Error classes
export class InterestAccrualError extends Error {
  constructor(loanId: string, message: string) {
    super(`Interest accrual failed for loan ${loanId}: ${message}`);
    this.name = 'InterestAccrualError';
  }
}

export class InvalidPeriodError extends Error {
  constructor(calculationType: string) {
    super(`Invalid period calculation for type: ${calculationType}`);
    this.name = 'InvalidPeriodError';
  }
}