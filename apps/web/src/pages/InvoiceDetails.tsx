import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Container,
  Box,
  CircularProgress,
  Typography,
  IconButton,
  Button
} from '@mui/material'
import { ArrowBack, Print as PrintIcon } from '@mui/icons-material'
import { invoiceService } from '../services/invoiceService'
import { Invoice as ApiInvoiceType } from '../types'
import { Invoice as InvoiceComponentType } from '../types/invoice'
import NewInvoice from '../components/invoice/NewInvoice'
import { useNotificationContext } from '../components/common/NotificationProvider'
import Breadcrumb from '../components/ui/Breadcrumb'

// Convert API Invoice to Invoice Component format
const convertToInvoiceComponentType = (apiInvoice: ApiInvoiceType): InvoiceComponentType => {
  return {
    id: apiInvoice.id,
    invoiceNumber: apiInvoice.invoiceNumber,
    date: apiInvoice.date,
    customerName: apiInvoice.customerName,
    customerAddress: apiInvoice.address,
    customerMobile: apiInvoice.mobile,
    items: apiInvoice.items,
    subtotal: apiInvoice.totalAmount,
    total: apiInvoice.totalAmount
  }
}

export default function InvoiceDetails() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { showNotification } = useNotificationContext()
  const [invoice, setInvoice] = useState<InvoiceComponentType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const shouldAutoPrint = searchParams.get('print') === 'true'

  useEffect(() => {
    const fetchInvoice = async () => {
      if (!id) {
        setError('Invoice ID is required')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const response = await invoiceService.getInvoiceById(id)

        if (response.success && response.data) {
          setInvoice(convertToInvoiceComponentType(response.data))
          
          // Auto-print if requested
          if (shouldAutoPrint) {
            setTimeout(() => {
              window.print()
            }, 500)
          }
        } else {
          throw new Error('Failed to load invoice')
        }
      } catch (err) {
        console.error('Failed to fetch invoice:', err)
        const errorMessage = err instanceof Error ? err.message : 'Failed to load invoice'
        setError(errorMessage)
        showNotification(errorMessage, 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchInvoice()
  }, [id, shouldAutoPrint])

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
          '@media print': {
            display: 'none',
          },
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress size={48} sx={{ mb: 2 }} />
          <Typography color="text.secondary">Loading invoice...</Typography>
        </Box>
      </Box>
    )
  }

  if (error || !invoice) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
          <Typography variant="h6" gutterBottom color="error">
            {error || 'Invoice not found'}
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/invoices')}
            sx={{ mt: 2 }}
          >
            Back to Invoices
          </Button>
        </Box>
      </Container>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50',  '@media print': {
            bgcolor: '#fff'
          } }}>
      {/* Header - Hidden on print */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
          mb: 3,
          '@media print': {
            display: 'none'
          }
        }}
      >
        <Container maxWidth="lg" sx={{'@media print': {
            display: 'none',
          }}}>
          <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <IconButton
                  onClick={() => navigate('/invoices')}
                  aria-label="Go back to invoices"
                  size="small"
                >
                  <ArrowBack />
                </IconButton>
                <Typography variant="h5" fontWeight="bold">
                  Invoice Details
                </Typography>
              </Box>
              {/* <Button
                variant="contained"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
              >
                Print
              </Button> */}
            </Box>
            <Breadcrumb
              items={[
                { label: 'Invoices', path: '/invoices' },
                { label: invoice.invoiceNumber, current: true }
              ]}
            />
          </Box>
        </Container>
      </Box>

      {/* Invoice Component */}
      <Container
        maxWidth="lg"
        sx={{
          pb: 3,
          '@media print': {
            // maxWidth: '100%',
            p: 0,
            pb: 0
          }
        }}
      >
        <NewInvoice invoice={invoice} onPrint={handlePrint} />
      </Container>
    </Box>
  )
}
