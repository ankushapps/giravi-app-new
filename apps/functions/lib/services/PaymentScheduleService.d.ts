import { PaymentSchedule, PaymentScheduleItem, Loan } from '../types';
export interface PaymentAllocation {
    transactionId: string;
    totalAmount: number;
    allocations: Array<{
        installmentIndex: number;
        principalPaid: number;
        interestPaid: number;
        totalPaid: number;
        isFullyPaid: boolean;
    }>;
    remainingAmount: number;
}
export declare class PaymentScheduleService {
    private db;
    private interestCalculationService;
    constructor();
    private getDb;
    /**
     * Generate and persist payment schedule for a loan
     * Requirements: 2.1, 10.1
     */
    generateAndSaveSchedule(loan: Loan): Promise<PaymentSchedule>;
    /**
     * Retrieve payment schedule for a loan
     * Requirements: 10.4, 12.4
     */
    getScheduleByLoanId(loanId: string, tenantId: string): Promise<PaymentSchedule | null>;
    /**
     * Update payment schedule after payment
     * Requirements: 4.6, 8.6, 10.2
     */
    updateScheduleWithPayment(loanId: string, tenantId: string, allocation: PaymentAllocation): Promise<PaymentSchedule>;
    /**
     * Regenerate schedule after top-up
     * Requirements: 9.3, 10.3
     */
    regenerateScheduleAfterTopUp(loan: Loan): Promise<PaymentSchedule>;
    /**
     * Get next unpaid installment
     * Requirements: 2.8
     */
    getNextUnpaidInstallment(schedule: PaymentSchedule): PaymentScheduleItem | null;
    /**
     * Get all overdue installments
     * Requirements: 6.1, 6.2, 6.3, 6.4, 6.8
     */
    getOverdueInstallments(schedule: PaymentSchedule): PaymentScheduleItem[];
    /**
     * Mark installments as paid based on allocation
     * Private helper method
     */
    private markInstallmentsAsPaid;
}
//# sourceMappingURL=PaymentScheduleService.d.ts.map