import { InterestCalculationService } from '../InterestCalculationService';
import { Loan } from '../../types';
import { Timestamp } from 'firebase-admin/firestore';

describe('InterestCalculationService - Validation', () => {
    let service: InterestCalculationService;

    beforeEach(() => {
        service = new InterestCalculationService();
    });

    describe('validatePerPeriodInterestFormula', () => {
        it('should validate correct per-period interest calculation', () => {
            // Test case: ₹2,500 at 2% daywise = ₹50 per day
            const result = service.validatePerPeriodInterestFormula(
                2500,
                2,
                'daywise',
                50
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should validate correct monthly per-period interest', () => {
            // Test case: ₹10,000 at 2% monthly = ₹200 per month
            const result = service.validatePerPeriodInterestFormula(
                10000,
                2,
                'monthly',
                200
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for incorrect per-period interest', () => {
            // Test case: ₹2,500 at 2% daywise should be ₹50, not ₹60
            const result = service.validatePerPeriodInterestFormula(
                2500,
                2,
                'daywise',
                60
            );

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].field).toBe('perPeriodInterest');
            expect(result.errors[0].message).toContain('validation failed');
        });

        it('should fail validation for zero principal', () => {
            const result = service.validatePerPeriodInterestFormula(
                0,
                2,
                'daywise',
                0
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0].field).toBe('principal');
        });

        it('should fail validation for negative interest rate', () => {
            const result = service.validatePerPeriodInterestFormula(
                2500,
                -2,
                'daywise',
                -50
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0].field).toBe('interestRate');
        });

        it('should fail validation for invalid calculation type', () => {
            const result = service.validatePerPeriodInterestFormula(
                2500,
                2,
                'invalid' as any,
                50
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors[0].field).toBe('calculationType');
        });
    });

    describe('validateTotalInterestCalculation', () => {
        it('should validate correct total interest calculation', () => {
            // Test case: ₹50/day × 40 days = ₹2,000
            const result = service.validateTotalInterestCalculation(
                50,
                40,
                2000
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should validate monthly total interest', () => {
            // Test case: ₹200/month × 6 months = ₹1,200
            const result = service.validateTotalInterestCalculation(
                200,
                6,
                1200
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for incorrect total', () => {
            // Test case: ₹50/day × 40 days should be ₹2,000, not ₹2,500
            const result = service.validateTotalInterestCalculation(
                50,
                40,
                2500
            );

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].field).toBe('totalInterest');
        });

        it('should fail validation for negative per-period interest', () => {
            const result = service.validateTotalInterestCalculation(
                -50,
                40,
                -2000
            );

            expect(result.isValid).toBe(false);
            expect(result.errors[0].field).toBe('perPeriodInterest');
        });

        it('should fail validation for zero periods', () => {
            const result = service.validateTotalInterestCalculation(
                50,
                0,
                0
            );

            expect(result.isValid).toBe(false);
            expect(result.errors[0].field).toBe('numberOfPeriods');
        });
    });

    describe('validateAccruedInterest', () => {
        it('should validate correct accrued interest', () => {
            // Test case: ₹50/day × 10 days = ₹500
            const result = service.validateAccruedInterest(
                50,
                10,
                500
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should validate monthly accrued interest', () => {
            // Test case: ₹200/month × 2 months = ₹400
            const result = service.validateAccruedInterest(
                200,
                2,
                400
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for incorrect accrued interest', () => {
            // Test case: ₹50/day × 10 days should be ₹500, not ₹600
            const result = service.validateAccruedInterest(
                50,
                10,
                600
            );

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(1);
            expect(result.errors[0].field).toBe('accruedInterest');
        });

        it('should fail validation for negative values', () => {
            const result1 = service.validateAccruedInterest(-50, 10, -500);
            expect(result1.isValid).toBe(false);
            expect(result1.errors[0].field).toBe('perPeriodInterest');

            const result2 = service.validateAccruedInterest(50, -10, -500);
            expect(result2.isValid).toBe(false);
            expect(result2.errors[0].field).toBe('periodsElapsed');

            const result3 = service.validateAccruedInterest(50, 10, -500);
            expect(result3.isValid).toBe(false);
            expect(result3.errors[0].field).toBe('accruedInterest');
        });
    });

    describe('validatePrincipalChangeRecalculation', () => {
        it('should validate correct principal change recalculation', () => {
            // Test case: ₹2,500 at 2% = ₹50/day, after ₹500 payment: ₹2,000 at 2% = ₹40/day
            const result = service.validatePrincipalChangeRecalculation(
                2500,
                2000,
                2,
                50,
                40,
                'daywise'
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should validate top-up recalculation', () => {
            // Test case: ₹10,000 at 2% = ₹200/month, after ₹5,000 top-up: ₹15,000 at 2% = ₹300/month
            const result = service.validatePrincipalChangeRecalculation(
                10000,
                15000,
                2,
                200,
                300,
                'monthly'
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for incorrect old per-period interest', () => {
            const result = service.validatePrincipalChangeRecalculation(
                2500,
                2000,
                2,
                60, // Should be 50
                40,
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'oldPerPeriodInterest')).toBe(true);
        });

        it('should fail validation for incorrect new per-period interest', () => {
            const result = service.validatePrincipalChangeRecalculation(
                2500,
                2000,
                2,
                50,
                50, // Should be 40
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'newPerPeriodInterest')).toBe(true);
        });

        it('should fail validation for negative principal', () => {
            const result = service.validatePrincipalChangeRecalculation(
                -2500,
                2000,
                2,
                -50,
                40,
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors[0].field).toBe('oldPrincipal');
        });

        it('should validate proportional change', () => {
            // If principal doubles, per-period interest should also double
            const result = service.validatePrincipalChangeRecalculation(
                5000,
                10000,
                2,
                100,
                200,
                'daywise'
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });
    });

    describe('validateInterestCalculationParameters', () => {
        it('should validate correct parameters', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for zero principal', () => {
            const result = service.validateInterestCalculationParameters(
                0,
                2,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'principal')).toBe(true);
        });

        it('should fail validation for negative principal', () => {
            const result = service.validateInterestCalculationParameters(
                -2500,
                2,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'principal')).toBe(true);
        });

        it('should fail validation for excessive principal', () => {
            const result = service.validateInterestCalculationParameters(
                200000000, // 20 crore, exceeds 10 crore limit
                2,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'principal')).toBe(true);
        });

        it('should fail validation for zero interest rate', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                0,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'interestRate')).toBe(true);
        });

        it('should fail validation for interest rate over 100%', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                150,
                40,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'interestRate')).toBe(true);
        });

        it('should fail validation for zero tenure', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                0,
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'tenure')).toBe(true);
        });

        it('should fail validation for excessive tenure in days', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                5000, // Over 10 years
                'days',
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'tenure')).toBe(true);
        });

        it('should fail validation for excessive tenure in months', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                150, // Over 10 years
                'months',
                'monthly'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'tenure')).toBe(true);
        });

        it('should fail validation for invalid tenure type', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                40,
                'years' as any,
                'daywise'
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'tenureType')).toBe(true);
        });

        it('should fail validation for invalid calculation type', () => {
            const result = service.validateInterestCalculationParameters(
                2500,
                2,
                40,
                'days',
                'weekly' as any
            );

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'calculationType')).toBe(true);
        });

        it('should fail validation for non-finite values', () => {
            const result1 = service.validateInterestCalculationParameters(
                Infinity,
                2,
                40,
                'days',
                'daywise'
            );
            expect(result1.isValid).toBe(false);

            const result2 = service.validateInterestCalculationParameters(
                2500,
                NaN,
                40,
                'days',
                'daywise'
            );
            expect(result2.isValid).toBe(false);
        });
    });

    describe('validateLoanInterestCalculation', () => {
        const createMockLoan = (overrides?: Partial<Loan>): Loan => ({
            id: 'loan123',
            tenantId: 'tenant1',
            customerId: 'cust456',
            loanAmount: 2500,
            interestRate: 2,
            interestType: 'simple',
            interestCalculationType: 'daywise',
            tenure: 40,
            tenureType: 'days',
            loanDate: Timestamp.now(),
            status: 'active',
            principalPaid: 0,
            interestPaid: 0,
            totalPaid: 0,
            transactions: [],
            items: [],
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            perPeriodInterest: 50,
            perPeriodInterestDisplay: '₹50.00 per day',
            outstandingInterest: 0,
            lastInterestAccrualDate: Timestamp.now(),
            interestHistory: [],
            ...overrides
        });

        it('should validate a correct loan', () => {
            const loan = createMockLoan();
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for incorrect per-period interest', () => {
            const loan = createMockLoan({
                perPeriodInterest: 60 // Should be 50
            });
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'perPeriodInterest')).toBe(true);
        });

        it('should fail validation for principal paid exceeding loan amount', () => {
            const loan = createMockLoan({
                principalPaid: 3000 // Exceeds loan amount of 2500
            });
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'principalPaid')).toBe(true);
        });

        it('should fail validation for incorrect total paid', () => {
            const loan = createMockLoan({
                principalPaid: 500,
                interestPaid: 200,
                totalPaid: 800 // Should be 700
            });
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(false);
            expect(result.errors.some(e => e.field === 'totalPaid')).toBe(true);
        });

        it('should validate loan with partial payment', () => {
            const loan = createMockLoan({
                principalPaid: 500,
                interestPaid: 200,
                totalPaid: 700,
                perPeriodInterest: 40 // Recalculated for remaining ₹2,000
            });
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should fail validation for invalid basic parameters', () => {
            const loan = createMockLoan({
                loanAmount: -2500 // Negative principal
            });
            const result = service.validateLoanInterestCalculation(loan);

            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
        });
    });
});
