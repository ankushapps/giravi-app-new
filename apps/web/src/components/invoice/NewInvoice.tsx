import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Divider, Fab } from '@mui/material'
import { Print } from '@mui/icons-material'
import { InvoiceProps } from '../../types/invoice'
import { formatCurrency } from '../../utils'
import formatFirebaseTimestamp, { calculateDueDate } from '@/utils/dateUtil'
import { useEffect } from 'react'

/**
 * NewInvoice component for displaying and printing jewelry invoices
 * Includes rate column in the items table
 * Optimized for A4 single-page printing
 */
export default function NewInvoice({ invoice, onPrint }: InvoiceProps) {
  // Sanitize a string to be safe for filenames: remove/replace characters not allowed in filenames
  const sanitizeForFilename = (str?: string) => {
    if (!str) return 'invoice'
    // Replace path separators and characters Windows doesn't like, trim spaces
    return str.replace(/[\\/:*?"<>|]/g, '').trim() || 'invoice'
  }

  useEffect(() => {
    const nameParts = [invoice?.invoiceNumber, invoice?.customerName].filter(Boolean);
    const filename = sanitizeForFilename(nameParts.join('_'));
    document.title = 'Invoice_#'+filename;
  }, []);

  const handlePrint = () => {
    // If the parent passed a custom print handler, call it (it may handle saving/printing)
    if (onPrint) {
      onPrint()
      return
    }

    // For browsers that derive the saved filename from document.title when printing to PDF,
    // temporarily set document.title to "<invoiceNumber> - <customerName>".
    if (typeof window !== 'undefined' && window.document) {
      const originalTitle = document.title
      const nameParts = [invoice?.invoiceNumber, invoice?.customerName].filter(Boolean)
      const filename = sanitizeForFilename(nameParts.join(' - '))
      try {
        document.title = filename
        // Use a short timeout to ensure title change is registered before the print dialog opens
        window.print()
      } finally {
        // Restore original title after a small delay to avoid interrupting printing in some browsers
        // setTimeout(() => {
        //   // document.title = originalTitle
        // }, 500)
      }
    }
  }

  return (
    <Paper
      elevation={3}
      sx={{
        maxWidth: 800,
        mx: 'auto',
        p: 4,
        '@media print': {
          boxShadow: 'none',
          p: '8px 4px !important',
          maxWidth: '100%',
          margin: '0 !important',
          // transform: 'scale(0.9)',
          // transformOrigin: 'top center',
          // pageBreakAfter: 'avoid',
          // pageBreakInside: 'avoid',
          width: '100%',
          // height: '100%',
          '& *': {
            pageBreakInside: 'avoid !important',
          },
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          bgcolor: 'white',
          p: 2,
          mb: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 3,
          '@media print': {
            p: '4px !important',
            mb: '4px !important',
            gap: '8px !important',
          },
        }}
      >
        {/* Logo Section */}
        <Box
          sx={{
            width: '100px',
            height: '100px',
            // bgcolor: '#B8621B',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            '@media print': {
              width: '100px !important',
              height: '100px !important',
            },
          }}
        >
          {/* TODO: Replace logo link with tenant data */}
          <img style={{ width: '100px',
            height: '100px',}} src='https://firebasestorage.googleapis.com/v0/b/giravi-prod.firebasestorage.app/o/shiv_jewellers_logo.png?alt=media&token=111d4548-0742-4a2b-b053-0621d06360e1' />
          {/* Placeholder for logo - replace with actual logo image */}
          {/* <Typography variant="h2" sx={{ color: 'white', fontWeight: 'bold', fontSize: '12px' }}>
            शिव
          </Typography> */}
        </Box>

        {/* Business Details Section - Right Aligned */}
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="h4" fontWeight="bold" sx={{ color: '#B8621B', mb: 1 }}>
            शिव ज्वेलर्स
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            पुणे पंढरपूर रोड, नातेपुते
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
           तालुका: माळशिरस, जिल्हा: सोलापूर, ४१३१०९
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            ८९७५५०६८६६, ९५११२४६१९४
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ mb: 1, '@media print': { mb: '2px !important' } }} />

      {/* Floating Print Button - Hidden on print */}
      <Fab
        color="primary"
        aria-label="print"
        onClick={handlePrint}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          '@media print': {
            display: 'none',
          },
        }}
      >
        <Print />
      </Fab>

      {/* Invoice Details */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3, '@media print': { mb: '8px !important', gap: '8px !important' } }}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            नंबर:
          </Typography>
          <Typography variant="h6" fontWeight="bold">
            {invoice.invoiceNumber}
          </Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="body2" color="text.secondary">
            दि. (Date)
          </Typography>
          <Typography variant="h6" fontWeight="bold">
            {formatFirebaseTimestamp(invoice.date as any)}
          </Typography>
        </Box>
      </Box>

      {/* Customer Details */}
      <Box sx={{ mb: 3, '@media print': { mb: '8px !important' } }}>
        <Typography variant="h6" fontWeight="bold" color="InfoText">
          नाव: {invoice.customerName}
        </Typography>

        {invoice.customerAddress && (
          <Typography variant="body2" color="InfoText" sx={{ mt: 0.5 }}>
            रा. (Address): {invoice.customerAddress}
          </Typography>
        )}
        {invoice.customerMobile && (
          <Typography variant="body2" color="InfoText">
            मोबा. (Mobile): {invoice.customerMobile}
          </Typography>
        )}
      </Box>

      <Divider sx={{ my: 2, '@media print': { my: '4px !important' } }} />

      {/* Items Table - WITH RATE COLUMN */}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'warning.light' }}>
              <TableCell sx={{ fontWeight: 'bold', py: 1 }}>
                तपशील (Description)
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold', py: 1 }}>
                वजन (Weight)
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold', py: 1 }}>
                दर (Rate)
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold', py: 1 }}>
                एकूण रुपये (Total)
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {invoice.items.map((item, index) => (
              <TableRow key={index}>
                <TableCell sx={{ py: 1 }}>{item.description}</TableCell>
                <TableCell align="right" sx={{ py: 1 }}>{item.weight}g</TableCell>
                <TableCell align="right" sx={{ py: 1 }}>{formatCurrency(item.rate)}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 'medium', py: 1 }}>
                  {formatCurrency(item.total)}
                </TableCell>
              </TableRow>
            ))}

            {/* Empty rows for spacing - only if less than 3 items */}
            {invoice.items.length < 3 && Array.from({ length: 3 - invoice.items.length }).map((_, i) => (
              <TableRow key={`empty-${i}`}>
                <TableCell sx={{ py: 1 }}>&nbsp;</TableCell>
                <TableCell sx={{ py: 1 }}>&nbsp;</TableCell>
                <TableCell sx={{ py: 1 }}>&nbsp;</TableCell>
                <TableCell sx={{ py: 1 }}>&nbsp;</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Total Section */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 2, '@media print': { mt: '4px !important', mb: '6px !important' } }}>
        <Box sx={{ minWidth: 250 }}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              p: 2,
              bgcolor: 'warning.light',
              borderRadius: 1,
              '@media print': {
                p: '6px !important',
              },
            }}
          >
            <Typography variant="h6" fontWeight="bold">
              एकूण (Total)
            </Typography>
            <Typography variant="h6" fontWeight="bold">
              {formatCurrency(invoice.total)}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Terms and Conditions */}
      <Box
        sx={{
          bgcolor: 'grey.100',
          p: 1.5,
          borderRadius: 1,
          mb: 2,
          '@media print': {
            p: '6px !important',
            mb: '6px !important',
            mt: '12px !important',
          },
        }}
      >
        <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
          टिप (Note):
        </Typography>
        <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.875rem' }}>
          ✦ दागिने घेतेवेळी दिशील आणि वजन तपासून घेणे.
        </Typography>
        <Typography variant="body2" sx={{ fontSize: '0.875rem' }}>
          ✦ येथे दागिन्यांच्या शुद्धतेची गॅरंटी आहे. तुटण्याची नाही.
        </Typography>
        {invoice.notes && (
          <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic', fontSize: '0.875rem' }}>
            {invoice.notes}
          </Typography>
        )}
      </Box>

      {/* Signature */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3, '@media print': { mt: '10px !important' } }}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Customer Signature
          </Typography>
          <Box sx={{ borderBottom: '1px solid', borderColor: 'grey.400', width: 150, mt: 2 }} />
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Authorized Signature
          </Typography>
          <Box sx={{ borderBottom: '1px solid', borderColor: 'grey.400', width: 150, mt: 2 }} />
        </Box>
      </Box>
    </Paper>
  )
}
