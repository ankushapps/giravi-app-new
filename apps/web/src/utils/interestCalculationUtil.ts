import { Loan } from "@/types"

export interface BalanceCalculation {
    principalPaid: number
    interestPaid: number
    principalPending: number
    interestPending: number
    currentPrincipal: number
    perDayInterest: number
}

// Calculate balances based on transactions
export const calculateBalances = (loan: Loan): BalanceCalculation => {
    if (!loan.transactions || loan.transactions.length === 0) {
        // Calculate expected interest for full tenure
        // const expectedInterest = calculateTotalInterestForTenure(loan)

        return {
            principalPaid: 0,
            interestPaid: 0,
            principalPending: loan.loanAmount,
            interestPending: loan.outstandingInterest,
            currentPrincipal: loan.loanAmount,
            perDayInterest: calculatePerDayInterest(loan, loan.loanAmount)
        }
    }

    let principalPaid = 0
    let interestPaid = 0
    let currentPrincipal = loan.loanAmount
    let currentOutstandingInterest = Number(Number(loan.outstandingInterest).toFixed(2))

    // Process transactions in order
    loan.transactions.forEach(transaction => {
        const transactionType = (transaction as any).transactionType || transaction.transactionType

        if (transactionType === 'loan creation') {
            // Initial loan amount
            currentPrincipal = transaction.amount
        } else if (transactionType === 'top-up') {
            // Top-up increases principal
            currentPrincipal += transaction.amount
        } else if (transactionType === 'principal payment' || transactionType === 'interest payment') {
            // Check if transaction has allocation data
            // const allocation = (transaction as any).allocation
            // if (allocation) {
            //     principalPaid += allocation.principalAllocated || 0
            //     interestPaid += allocation.interestAllocated || 0
            // } else {
                // Fallback: treat as interest payment if type is interest payment
                if (transactionType === 'interest payment') {
                    interestPaid += transaction.amount
                } else {
                    principalPaid += transaction.amount
                }
            // }
        } 
        // else if (transactionType === 'closure') {
        //     // Closure transaction
        //     const allocation = (transaction as any).allocation
        //     if (allocation) {
        //         principalPaid += allocation.principalAllocated || 0
        //         interestPaid += allocation.interestAllocated || 0
        //     }
        // }
    })

    const principalPending = Number(currentPrincipal) - Number(principalPaid)
    const expectedInterest = calculateTotalInterestForTenure(loan)
    const interestPending = Math.max(0, currentOutstandingInterest)

    return {
        principalPaid,
        interestPaid,
        principalPending: Number(Number(principalPending).toFixed(2)),
        interestPending: interestPending,
        currentPrincipal: principalPending,
        perDayInterest: calculatePerDayInterest(loan, principalPending)
    }
}

// Calculate per-day interest for current principal
const calculatePerDayInterest = (loan: Loan, principal: number): number => {
    const perPeriodAmount = (principal * loan.interestRate) / 100

    switch (loan.interestCalculationType) {
        case 'daywise':
            return perPeriodAmount / 30
        case '15-day wise':
            return perPeriodAmount / 15
        case 'monthly':
            return perPeriodAmount
        default:
            return perPeriodAmount
    }
}

// Calculate total interest for full tenure
const calculateTotalInterestForTenure = (loan: Loan): number => {
    const perPeriodAmount = (loan.loanAmount * loan.interestRate) / 100

    let numberOfPeriods: number
    switch (loan.interestCalculationType) {
        case 'daywise':
            numberOfPeriods = loan.tenureType === 'days' ? loan.tenure : loan.tenure * 30
            break
        case '15-day wise':
            const daysTotal = loan.tenureType === 'days' ? loan.tenure : loan.tenure * 30
            numberOfPeriods = Math.ceil(daysTotal / 15)
            break
        case 'monthly':
            numberOfPeriods = loan.tenureType === 'months' ? loan.tenure : Math.ceil(loan.tenure / 30)
            break
        default:
            numberOfPeriods = 1
    }

    return perPeriodAmount * numberOfPeriods
}