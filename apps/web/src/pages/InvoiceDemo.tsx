import { Container } from '@mui/material'
import Invoice from '../components/invoice/Invoice'
import { Invoice as InvoiceType } from '../types/invoice'

/**
 * Invoice Demo Page
 * Displays a sample invoice with mock data
 */
export default function InvoiceDemo() {
  const sampleInvoice: InvoiceType = {
    id: 'demo-001',
    invoiceNumber: '9/6',
    date: new Date().toISOString(),
    customerName: 'राजेश कुमार शर्मा',
    customerAddress: 'पुणे - पेडसपूर रोड, नारीपुर्त',
    customerMobile: '+91 98765 43210',
    items: [
      {
        description: 'Gold Necklace (22K)',
        weight: 25.5,
        rate: 5500,
        total: 140250,
      },
      {
        description: 'Gold Bangles (22K)',
        weight: 45.2,
        rate: 5500,
        total: 248600,
      },
      {
        description: 'Gold Ring (18K)',
        weight: 8.3,
        rate: 4500,
        total: 37350,
      },
    ],
    subtotal: 426200,
    total: 400000,
    loanDetails: {
      loanDate: '',
      loanAmount: 400000,
      interestRate: 2,
      interestCalculationType: 'monthly',
      interestType: 'simple',
      tenure: 6,
      tenureType: 'months',
      perPeriodInterest: 8000,
      totalInterest: 48000,
      maturityDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    },
    notes: 'Pledged items worth: ₹4,26,200',
  }

  return (
    <Container sx={{ py: 4 }}>
      <Invoice invoice={sampleInvoice} />
    </Container>
  )
}
