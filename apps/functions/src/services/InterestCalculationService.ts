import { Loan, Transaction, PerPeriodInterest, InterestAccrual, LoanSummaryWithPerPeriod, ValidationResult, ValidationError } from '../types';
import { Timestamp } from 'firebase-admin/firestore';

export interface AccruedInterest {
    fromDate: Date;
    toDate: Date;
    daysElapsed: number;
    principalAmount: number;
    accruedInterest: number;
    dailyInterestRate: number;
}

export interface PaymentScheduleItem {
    dueDate: Date;
    principalAmount: number;
    interestAmount: number;
    totalAmount: number;
    isPaid: boolean;
    paidDate?: Date;
    paidAmount?: number;
}

export interface PaymentSchedule {
    loanId: string;
    tenantId: string;
    totalPrincipal: number;
    totalInterest: number;
    totalAmount: number;
    schedule: PaymentScheduleItem[];
    createdAt: Date;
}

export interface InterestCalculationResult {
    totalInterest: number;
    totalAmount: number;
    dailyInterest: number;
    monthlyInterest: number;
    effectiveRate: number;
}

export class InterestCalculationService {
    /**
     * Calculate interest based on loan parameters
     */
    calculateInterest(
        principal: number,
        interestRate: number,
        tenure: number,
        tenureType: 'days' | 'months',
        interestType: 'simple' | 'compound',
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): InterestCalculationResult {
        // Convert tenure to days for consistent calculation
        const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;

        let totalInterest: number;
        let dailyInterest: number;
        let monthlyInterest: number;
        let effectiveRate: number;

        if (interestType === 'simple') {
            totalInterest = this.calculateSimpleInterest(
                principal,
                interestRate,
                tenureInDays,
                calculationType
            );
        } else {
            totalInterest = this.calculateCompoundInterest(
                principal,
                interestRate,
                tenureInDays,
                calculationType
            );
        }

        // Calculate daily and monthly interest rates
        dailyInterest = (principal * interestRate) / (100 * 365);
        monthlyInterest = (principal * interestRate) / (100 * 12);
        effectiveRate = (totalInterest / principal) * 100;

        return {
            totalInterest,
            totalAmount: principal + totalInterest,
            dailyInterest,
            monthlyInterest,
            effectiveRate
        };
    }

    /**
     * Calculate simple interest
     */
    private calculateSimpleInterest(
        principal: number,
        rate: number,
        tenureInDays: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        switch (calculationType) {
            case 'daywise':
                // Daily interest calculation: P * R * T / (100 * 365)
                return (principal * rate * tenureInDays) / (100 * 365);

            case '15-day wise':
                // 15-day period interest: P * R * (T/15) / (100 * 24)
                const periods = Math.ceil(tenureInDays / 15);
                return (principal * rate * periods) / (100 * 24);

            case 'monthly':
                // Monthly interest: P * R * (T/30) / (100 * 12)
                const months = Math.ceil(tenureInDays / 30);
                return (principal * rate * months) / (100 * 12);

            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
    }

    /**
     * Calculate compound interest
     */
    private calculateCompoundInterest(
        principal: number,
        rate: number,
        tenureInDays: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        let compoundingFrequency: number;
        let timeInYears: number;

        switch (calculationType) {
            case 'daywise':
                compoundingFrequency = 365; // Daily compounding
                timeInYears = tenureInDays / 365;
                break;

            case '15-day wise':
                compoundingFrequency = 24; // 24 periods per year (15-day periods)
                timeInYears = tenureInDays / 365;
                break;

            case 'monthly':
                compoundingFrequency = 12; // Monthly compounding
                timeInYears = tenureInDays / 365;
                break;

            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }

        // Compound interest formula: A = P(1 + r/n)^(nt) - P
        const amount = principal * Math.pow(
            (1 + rate / (100 * compoundingFrequency)),
            compoundingFrequency * timeInYears
        );

        return amount - principal;
    }

    /**
     * Generate payment schedule for a loan
     */
    generatePaymentSchedule(loan: Loan): PaymentSchedule {
        const interestResult = this.calculateInterest(
            loan.loanAmount,
            loan.interestRate,
            loan.tenure,
            loan.tenureType,
            loan.interestType,
            loan.interestCalculationType
        );

        const schedule: PaymentScheduleItem[] = [];
        const loanStartDate = loan.loanDate.toDate();

        // Generate schedule based on calculation type
        switch (loan.interestCalculationType) {
            case 'daywise':
                this.generateDailySchedule(loan, interestResult, loanStartDate, schedule);
                break;

            case '15-day wise':
                this.generateBiMonthlySchedule(loan, interestResult, loanStartDate, schedule);
                break;

            case 'monthly':
                this.generateMonthlySchedule(loan, interestResult, loanStartDate, schedule);
                break;
        }

        // Mark payments as paid based on existing transactions
        this.markPaidPayments(schedule, loan.transactions);

        return {
            loanId: loan.id,
            tenantId: loan.tenantId,
            totalPrincipal: loan.loanAmount,
            totalInterest: interestResult.totalInterest,
            totalAmount: interestResult.totalAmount,
            schedule,
            createdAt: new Date()
        };
    }

    /**
     * Generate daily payment schedule
     */
    private generateDailySchedule(
        loan: Loan,
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInDays = loan.tenureType === 'months' ? loan.tenure * 30 : loan.tenure;
        const dailyInterest = interestResult.dailyInterest;
        const principalPerDay = loan.loanAmount / tenureInDays;

        for (let day = 1; day <= tenureInDays; day++) {
            const dueDate = new Date(startDate);
            dueDate.setDate(startDate.getDate() + day);

            schedule.push({
                dueDate,
                principalAmount: principalPerDay,
                interestAmount: dailyInterest,
                totalAmount: principalPerDay + dailyInterest,
                isPaid: false
            });
        }
    }

    /**
     * Generate bi-monthly (15-day) payment schedule
     */
    private generateBiMonthlySchedule(
        loan: Loan,
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInDays = loan.tenureType === 'months' ? loan.tenure * 30 : loan.tenure;
        const periods = Math.ceil(tenureInDays / 15);
        const interestPerPeriod = interestResult.totalInterest / periods;
        const principalPerPeriod = loan.loanAmount / periods;

        for (let period = 1; period <= periods; period++) {
            const dueDate = new Date(startDate);
            dueDate.setDate(startDate.getDate() + (period * 15));

            schedule.push({
                dueDate,
                principalAmount: principalPerPeriod,
                interestAmount: interestPerPeriod,
                totalAmount: principalPerPeriod + interestPerPeriod,
                isPaid: false
            });
        }
    }

    /**
     * Generate monthly payment schedule
     */
    private generateMonthlySchedule(
        loan: Loan,
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInMonths = loan.tenureType === 'months' ? loan.tenure : Math.ceil(loan.tenure / 30);
        const interestPerMonth = interestResult.totalInterest / tenureInMonths;
        const principalPerMonth = loan.loanAmount / tenureInMonths;

        for (let month = 1; month <= tenureInMonths; month++) {
            const dueDate = new Date(startDate);
            dueDate.setMonth(startDate.getMonth() + month);

            schedule.push({
                dueDate,
                principalAmount: principalPerMonth,
                interestAmount: interestPerMonth,
                totalAmount: principalPerMonth + interestPerMonth,
                isPaid: false
            });
        }
    }

    /**
     * Mark payments as paid based on existing transactions
     */
    private markPaidPayments(schedule: PaymentScheduleItem[], transactions: Transaction[]): void {
        // Filter relevant payment transactions (exclude loan creation)
        const paymentTransactions = transactions.filter(t =>
            t.transactionType === 'interest payment' ||
            t.transactionType === 'principal payment'
        );

        // Sort transactions by date
        paymentTransactions.sort((a, b) => a.date.toMillis() - b.date.toMillis());

        let remainingPayments = [...schedule];

        for (const transaction of paymentTransactions) {
            const transactionDate = transaction.date.toDate();

            // Find the closest unpaid payment
            const unpaidPayment = remainingPayments.find(p => !p.isPaid);

            if (unpaidPayment) {
                unpaidPayment.isPaid = true;
                unpaidPayment.paidDate = transactionDate;
                unpaidPayment.paidAmount = transaction.amount;
            }
        }
    }

    /**
     * Calculate next payment due date and amount
     */
    getNextPaymentDue(loan: Loan): { dueDate: Date; amount: number } | null {
        const schedule = this.generatePaymentSchedule(loan);
        const nextPayment = schedule.schedule.find(p => !p.isPaid);

        if (!nextPayment) {
            return null; // All payments completed
        }

        return {
            dueDate: nextPayment.dueDate,
            amount: nextPayment.totalAmount
        };
    }

    /**
     * Calculate outstanding balance
     */
    calculateOutstandingBalance(loan: Loan): {
        principalOutstanding: number;
        interestOutstanding: number;
        totalOutstanding: number;
        paidPrincipal: number;
        paidInterest: number;
        totalPaid: number;
    } {
        const schedule = this.generatePaymentSchedule(loan);

        let paidPrincipal = 0;
        let paidInterest = 0;

        schedule.schedule.forEach(payment => {
            if (payment.isPaid) {
                paidPrincipal += payment.principalAmount;
                paidInterest += payment.interestAmount;
            }
        });

        const principalOutstanding = loan.loanAmount - paidPrincipal;
        const interestOutstanding = schedule.totalInterest - paidInterest;
        const totalOutstanding = principalOutstanding + interestOutstanding;
        const totalPaid = paidPrincipal + paidInterest;

        return {
            principalOutstanding,
            interestOutstanding,
            totalOutstanding,
            paidPrincipal,
            paidInterest,
            totalPaid
        };
    }

    /**
     * Calculate overdue payments
     */
    getOverduePayments(loan: Loan): PaymentScheduleItem[] {
        const schedule = this.generatePaymentSchedule(loan);
        const today = new Date();

        return schedule.schedule.filter(payment =>
            !payment.isPaid && payment.dueDate < today
        );
    }

    /**
     * Validate interest calculation parameters
     */
    validateInterestParameters(
        principal: number,
        interestRate: number,
        tenure: number,
        tenureType: 'days' | 'months',
        interestType: 'simple' | 'compound',
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

        if (principal <= 0) {
            errors.push('Principal amount must be greater than zero');
        }

        if (interestRate <= 0 || interestRate > 100) {
            errors.push('Interest rate must be between 0 and 100');
        }

        if (tenure <= 0) {
            errors.push('Tenure must be greater than zero');
        }

        if (!['days', 'months'].includes(tenureType)) {
            errors.push('Tenure type must be either "days" or "months"');
        }

        if (!['simple', 'compound'].includes(interestType)) {
            errors.push('Interest type must be either "simple" or "compound"');
        }

        if (!['daywise', '15-day wise', 'monthly'].includes(calculationType)) {
            errors.push('Calculation type must be "daywise", "15-day wise", or "monthly"');
        }

        // Business rule validations
        if (tenureType === 'days' && tenure > 3650) { // 10 years
            errors.push('Tenure cannot exceed 10 years (3650 days)');
        }

        if (tenureType === 'months' && tenure > 120) { // 10 years
            errors.push('Tenure cannot exceed 10 years (120 months)');
        }

        if (principal > 10000000) { // 1 crore
            errors.push('Principal amount cannot exceed 1 crore');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Calculate accrued interest from last payment to current date for ongoing loans
     * Handles different calculation types (daywise, 15-day wise, monthly)
     */
    calculateAccruedInterest(
        loan: Loan,
        lastPaymentDate: Date,
        currentDate: Date
    ): AccruedInterest {
        // Calculate days elapsed
        const daysElapsed = Math.floor(
            (currentDate.getTime() - lastPaymentDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Handle edge case: no days elapsed
        if (daysElapsed <= 0) {
            return {
                fromDate: lastPaymentDate,
                toDate: currentDate,
                daysElapsed: 0,
                principalAmount: loan.loanAmount,
                accruedInterest: 0,
                dailyInterestRate: 0
            };
        }

        // Calculate accrued interest based on calculation type
        const accruedInterest = this.calculateInterestForPeriod(
            loan.loanAmount,
            loan.interestRate,
            lastPaymentDate,
            currentDate,
            loan.interestType,
            loan.interestCalculationType
        );

        // Calculate daily interest rate for reference
        const dailyInterestRate = (loan.loanAmount * loan.interestRate) / (100 * 365);

        return {
            fromDate: lastPaymentDate,
            toDate: currentDate,
            daysElapsed,
            principalAmount: loan.loanAmount,
            accruedInterest,
            dailyInterestRate
        };
    }

    /**
     * Calculate pro-rated interest for partial periods
     * Supports all calculation types and handles edge cases
     */
    calculateProRatedInterest(
        principal: number,
        interestRate: number,
        days: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        // Handle edge cases
        if (days <= 0 || principal <= 0 || interestRate <= 0) {
            return 0;
        }

        // Prevent negative values
        if (days < 0 || principal < 0 || interestRate < 0) {
            return 0;
        }

        switch (calculationType) {
            case 'daywise':
                // Daily interest: P * R * days / (100 * 365)
                return (principal * interestRate * days) / (100 * 365);

            case '15-day wise':
                // Pro-rated for 15-day periods
                // Calculate fraction of 15-day period
                const periodsElapsed = days / 15;
                // Interest per full period: P * R / (100 * 24)
                const interestPerPeriod = (principal * interestRate) / (100 * 24);
                return interestPerPeriod * periodsElapsed;

            case 'monthly':
                // Pro-rated for monthly periods
                // Calculate fraction of month (using 30 days)
                const monthsElapsed = days / 30;
                // Interest per full month: P * R / (100 * 12)
                const interestPerMonth = (principal * interestRate) / (100 * 12);
                return interestPerMonth * monthsElapsed;

            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
    }

    /**
     * Calculate interest for specific date range
     * Supports both simple and compound interest with all calculation frequencies
     */
    calculateInterestForPeriod(
        principal: number,
        interestRate: number,
        startDate: Date,
        endDate: Date,
        interestType: 'simple' | 'compound',
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        // Calculate days in period
        const daysInPeriod = Math.floor(
            (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Handle edge case: no days or negative days
        if (daysInPeriod <= 0) {
            return 0;
        }

        if (interestType === 'simple') {
            // Use pro-rated interest calculation for simple interest
            return this.calculateProRatedInterest(
                principal,
                interestRate,
                daysInPeriod,
                calculationType
            );
        } else {
            // Compound interest calculation
            let compoundingFrequency: number;
            let timeInYears: number;

            switch (calculationType) {
                case 'daywise':
                    compoundingFrequency = 365; // Daily compounding
                    timeInYears = daysInPeriod / 365;
                    break;

                case '15-day wise':
                    compoundingFrequency = 24; // 24 periods per year (15-day periods)
                    timeInYears = daysInPeriod / 365;
                    break;

                case 'monthly':
                    compoundingFrequency = 12; // Monthly compounding
                    timeInYears = daysInPeriod / 365;
                    break;

                default:
                    throw new Error(`Unsupported calculation type: ${calculationType}`);
            }

            // Compound interest formula: A = P(1 + r/n)^(nt) - P
            const amount = principal * Math.pow(
                (1 + interestRate / (100 * compoundingFrequency)),
                compoundingFrequency * timeInYears
            );

            return amount - principal;
        }
    }

    /**
     * Recalculate schedule after top-up with new principal
     * Adjusts remaining installments while maintaining original interest rate and calculation type
     */
    recalculateScheduleWithNewPrincipal(
        originalLoan: Loan,
        newPrincipal: number,
        remainingTenure: number
    ): PaymentSchedule {
        // Calculate new interest with updated principal
        const interestResult = this.calculateInterest(
            newPrincipal,
            originalLoan.interestRate,
            remainingTenure,
            originalLoan.tenureType,
            originalLoan.interestType,
            originalLoan.interestCalculationType
        );

        const schedule: PaymentScheduleItem[] = [];
        const startDate = new Date(); // Start from current date for remaining tenure

        // Generate schedule based on calculation type
        switch (originalLoan.interestCalculationType) {
            case 'daywise':
                this.generateDailyScheduleForTopUp(
                    newPrincipal,
                    remainingTenure,
                    originalLoan.tenureType,
                    interestResult,
                    startDate,
                    schedule
                );
                break;

            case '15-day wise':
                this.generateBiMonthlyScheduleForTopUp(
                    newPrincipal,
                    remainingTenure,
                    originalLoan.tenureType,
                    interestResult,
                    startDate,
                    schedule
                );
                break;

            case 'monthly':
                this.generateMonthlyScheduleForTopUp(
                    newPrincipal,
                    remainingTenure,
                    originalLoan.tenureType,
                    interestResult,
                    startDate,
                    schedule
                );
                break;
        }

        return {
            loanId: originalLoan.id,
            tenantId: originalLoan.tenantId,
            totalPrincipal: newPrincipal,
            totalInterest: interestResult.totalInterest,
            totalAmount: interestResult.totalAmount,
            schedule,
            createdAt: new Date()
        };
    }

    /**
     * Generate daily schedule for top-up (helper method)
     */
    private generateDailyScheduleForTopUp(
        principal: number,
        tenure: number,
        tenureType: 'days' | 'months',
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;
        const dailyInterest = interestResult.dailyInterest;
        const principalPerDay = principal / tenureInDays;

        for (let day = 1; day <= tenureInDays; day++) {
            const dueDate = new Date(startDate);
            dueDate.setDate(startDate.getDate() + day);

            schedule.push({
                dueDate,
                principalAmount: principalPerDay,
                interestAmount: dailyInterest,
                totalAmount: principalPerDay + dailyInterest,
                isPaid: false
            });
        }
    }

    /**
     * Generate bi-monthly schedule for top-up (helper method)
     */
    private generateBiMonthlyScheduleForTopUp(
        principal: number,
        tenure: number,
        tenureType: 'days' | 'months',
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInDays = tenureType === 'months' ? tenure * 30 : tenure;
        const periods = Math.ceil(tenureInDays / 15);
        const interestPerPeriod = interestResult.totalInterest / periods;
        const principalPerPeriod = principal / periods;

        for (let period = 1; period <= periods; period++) {
            const dueDate = new Date(startDate);
            dueDate.setDate(startDate.getDate() + (period * 15));

            schedule.push({
                dueDate,
                principalAmount: principalPerPeriod,
                interestAmount: interestPerPeriod,
                totalAmount: principalPerPeriod + interestPerPeriod,
                isPaid: false
            });
        }
    }

    /**
     * Generate monthly schedule for top-up (helper method)
     */
    private generateMonthlyScheduleForTopUp(
        principal: number,
        tenure: number,
        tenureType: 'days' | 'months',
        interestResult: InterestCalculationResult,
        startDate: Date,
        schedule: PaymentScheduleItem[]
    ): void {
        const tenureInMonths = tenureType === 'months' ? tenure : Math.ceil(tenure / 30);
        const interestPerMonth = interestResult.totalInterest / tenureInMonths;
        const principalPerMonth = principal / tenureInMonths;

        for (let month = 1; month <= tenureInMonths; month++) {
            const dueDate = new Date(startDate);
            dueDate.setMonth(startDate.getMonth() + month);

            schedule.push({
                dueDate,
                principalAmount: principalPerMonth,
                interestAmount: interestPerMonth,
                totalAmount: principalPerMonth + interestPerMonth,
                isPaid: false
            });
        }
    }

    /**
     * Calculate per-period interest amount
     * Formula: (Principal × Rate) / 100
     * Subtask 2.1
     */
    calculatePerPeriodInterest(
        principal: number,
        interestRate: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): PerPeriodInterest {
        // Calculate per-period amount using formula: (Principal × Rate) / 100
        const perPeriodAmount = (principal * interestRate) / 100;
        
        let periodText: string;
        let shortText: string;
        
        switch (calculationType) {
            case 'daywise':
                periodText = 'per day';
                shortText = '/day';
                break;
            case '15-day wise':
                periodText = 'per 15 days';
                shortText = '/15 days';
                break;
            case 'monthly':
                periodText = 'per month';
                shortText = '/month';
                break;
            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
        
        return {
            amount: perPeriodAmount,
            displayText: `₹${perPeriodAmount.toFixed(2)} ${periodText}`,
            displayShort: `₹${Math.round(perPeriodAmount)}${shortText}`
        };
    }

    /**
     * Calculate total interest for full tenure
     * Subtask 2.2
     */
    calculateTotalInterestForTenure(
        perPeriodInterest: PerPeriodInterest,
        tenure: number,
        tenureType: 'days' | 'months',
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        let numberOfPeriods: number;
        
        switch (calculationType) {
            case 'daywise':
                // Convert tenure to days
                numberOfPeriods = tenureType === 'days' ? tenure : tenure * 30;
                break;
            case '15-day wise':
                // Convert tenure to days, then to 15-day periods
                const daysTotal = tenureType === 'days' ? tenure : tenure * 30;
                numberOfPeriods = Math.ceil(daysTotal / 15);
                break;
            case 'monthly':
                // Convert tenure to months
                numberOfPeriods = tenureType === 'months' ? tenure : Math.ceil(tenure / 30);
                break;
            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
        
        return perPeriodInterest.amount * numberOfPeriods;
    }

    /**
     * Calculate periods elapsed based on calculation type
     * Subtask 2.4
     */
    calculatePeriodsElapsed(
        startDate: Date,
        endDate: Date,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): number {
        // Handle edge case: same date or past dates
        if (endDate <= startDate) {
            return 0;
        }
        
        const diffMs = endDate.getTime() - startDate.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        switch (calculationType) {
            case 'daywise':
                return diffDays;
            case '15-day wise':
                return Math.floor(diffDays / 15);
            case 'monthly':
                // Calculate months more accurately
                const startYear = startDate.getFullYear();
                const startMonth = startDate.getMonth();
                const endYear = endDate.getFullYear();
                const endMonth = endDate.getMonth();
                return (endYear - startYear) * 12 + (endMonth - startMonth);
            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
    }

    /**
     * Calculate next due date based on calculation type
     * Subtask 2.7
     */
    calculateNextDueDate(
        lastDate: Date,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): Date {
        const nextDate = new Date(lastDate);
        
        switch (calculationType) {
            case 'daywise':
                // Add 1 day
                nextDate.setDate(nextDate.getDate() + 1);
                break;
            case '15-day wise':
                // Add 15 days
                nextDate.setDate(nextDate.getDate() + 15);
                break;
            case 'monthly':
                // Add 1 month
                nextDate.setMonth(nextDate.getMonth() + 1);
                break;
            default:
                throw new Error(`Unsupported calculation type: ${calculationType}`);
        }
        
        return nextDate;
    }

    /**
     * Add interest on due date
     * Called by scheduled job or when viewing loan
     * Subtask 2.3
     */
    addInterestOnDueDate(
        loan: Loan,
        currentDate: Date
    ): InterestAccrual | null {
        // Get last accrual date, default to loan date if not set
        const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
        
        // Calculate periods elapsed since last accrual
        const periodsElapsed = this.calculatePeriodsElapsed(
            lastAccrualDate,
            currentDate,
            loan.interestCalculationType
        );
        
        // Return null if no full period has passed
        if (periodsElapsed < 1) {
            return null;
        }
        
        // Calculate current principal (original amount minus principal paid)
        const currentPrincipal = loan.loanAmount - loan.principalPaid;
        
        // Calculate per-period interest based on current principal
        const perPeriodInterest = this.calculatePerPeriodInterest(
            currentPrincipal,
            loan.interestRate,
            loan.interestCalculationType
        );
        
        // Calculate accrued amount
        const accruedAmount = perPeriodInterest.amount * periodsElapsed;
        
        // Get previous outstanding interest
        const previousOutstanding = loan.outstandingInterest || 0;
        
        // Calculate new outstanding interest
        const newOutstanding = previousOutstanding + accruedAmount;
        
        // Create and return InterestAccrual record
        return {
            loanId: loan.id,
            accrualDate: Timestamp.fromDate(currentDate),
            periodsElapsed,
            perPeriodInterest: perPeriodInterest.amount,
            accruedAmount,
            previousOutstanding,
            newOutstanding,
            calculationType: loan.interestCalculationType
        };
    }

    /**
     * Recalculate per-period interest after principal change
     * Subtask 2.5
     */
    recalculatePerPeriodInterest(
        oldPrincipal: number,
        newPrincipal: number,
        interestRate: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): {
        oldPerPeriod: PerPeriodInterest;
        newPerPeriod: PerPeriodInterest;
        changeAmount: number;
        changePercentage: number;
    } {
        // Calculate old per-period interest
        const oldPerPeriod = this.calculatePerPeriodInterest(oldPrincipal, interestRate, calculationType);
        
        // Calculate new per-period interest with updated principal
        const newPerPeriod = this.calculatePerPeriodInterest(newPrincipal, interestRate, calculationType);
        
        // Calculate change amount
        const changeAmount = newPerPeriod.amount - oldPerPeriod.amount;
        
        // Calculate change percentage (handle division by zero)
        const changePercentage = oldPerPeriod.amount !== 0 
            ? (changeAmount / oldPerPeriod.amount) * 100 
            : 0;
        
        // Return comparison object with old and new values
        return {
            oldPerPeriod,
            newPerPeriod,
            changeAmount,
            changePercentage
        };
    }

    /**
     * Get loan summary with per-period interest
     * Subtask 2.6
     */
    getLoanSummaryWithPerPeriod(
        loan: Loan,
        currentDate: Date
    ): LoanSummaryWithPerPeriod {
        // Calculate expected values
        const expectedPerPeriodInterest = this.calculatePerPeriodInterest(
            loan.loanAmount,
            loan.interestRate,
            loan.interestCalculationType
        );
        
        const totalInterestForTenure = this.calculateTotalInterestForTenure(
            expectedPerPeriodInterest,
            loan.tenure,
            loan.tenureType,
            loan.interestCalculationType
        );
        
        // Calculate pending values
        const currentPrincipal = loan.loanAmount - loan.principalPaid;
        const currentPerPeriodInterest = this.calculatePerPeriodInterest(
            currentPrincipal,
            loan.interestRate,
            loan.interestCalculationType
        );
        
        // Calculate periods elapsed since last accrual
        const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
        const periodsElapsed = this.calculatePeriodsElapsed(
            lastAccrualDate,
            currentDate,
            loan.interestCalculationType
        );
        
        // Calculate accrued interest (not yet added to outstanding)
        const accruedInterest = currentPerPeriodInterest.amount * periodsElapsed;
        
        // Calculate next due date
        const nextDueDate = this.calculateNextDueDate(lastAccrualDate, loan.interestCalculationType);
        
        return {
            expected: {
                principal: loan.loanAmount,
                totalInterest: totalInterestForTenure,
                perPeriodInterest: expectedPerPeriodInterest
            },
            paid: {
                principal: loan.principalPaid,
                interest: loan.interestPaid
            },
            pending: {
                principal: currentPrincipal,
                accruedInterest: (loan.outstandingInterest || 0) + accruedInterest,
                perPeriodInterest: currentPerPeriodInterest
            },
            nextDueDate,
            periodsElapsed
        };
    }

    /**
     * Validate per-period interest formula
     * Requirements: 9.1
     */
    validatePerPeriodInterestFormula(
        principal: number,
        interestRate: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly',
        expectedAmount: number
    ): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate inputs
        if (principal <= 0) {
            errors.push({
                field: 'principal',
                message: 'Principal must be greater than zero for per-period interest calculation'
            });
        }

        if (interestRate <= 0) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate must be greater than zero for per-period interest calculation'
            });
        }

        if (!['daywise', '15-day wise', 'monthly'].includes(calculationType)) {
            errors.push({
                field: 'calculationType',
                message: 'Calculation type must be "daywise", "15-day wise", or "monthly"'
            });
        }

        // If inputs are invalid, return early
        if (errors.length > 0) {
            return { isValid: false, errors };
        }

        // Calculate per-period interest using formula: (Principal × Rate) / 100
        const calculatedAmount = (principal * interestRate) / 100;

        // Validate against expected amount (with small tolerance for floating point)
        const tolerance = 0.01;
        if (Math.abs(calculatedAmount - expectedAmount) > tolerance) {
            errors.push({
                field: 'perPeriodInterest',
                message: `Per-period interest validation failed. Expected: ${expectedAmount}, Calculated: ${calculatedAmount}. Formula: (${principal} × ${interestRate}) / 100`
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Validate total interest calculation
     * Requirements: 9.2
     */
    validateTotalInterestCalculation(
        perPeriodInterest: number,
        numberOfPeriods: number,
        expectedTotal: number
    ): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate inputs
        if (perPeriodInterest < 0) {
            errors.push({
                field: 'perPeriodInterest',
                message: 'Per-period interest cannot be negative'
            });
        }

        if (numberOfPeriods <= 0) {
            errors.push({
                field: 'numberOfPeriods',
                message: 'Number of periods must be greater than zero'
            });
        }

        // If inputs are invalid, return early
        if (errors.length > 0) {
            return { isValid: false, errors };
        }

        // Calculate total interest: per-period interest × number of periods
        const calculatedTotal = perPeriodInterest * numberOfPeriods;

        // Validate against expected total (with small tolerance for floating point)
        const tolerance = 0.01;
        if (Math.abs(calculatedTotal - expectedTotal) > tolerance) {
            errors.push({
                field: 'totalInterest',
                message: `Total interest validation failed. Expected: ${expectedTotal}, Calculated: ${calculatedTotal}. Formula: ${perPeriodInterest} × ${numberOfPeriods}`
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Validate accrued interest against per-period rate
     * Requirements: 9.3
     */
    validateAccruedInterest(
        perPeriodInterest: number,
        periodsElapsed: number,
        accruedInterest: number
    ): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate inputs
        if (perPeriodInterest < 0) {
            errors.push({
                field: 'perPeriodInterest',
                message: 'Per-period interest cannot be negative'
            });
        }

        if (periodsElapsed < 0) {
            errors.push({
                field: 'periodsElapsed',
                message: 'Periods elapsed cannot be negative'
            });
        }

        if (accruedInterest < 0) {
            errors.push({
                field: 'accruedInterest',
                message: 'Accrued interest cannot be negative'
            });
        }

        // If inputs are invalid, return early
        if (errors.length > 0) {
            return { isValid: false, errors };
        }

        // Calculate expected accrued interest
        const expectedAccrued = perPeriodInterest * periodsElapsed;

        // Validate against actual accrued interest (with small tolerance for floating point)
        const tolerance = 0.01;
        if (Math.abs(expectedAccrued - accruedInterest) > tolerance) {
            errors.push({
                field: 'accruedInterest',
                message: `Accrued interest validation failed. Expected: ${expectedAccrued}, Actual: ${accruedInterest}. Formula: ${perPeriodInterest} × ${periodsElapsed} periods`
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Validate principal change recalculations
     * Requirements: 9.4
     */
    validatePrincipalChangeRecalculation(
        oldPrincipal: number,
        newPrincipal: number,
        interestRate: number,
        oldPerPeriodInterest: number,
        newPerPeriodInterest: number,
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate inputs
        if (oldPrincipal < 0) {
            errors.push({
                field: 'oldPrincipal',
                message: 'Old principal cannot be negative'
            });
        }

        if (newPrincipal < 0) {
            errors.push({
                field: 'newPrincipal',
                message: 'New principal cannot be negative'
            });
        }

        if (interestRate <= 0) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate must be greater than zero'
            });
        }

        if (!['daywise', '15-day wise', 'monthly'].includes(calculationType)) {
            errors.push({
                field: 'calculationType',
                message: 'Calculation type must be "daywise", "15-day wise", or "monthly"'
            });
        }

        // If inputs are invalid, return early
        if (errors.length > 0) {
            return { isValid: false, errors };
        }

        // Validate old per-period interest
        const expectedOldPerPeriod = (oldPrincipal * interestRate) / 100;
        const tolerance = 0.01;

        if (Math.abs(expectedOldPerPeriod - oldPerPeriodInterest) > tolerance) {
            errors.push({
                field: 'oldPerPeriodInterest',
                message: `Old per-period interest validation failed. Expected: ${expectedOldPerPeriod}, Actual: ${oldPerPeriodInterest}. Formula: (${oldPrincipal} × ${interestRate}) / 100`
            });
        }

        // Validate new per-period interest
        const expectedNewPerPeriod = (newPrincipal * interestRate) / 100;

        if (Math.abs(expectedNewPerPeriod - newPerPeriodInterest) > tolerance) {
            errors.push({
                field: 'newPerPeriodInterest',
                message: `New per-period interest validation failed. Expected: ${expectedNewPerPeriod}, Actual: ${newPerPeriodInterest}. Formula: (${newPrincipal} × ${interestRate}) / 100`
            });
        }

        // Validate that the change is proportional to principal change
        if (oldPrincipal > 0 && newPrincipal > 0) {
            const principalRatio = newPrincipal / oldPrincipal;
            const interestRatio = newPerPeriodInterest / oldPerPeriodInterest;

            if (Math.abs(principalRatio - interestRatio) > tolerance) {
                errors.push({
                    field: 'recalculation',
                    message: `Principal change recalculation validation failed. Principal ratio: ${principalRatio.toFixed(4)}, Interest ratio: ${interestRatio.toFixed(4)}. These should be equal.`
                });
            }
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Comprehensive validation for all interest calculation parameters
     * Requirements: 9.5, 9.6, 9.7
     */
    validateInterestCalculationParameters(
        principal: number,
        interestRate: number,
        tenure: number,
        tenureType: 'days' | 'months',
        calculationType: 'daywise' | '15-day wise' | 'monthly'
    ): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate principal (Requirement 9.6)
        if (principal === undefined || principal === null) {
            errors.push({
                field: 'principal',
                message: 'Principal is required'
            });
        } else if (typeof principal !== 'number') {
            errors.push({
                field: 'principal',
                message: 'Principal must be a number'
            });
        } else if (principal <= 0) {
            errors.push({
                field: 'principal',
                message: 'Principal must be greater than zero'
            });
        } else if (principal > 100000000) { // 10 crore
            errors.push({
                field: 'principal',
                message: 'Principal cannot exceed ₹10 crore (100000000)'
            });
        } else if (!Number.isFinite(principal)) {
            errors.push({
                field: 'principal',
                message: 'Principal must be a finite number'
            });
        }

        // Validate interest rate (Requirement 9.5)
        if (interestRate === undefined || interestRate === null) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate is required'
            });
        } else if (typeof interestRate !== 'number') {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate must be a number'
            });
        } else if (interestRate <= 0) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate must be greater than zero'
            });
        } else if (interestRate > 100) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate cannot exceed 100%'
            });
        } else if (!Number.isFinite(interestRate)) {
            errors.push({
                field: 'interestRate',
                message: 'Interest rate must be a finite number'
            });
        }

        // Validate tenure (Requirement 9.7)
        if (tenure === undefined || tenure === null) {
            errors.push({
                field: 'tenure',
                message: 'Tenure is required'
            });
        } else if (typeof tenure !== 'number') {
            errors.push({
                field: 'tenure',
                message: 'Tenure must be a number'
            });
        } else if (tenure <= 0) {
            errors.push({
                field: 'tenure',
                message: 'Tenure must be greater than zero'
            });
        } else if (!Number.isInteger(tenure)) {
            errors.push({
                field: 'tenure',
                message: 'Tenure must be a whole number'
            });
        } else if (!Number.isFinite(tenure)) {
            errors.push({
                field: 'tenure',
                message: 'Tenure must be a finite number'
            });
        } else {
            // Validate tenure limits based on tenure type
            if (tenureType === 'days' && tenure > 3650) { // 10 years
                errors.push({
                    field: 'tenure',
                    message: 'Tenure cannot exceed 10 years (3650 days)'
                });
            } else if (tenureType === 'months' && tenure > 120) { // 10 years
                errors.push({
                    field: 'tenure',
                    message: 'Tenure cannot exceed 10 years (120 months)'
                });
            }
        }

        // Validate tenure type
        if (!tenureType) {
            errors.push({
                field: 'tenureType',
                message: 'Tenure type is required'
            });
        } else if (!['days', 'months'].includes(tenureType)) {
            errors.push({
                field: 'tenureType',
                message: 'Tenure type must be either "days" or "months"'
            });
        }

        // Validate calculation type
        if (!calculationType) {
            errors.push({
                field: 'calculationType',
                message: 'Calculation type is required'
            });
        } else if (!['daywise', '15-day wise', 'monthly'].includes(calculationType)) {
            errors.push({
                field: 'calculationType',
                message: 'Calculation type must be "daywise", "15-day wise", or "monthly"'
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Validate complete loan interest calculation
     * Combines all validation checks for comprehensive validation
     * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7
     */
    validateLoanInterestCalculation(loan: Loan): ValidationResult {
        const errors: ValidationError[] = [];

        // Validate basic parameters
        const paramValidation = this.validateInterestCalculationParameters(
            loan.loanAmount,
            loan.interestRate,
            loan.tenure,
            loan.tenureType,
            loan.interestCalculationType
        );

        if (!paramValidation.isValid) {
            errors.push(...paramValidation.errors);
            // Return early if basic parameters are invalid
            return { isValid: false, errors };
        }

        // Validate per-period interest if it exists
        if (loan.perPeriodInterest !== undefined) {
            const perPeriodValidation = this.validatePerPeriodInterestFormula(
                loan.loanAmount - (loan.principalPaid || 0),
                loan.interestRate,
                loan.interestCalculationType,
                loan.perPeriodInterest
            );

            if (!perPeriodValidation.isValid) {
                errors.push(...perPeriodValidation.errors);
            }
        }

        // Validate accrued interest if applicable
        if (loan.outstandingInterest !== undefined && loan.outstandingInterest > 0) {
            const currentPrincipal = loan.loanAmount - (loan.principalPaid || 0);
            const perPeriodInterest = this.calculatePerPeriodInterest(
                currentPrincipal,
                loan.interestRate,
                loan.interestCalculationType
            );

            const lastAccrualDate = loan.lastInterestAccrualDate?.toDate() || loan.loanDate.toDate();
            const periodsElapsed = this.calculatePeriodsElapsed(
                lastAccrualDate,
                new Date(),
                loan.interestCalculationType
            );

            // Only validate if periods have elapsed
            if (periodsElapsed > 0) {
                const expectedAccrued = perPeriodInterest.amount * periodsElapsed;
                
                // Allow for some accumulated interest from previous periods
                if (loan.outstandingInterest < expectedAccrued - 0.01) {
                    errors.push({
                        field: 'outstandingInterest',
                        message: `Outstanding interest (${loan.outstandingInterest}) is less than expected minimum accrued interest (${expectedAccrued.toFixed(2)})`
                    });
                }
            }
        }

        // Validate that paid amounts don't exceed loan amount
        if (loan.principalPaid > loan.loanAmount) {
            errors.push({
                field: 'principalPaid',
                message: `Principal paid (${loan.principalPaid}) cannot exceed loan amount (${loan.loanAmount})`
            });
        }

        // Validate total paid
        const totalPaid = (loan.principalPaid || 0) + (loan.interestPaid || 0);
        if (loan.totalPaid !== undefined && Math.abs(totalPaid - loan.totalPaid) > 0.01) {
            errors.push({
                field: 'totalPaid',
                message: `Total paid (${loan.totalPaid}) does not match sum of principal paid (${loan.principalPaid}) and interest paid (${loan.interestPaid})`
            });
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }
}