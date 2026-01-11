import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Box, Container, CircularProgress, Alert } from '@mui/material'
import Invoice from '../components/invoice/Invoice'
import { Invoice as InvoiceType } from '../types/invoice'
import { Loan, Customer } from '../types'
import { generateInvoiceFromLoan } from '../utils/invoiceGenerator'
import { customerService, loanService } from '@/services'

/**
 * Invoice Preview Page
 * Displays invoice for a specific loan
 */
export default function InvoicePreview() {
  const { loanId } = useParams<{ loanId: string }>()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<InvoiceType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loanId) {
      setError('Loan ID is required')
      setLoading(false)
      return
    }

    fetchLoanAndGenerateInvoice()
  }, [loanId])

  const fetchLoanAndGenerateInvoice = async () => {
    try {
      setLoading(true)
      setError(null)

      const loan = await loanService.getLoanById(loanId!)
      const customer = await customerService.getCustomer(loan.data.customerId);
        
      if (!loan.data.customerId) {
        throw new Error('Customer information not found')
      }

      const generatedInvoice = generateInvoiceFromLoan(loan.data, customer.data)
      setInvoice(generatedInvoice)
    } catch (err: any) {
      console.error('Error generating invoice:', err)
      setError(err.message || 'Failed to generate invoice')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Container>
    )
  }

  if (error) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    )
  }

  if (!invoice) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="warning">Invoice not found</Alert>
      </Container>
    )
  }

  return (
    <>
      <style>
        {`
          @media print {
            @page {
              size: A4;
              margin: 8mm 5mm;
            }
            html, body {
              height: 100%;
              margin: 0 !important;
              padding: 0 !important;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            body * {
              visibility: hidden;
            }
            #invoice-container, #invoice-container * {
              visibility: visible;
            }
            #invoice-container {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 0 !important;
              margin: 0 !important;
            }
          }
        `}
      </style>
      <Container id="invoice-container" sx={{ py: 4, '@media print': { py: '0 !important', px: '0 !important', maxWidth: '100% !important', m: '0 !important' } }}>
        <Invoice invoice={invoice} />
      </Container>
    </>
  )
}
