import { Timestamp } from 'firebase-admin/firestore';
import { Request } from 'express';
export interface Customer {
    id: string;
    tenantId: string;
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
export interface Item {
    itemName: string;
    itemType: string;
    itemWorth: number;
    netWeight: number;
    grossWeight: number;
    imageUrl?: string;
}
export interface Transaction {
    id: string;
    tenantId: string;
    loanId: string;
    transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
    date: Timestamp;
    amount: number;
    paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
    note?: string;
    outstandingInterestAtThatTime?: number;
    allocation?: {
        installmentsPaid?: number[];
        principalAllocated: number;
        interestAllocated: number;
        excessAmount: number;
    };
    createdAt: Timestamp;
    createdBy: string;
    updatedAt?: Timestamp;
    updatedBy?: string;
}
export interface TransactionInput {
    transactionType: 'interest payment' | 'principal payment' | 'top-up' | 'loan creation' | 'closure';
    date: string;
    amount: number;
    paidBy: 'cash' | 'UPI' | 'card' | 'bank transfer';
    note?: string;
}
export interface PerPeriodInterest {
    amount: number;
    displayText: string;
    displayShort: string;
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
export interface Loan {
    id: string;
    tenantId: string;
    customerId: string;
    customerName: string;
    customerMobile: string;
    loanDate: Timestamp;
    tenureType: 'days' | 'months';
    tenure: number;
    interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
    interestRate: number;
    interestType: 'simple' | 'compound';
    items: Item[];
    transactions: Transaction[];
    loanAmount: number;
    status: 'active' | 'closed' | 'defaulted';
    closureDate?: Timestamp;
    totalPaid: number;
    principalPaid: number;
    interestPaid: number;
    perPeriodInterest: number;
    perPeriodInterestDisplay: string;
    outstandingInterest: number;
    outstandingPrinciple: number;
    lastInterestAccrualDate?: Timestamp;
    lastInterestPaymentDate?: Timestamp;
    nextInterestDueDate?: Timestamp;
    interestHistory: InterestHistoryEntry[];
    createdAt: Timestamp;
    updatedAt: Timestamp;
}
export interface ItemInput {
    itemName: string;
    itemType: string;
    itemWorth: number;
    netWeight: number;
    grossWeight: number;
    itemImageUrl: string;
}
export interface LoanInput {
    customerId: string;
    customerFullName: string;
    customerMobile: string;
    loanDate: string;
    tenureType: 'days' | 'months';
    tenure: number;
    interestCalculationType: 'daywise' | '15-day wise' | 'monthly';
    interestRate: number;
    interestType: 'simple' | 'compound';
    items: ItemInput[];
    loanAmount: number;
}
export interface PaymentScheduleItem {
    installmentNumber: number;
    dueDate: Timestamp;
    principalAmount: number;
    interestAmount: number;
    totalAmount: number;
    isPaid: boolean;
    isPartiallyPaid: boolean;
    paidAmount: number;
    principalPaid: number;
    interestPaid: number;
    paidDate?: Timestamp;
    transactionIds: string[];
    isOverdue: boolean;
    daysOverdue: number;
}
export interface PaymentSchedule {
    id: string;
    loanId: string;
    tenantId: string;
    version: number;
    totalPrincipal: number;
    totalInterest: number;
    totalAmount: number;
    schedule: PaymentScheduleItem[];
    createdAt: Timestamp;
    updatedAt: Timestamp;
    isActive: boolean;
}
export interface FileUploads {
    aadharCard?: Express.Multer.File[];
    panCard?: Express.Multer.File[];
    itemImages?: Express.Multer.File[];
}
export interface DocumentUrls {
    aadharCardUrl: string;
    panCardUrl: string;
}
export interface Invoice {
    id: string;
    tenantId: string;
    invoiceNumber: string;
    date: Timestamp;
    customerName: string;
    address: string;
    mobile: string;
    items: InvoiceItemData[];
    totalAmount: number;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    createdBy: string;
    updatedBy?: string;
}
export interface InvoiceItemData {
    description: string;
    weight: number;
    rate: number;
    total: number;
}
export interface InvoiceInput {
    invoiceNumber: string;
    date: string;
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
export interface ValidationResult {
    isValid: boolean;
    errors: ValidationError[];
}
export interface ValidationError {
    field: string;
    message: string;
}
export interface AuthenticatedUser {
    uid: string;
    email?: string;
    tenantId: string;
    customClaims?: Record<string, any>;
}
export interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}
export declare class CustomValidationError extends Error {
    field: string;
    constructor(message: string, field: string);
}
export declare class NotFoundError extends Error {
    constructor(resource: string, id: string);
}
export declare class AuthenticationError extends Error {
    constructor(message: string);
}
export declare class AuthorizationError extends Error {
    constructor(message: string);
}
export declare class InsufficientPaymentError extends Error {
    constructor(required: number, provided: number);
}
export declare class LoanClosedError extends Error {
    constructor(loanId: string);
}
export declare class InvalidTransactionError extends Error {
    constructor(message: string);
}
export declare class ScheduleNotFoundError extends Error {
    constructor(loanId: string);
}
export declare class InterestAccrualError extends Error {
    constructor(loanId: string, message: string);
}
export declare class InvalidPeriodError extends Error {
    constructor(calculationType: string);
}
//# sourceMappingURL=index.d.ts.map