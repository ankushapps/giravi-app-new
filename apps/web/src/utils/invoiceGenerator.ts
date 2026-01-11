import { Invoice, InvoiceItem, LoanDetails } from '../types/invoice'
import { Loan, Customer } from '../types'
import formatFirebaseTimestamp from './dateUtil'
import { getInvoiceId } from '.'

/**
 * Calculate maturity date based on loan date and tenure
 */
function calculateMaturityDate(loanDate: string, tenure: number, tenureType: 'days' | 'months'): string {
    const date = new Date(loanDate)
    const maturityDate = new Date(date)

    if (tenureType === 'months') {
        maturityDate.setMonth(maturityDate.getMonth() + tenure)
    } else {
        maturityDate.setDate(maturityDate.getDate() + tenure)
    }

    return maturityDate.toISOString()
}

/**
 * Calculate per-period interest
 */
function calculatePerPeriodInterest(
    principal: number,
    rate: number,
    calculationType: 'daywise' | '15-day wise' | 'monthly'
): number {
    return (principal * rate) / 100
}

/**
 * Calculate total interest for tenure
 */
function calculateTotalInterest(
    perPeriodInterest: number,
    tenure: number,
    tenureType: 'days' | 'months',
    calculationType: 'daywise' | '15-day wise' | 'monthly'
): number {
    let numberOfPeriods: number

    switch (calculationType) {
        case 'daywise':
            numberOfPeriods = tenureType === 'days' ? tenure : tenure * 30
            break
        case '15-day wise':
            const daysTotal = tenureType === 'days' ? tenure : tenure * 30
            numberOfPeriods = Math.ceil(daysTotal / 15)
            break
        case 'monthly':
            numberOfPeriods = tenureType === 'months' ? tenure : Math.ceil(tenure / 30)
            break
        default:
            return 0
    }

    return perPeriodInterest * numberOfPeriods
}

/**
 * Generate invoice from loan data
 */
export function generateInvoiceFromLoan(
    loan: Loan,
    customer: Customer,
    invoiceNumber?: string
): Invoice {
    const items: InvoiceItem[] = loan.items.map((item) => ({
        description: `${item.itemName} (${item.itemType})`,
        weight: item.netWeight,
        rate: item.itemWorth / item.netWeight,
        total: item.itemWorth,
    }))

    const subtotal = items.reduce((sum, item) => sum + item.total, 0)

    // Calculate loan details
    const perPeriodInterest = calculatePerPeriodInterest(
        loan.loanAmount,
        loan.interestRate,
        loan.interestCalculationType
    )

    const totalInterest = calculateTotalInterest(
        perPeriodInterest,
        loan.tenure,
        loan.tenureType,
        loan.interestCalculationType
    )

    const loanDateStr = formatFirebaseTimestamp(loan.loanDate)
    const maturityDate = calculateMaturityDate(loanDateStr, loan.tenure, loan.tenureType)

    const loanDetails: LoanDetails = {
        loanDate: loan.loanDate,
        loanAmount: loan.loanAmount,
        interestRate: loan.interestRate,
        interestCalculationType: loan.interestCalculationType,
        interestType: loan.interestType,
        tenure: loan.tenure,
        tenureType: loan.tenureType,
        perPeriodInterest,
        totalInterest,
        maturityDate,
    }

    return {
        id: loan.id,
        invoiceNumber: invoiceNumber || `INV-${getInvoiceId(loan.id)}`,
        date: loanDateStr,
        customerName: `${customer.firstName} ${customer.middleName || ''} ${customer.lastName}`.trim(),
        customerAddress: customer.address,
        customerMobile: customer.mobile,
        items,
        subtotal,
        total: loan.loanAmount,
        loanDetails,
        notes: `Pledged items worth: ₹${Number(subtotal)}`,
    }
}