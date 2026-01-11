import { Box, Paper, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Divider, Fab } from '@mui/material'
import { Print } from '@mui/icons-material'
import { InvoiceProps } from '../../types/invoice'
import { formatCurrency } from '../../utils'
import { calculateDueDate } from '@/utils/dateUtil';
/**
 * Invoice component for displaying and printing jewelry loan invoices
 * Based on traditional jewelry store invoice format
 */
export default function Invoice({ invoice, onPrint }: InvoiceProps) {
  const handlePrint = () => {
    if (onPrint) {
      onPrint()
    } else {
      window.print()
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
          transform: 'scale(0.9)',
          transformOrigin: 'top center',
          pageBreakAfter: 'avoid',
          pageBreakInside: 'avoid',
          width: '100%',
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
            width: 100,
            height: 100,
            bgcolor: '#B8621B',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            '@media print': {
              width: '60px !important',
              height: '60px !important',
            },
          }}
        >
          {/* Placeholder for logo - replace with actual logo image */}
          <Typography variant="h2" sx={{ color: 'white', fontWeight: 'bold', fontSize: '12px' }}>
            शिव
          </Typography>
        </Box>

        {/* Business Details Section - Right Aligned */}
        <Box sx={{ textAlign: 'right' }}>
          <Typography variant="h4" fontWeight="bold" sx={{ color: '#B8621B', mb: 1 }}>
            शिव ज्वेलर्स
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            पुणे - पेडसपूर रोड, नारीपुर्त
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            ता. धामणगाव जि. सोलापूर, महाराष्ट्र
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
            8975506866, 9511246194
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
            {new Date(String(invoice.date)).toLocaleDateString('en-IN')}
          </Typography>
        </Box>
      </Box>

      {/* Customer Details */}
      <Box sx={{ mb: 3, '@media print': { mb: '8px !important' } }}>
        <Typography variant="h6" fontWeight="bold" color="InfoText">
          श्री. {invoice.customerName}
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

      {/* Items Table */}
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'warning.light' }}>
              <TableCell sx={{ fontWeight: 'bold' }}>
                तपशील (Description)
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                वजन (Weight)
              </TableCell>
              {/* <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                दर (Rate)
              </TableCell> */}
              <TableCell align="right" sx={{ fontWeight: 'bold' }}>
                एकूण रुपये (Total)
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {invoice.items.map((item, index) => (
              <TableRow key={index}>
                <TableCell>{item.description}</TableCell>
                <TableCell align="right">{item.weight}g</TableCell>
                {/* <TableCell align="right">{formatCurrency(item.rate)}</TableCell> */}
                <TableCell align="right" sx={{ fontWeight: 'medium' }}>
                  {formatCurrency(item.total)}
                </TableCell>
              </TableRow>
            ))}

            {/* Empty rows for spacing */}
            {invoice.items.length < 4 && Array.from({ length: 4 - invoice.items.length }).map((_, i) => (
              <TableRow key={`empty-${i}`}>
                <TableCell>&nbsp;</TableCell>
                <TableCell>&nbsp;</TableCell>
                <TableCell>&nbsp;</TableCell>
                <TableCell>&nbsp;</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Total Section */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1, mb: 3, '@media print': { mt: '4px !important', mb: '8px !important' } }}>
        <Box sx={{ minWidth: 250 }}>
          {/* <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body1">
              अक्षरी रु. (Amount in words)
            </Typography>
          </Box> */}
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

      {/* Loan Details Section */}
      {invoice.loanDetails && (
        <>
          <Divider sx={{ my: 2, '@media print': { my: '4px !important' } }} />
          <Box
            sx={{
              bgcolor: 'primary.50',
              border: '1px solid',
              borderColor: 'primary.200',
              p: 1.5,
              borderRadius: 1,
              mb: 2,
              '@media print': {
                p: '6px !important',
                mb: '6px !important',
              },
            }}
          >
            <Typography variant="subtitle2" fontWeight="bold" sx={{ color: 'primary.main', mb: 1 }}>
              कर्ज तपशील (Loan Details)
            </Typography>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', fontSize: '0.875rem' }}>
              <Typography variant="body2">
                <strong>रक्कम:</strong> {formatCurrency(invoice.loanDetails.loanAmount)}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>•</Typography>
              <Typography variant="body2">
                <strong>व्याज:</strong> {invoice.loanDetails.interestRate}% ({invoice.loanDetails.interestCalculationType})
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>•</Typography>
              <Typography variant="body2">
                <strong>कालावधी:</strong> {invoice.loanDetails.tenure} {invoice.loanDetails.tenureType === 'months' ? 'महिने' : 'दिवस'}
              </Typography>
              {invoice.loanDetails.maturityDate && (
                <>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>•</Typography>
                  <Typography variant="body2">
                    <strong>अंतिम तारीख:</strong> {calculateDueDate(invoice.loanDetails.loanDate, invoice.loanDetails.tenure, invoice.loanDetails.tenureType)}
                  </Typography>
                </>
              )}
              {invoice.loanDetails.totalInterest && (
                <>
                  {/* <Typography variant="body2" sx={{ color: 'text.secondary' }}>•</Typography> */}
                  <Typography variant="body2" sx={{ color: 'warning.main', fontWeight: 'bold' }}>
                    एकूण व्याज: {formatCurrency(invoice.loanDetails.totalInterest)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>•</Typography>
                  <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 'bold' }}>
                    परतफेड: {formatCurrency(Number(invoice.loanDetails.loanAmount) + Number(invoice.loanDetails.totalInterest))}
                  </Typography>
                </>
              )}
            </Box>
          </Box>
        </>
      )}

      {/* Terms and Conditions */}
      <Box
        sx={{
          bgcolor: 'grey.100',
          p: 2,
          borderRadius: 1,
          mb: 2,
          '@media print': {
            p: '6px !important',
            mb: '6px !important',
            mt: '20px !important',
          },
        }}
      >
        <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
          टिप (Note):
        </Typography>
        <Typography variant="body2" sx={{ mb: 0.5 }}>
          ✦ दागिने घेतेवेळी दिशील आणि वजन तपासून घेणे.
        </Typography>
        <Typography variant="body2">
          ✦ येथे दागिन्यांच्या शुद्धतेची गॅरंटी आहे. तुटण्याची नाही.
        </Typography>
        {invoice.notes && (
          <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
            {invoice.notes}
          </Typography>
        )}
      </Box>

      {/* Signature */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4, '@media print': { mt: '12px !important' } }}>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Customer Signature
          </Typography>
          <Box sx={{ borderBottom: '1px solid', borderColor: 'grey.400', width: 150, mt: 3 }} />
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Authorized Signature
          </Typography>
          <Box sx={{ borderBottom: '1px solid', borderColor: 'grey.400', width: 150, mt: 3 }} />
        </Box>
      </Box>
    </Paper>
  )
}
