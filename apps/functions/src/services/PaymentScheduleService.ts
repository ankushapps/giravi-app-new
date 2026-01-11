import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { randomUUID } from 'crypto';
import {
  PaymentSchedule,
  PaymentScheduleItem,
  Loan,
  ScheduleNotFoundError
} from '../types';
import { InterestCalculationService } from './InterestCalculationService';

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

export class PaymentScheduleService {
  private db: FirebaseFirestore.Firestore | null = null;
  private interestCalculationService: InterestCalculationService;

  constructor() {
    this.interestCalculationService = new InterestCalculationService();
  }

  private getDb() {
    if (!this.db) {
      this.db = getFirestore();
    }
    return this.db;
  }

  /**
   * Generate and persist payment schedule for a loan
   * Requirements: 2.1, 10.1
   */
  async generateAndSaveSchedule(loan: Loan): Promise<PaymentSchedule> {
    // Generate schedule using InterestCalculationService
    const generatedSchedule = this.interestCalculationService.generatePaymentSchedule(loan);
    
    // Create PaymentSchedule document
    const scheduleId = randomUUID();
    const now = Timestamp.now();
    
    const paymentSchedule: PaymentSchedule = {
      id: scheduleId,
      loanId: loan.id,
      tenantId: loan.tenantId,
      version: 1,
      totalPrincipal: generatedSchedule.totalPrincipal,
      totalInterest: generatedSchedule.totalInterest,
      totalAmount: generatedSchedule.totalAmount,
      schedule: generatedSchedule.schedule.map((item, index) => ({
        installmentNumber: index + 1,
        dueDate: Timestamp.fromDate(item.dueDate),
        principalAmount: item.principalAmount,
        interestAmount: item.interestAmount,
        totalAmount: item.totalAmount,
        isPaid: false,
        isPartiallyPaid: false,
        paidAmount: 0,
        principalPaid: 0,
        interestPaid: 0,
        transactionIds: [],
        isOverdue: false,
        daysOverdue: 0
      })),
      createdAt: now,
      updatedAt: now,
      isActive: true
    };
    
    // Save to Firestore
    await this.getDb().collection('paymentSchedules').doc(scheduleId).set(paymentSchedule);
    
    return paymentSchedule;
  }

  /**
   * Retrieve payment schedule for a loan
   * Requirements: 10.4, 12.4
   */
  async getScheduleByLoanId(loanId: string, tenantId: string): Promise<PaymentSchedule | null> {
    try {
      const snapshot = await this.getDb()
        .collection('paymentSchedules')
        .where('loanId', '==', loanId)
        .where('isActive', '==', true)
        .where('tenantId', '==', tenantId)
        .limit(1)
        .get();
      
      if (snapshot.empty) {
        return null;
      }
      
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() } as PaymentSchedule;
    } catch (error) {
      throw new Error(`Failed to retrieve payment schedule: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update payment schedule after payment
   * Requirements: 4.6, 8.6, 10.2
   */
  async updateScheduleWithPayment(
    loanId: string,
    tenantId: string,
    allocation: PaymentAllocation
  ): Promise<PaymentSchedule> {
    // Fetch current schedule
    const schedule = await this.getScheduleByLoanId(loanId, tenantId);
    
    if (!schedule) {
      throw new ScheduleNotFoundError(loanId);
    }
    
    // Mark installments as paid based on allocation
    this.markInstallmentsAsPaid(schedule, allocation);
    
    // Update schedule in Firestore
    schedule.updatedAt = Timestamp.now();
    await this.getDb().collection('paymentSchedules').doc(schedule.id).set(schedule);
    
    return schedule;
  }

  /**
   * Regenerate schedule after top-up
   * Requirements: 9.3, 10.3
   */
  async regenerateScheduleAfterTopUp(
    loan: Loan
  ): Promise<PaymentSchedule> {
    // Mark current schedule as inactive
    const currentSchedule = await this.getScheduleByLoanId(loan.id, loan.tenantId);
    
    if (currentSchedule) {
      currentSchedule.isActive = false;
      currentSchedule.updatedAt = Timestamp.now();
      await this.getDb().collection('paymentSchedules').doc(currentSchedule.id).set(currentSchedule);
    }
    
    // Generate new schedule with updated principal (loan already has updated loanAmount)
    const newSchedule = await this.generateAndSaveSchedule(loan);
    newSchedule.version = currentSchedule ? currentSchedule.version + 1 : 1;
    
    // Update version in Firestore
    await this.getDb().collection('paymentSchedules').doc(newSchedule.id).set(newSchedule);
    
    return newSchedule;
  }

  /**
   * Get next unpaid installment
   * Requirements: 2.8
   */
  getNextUnpaidInstallment(schedule: PaymentSchedule): PaymentScheduleItem | null {
    const unpaidInstallment = schedule.schedule.find(item => !item.isPaid);
    return unpaidInstallment || null;
  }

  /**
   * Get all overdue installments
   * Requirements: 6.1, 6.2, 6.3, 6.4, 6.8
   */
  getOverdueInstallments(schedule: PaymentSchedule): PaymentScheduleItem[] {
    const now = new Date();
    
    return schedule.schedule.filter(item => {
      if (item.isPaid) return false;
      
      const dueDate = item.dueDate.toDate();
      const isOverdue = dueDate < now;
      
      if (isOverdue) {
        const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
        item.isOverdue = true;
        item.daysOverdue = daysOverdue;
      }
      
      return isOverdue;
    });
  }

  /**
   * Mark installments as paid based on allocation
   * Private helper method
   */
  private markInstallmentsAsPaid(
    schedule: PaymentSchedule,
    allocation: PaymentAllocation
  ): void {
    allocation.allocations.forEach(alloc => {
      const installment = schedule.schedule[alloc.installmentIndex];
      
      if (installment) {
        installment.principalPaid += alloc.principalPaid;
        installment.interestPaid += alloc.interestPaid;
        installment.paidAmount += alloc.totalPaid;
        
        if (!installment.transactionIds.includes(allocation.transactionId)) {
          installment.transactionIds.push(allocation.transactionId);
        }
        
        if (alloc.isFullyPaid) {
          installment.isPaid = true;
          installment.isPartiallyPaid = false;
          installment.paidDate = Timestamp.now();
        } else {
          installment.isPartiallyPaid = true;
        }
      }
    });
  }
}
