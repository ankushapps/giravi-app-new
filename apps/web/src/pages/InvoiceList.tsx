import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Container,
  Typography,
  Button,
  Box,
  CircularProgress,
  Stack,
  Grid,
  Pagination,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Chip
} from '@mui/material'
import {
  Add as AddIcon,
  Description as DescriptionIcon,
  ErrorOutline as ErrorOutlineIcon,
  Visibility as VisibilityIcon,
  Print as PrintIcon
} from '@mui/icons-material'
import { invoiceService } from '../services/invoiceService'
import { Invoice } from '../types'
import { useNotificationContext } from '../components/common/NotificationProvider'
import { formatCurrency } from '../utils'
import Breadcrumb from '../components/ui/Breadcrumb'
import formatFirebaseTimestamp from '@/utils/dateUtil'

export default function InvoiceList() {
  const navigate = useNavigate()
  const { showNotification } = useNotificationContext()
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalInvoices, setTotalInvoices] = useState(0)
  const limit = 12

  const fetchInvoices = async (page = 1) => {
    try {
      setLoading(true)
      setError(null)

      const response = await invoiceService.getAllInvoices(page, limit)

      if (response.data && response.data.invoices) {
        setInvoices(response.data.invoices)
        setTotalPages(response.data.pagination.totalPages)
        setTotalInvoices(response.data.pagination.totalItems)
        setCurrentPage(response.data.pagination.currentPage)
      } else {
        setInvoices([])
        setTotalPages(1)
        setTotalInvoices(0)
      }
    } catch (err) {
      console.error('Failed to fetch invoices:', err)
      const errorMessage = err instanceof Error ? err.message : 'Failed to load invoices'
      setError(errorMessage)
      showNotification(errorMessage, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvoices(1)
  }, [])

  const handlePageChange = (page: number) => {
    fetchInvoices(page)
  }

  const handleViewInvoice = (invoiceId: string) => {
    navigate(`/invoices/${invoiceId}`)
  }

  const handlePrintInvoice = (invoiceId: string) => {
    navigate(`/invoices/${invoiceId}?print=true`)
  }

  if (loading && invoices.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Typography variant="h4" component="h1">
            Invoices
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/invoices/create')}
          >
            Create Invoice
          </Button>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
          <CircularProgress size={48} sx={{ mb: 2 }} />
          <Typography variant="body1" color="text.secondary">
            Loading invoices...
          </Typography>
        </Box>
      </Container>
    )
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Typography variant="h4" component="h1">
            Invoices
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/invoices/create')}
          >
            Create Invoice
          </Button>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
          <ErrorOutlineIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            Failed to Load Invoices
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            {error}
          </Typography>
          <Button variant="contained" onClick={() => fetchInvoices(currentPage)}>
            Try Again
          </Button>
        </Box>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Box>
            <Typography variant="h4" component="h1">
              Invoices
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {totalInvoices} invoice{totalInvoices !== 1 ? 's' : ''} total
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/invoices/create')}
          >
            Create Invoice
          </Button>
        </Stack>
        <Breadcrumb items={[{ label: 'Invoices', current: true }]} />
      </Box>

      {/* Invoice List */}
      {invoices.length === 0 ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
          <DescriptionIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            No Invoices Found
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            Get started by creating your first invoice.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/invoices/create')}
          >
            Create Invoice
          </Button>
        </Box>
      ) : (
        <>
          <Grid container spacing={2}>
            {invoices.map((invoice) => (
              <Grid item xs={12} sm={6} md={4} key={invoice.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'all 0.2s',
                    '&:hover': {
                      boxShadow: 4,
                      transform: 'translateY(-2px)'
                    }
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, pb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                      <Typography variant="h6" fontWeight="bold" sx={{ color: 'primary.main' }}>
                        {invoice.invoiceNumber}
                      </Typography>
                      <Chip
                        label={formatFirebaseTimestamp(invoice.date as any)}
                        size="small"
                        variant="outlined"
                      />
                    </Box>

                    <Typography variant="body1" fontWeight="medium" gutterBottom>
                      {invoice.customerName}
                    </Typography>

                    {invoice.mobile && (
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        📱 {invoice.mobile}
                      </Typography>
                    )}

                    <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
                      <Typography variant="body2" color="text.secondary">
                        Total Amount
                      </Typography>
                      <Typography variant="h6" fontWeight="bold" sx={{ color: 'success.main' }}>
                        {formatCurrency(invoice.totalAmount)}
                      </Typography>
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      {invoice.items.length} item{invoice.items.length !== 1 ? 's' : ''}
                    </Typography>
                  </CardContent>

                  <CardActions sx={{ display: 'flex', flexDirection: 'row-reverse', justifyContent: 'space-between',float: 'right', px: 2, pb: 2 }}>
                    <Button
                      size="small"
                      startIcon={<VisibilityIcon />}
                      onClick={() => handleViewInvoice(invoice.id)}
                    >
                      View
                    </Button>
                    {/* <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handlePrintInvoice(invoice.id)}
                      aria-label="print invoice"
                    >
                      <PrintIcon />
                    </IconButton> */}
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Pagination */}
          {totalPages > 1 && (
            <Stack spacing={2} sx={{ mt: 4, alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, totalInvoices)} of {totalInvoices} invoices
              </Typography>
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={(_event, page) => handlePageChange(page)}
                color="primary"
                disabled={loading}
                showFirstButton
                showLastButton
              />
            </Stack>
          )}
        </>
      )}

      {/* Loading Overlay */}
      {loading && invoices.length > 0 && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            bgcolor: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1300
          }}
        >
          <Box
            sx={{
              bgcolor: 'background.paper',
              borderRadius: 2,
              p: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 2
            }}
          >
            <CircularProgress size={24} />
            <Typography>Loading invoices...</Typography>
          </Box>
        </Box>
      )}
    </Container>
  )
}
