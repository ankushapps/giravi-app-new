import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  Stack,
  CircularProgress
} from '@mui/material'
import {
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  HourglassEmpty as HourglassIcon
} from '@mui/icons-material'
import { PaymentScheduleItem } from '../../services/paymentService'

interface PaymentScheduleTableProps {
  schedule: PaymentScheduleItem[]
  loading?: boolean
}

export default function PaymentScheduleTable({ schedule, loading = false }: PaymentScheduleTableProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusChip = (item: PaymentScheduleItem) => {
    if (item.isPaid) {
      return (
        <Chip
          icon={<CheckCircleIcon />}
          label="Paid"
          color="success"
          size="small"
          sx={{ fontWeight: 600 }}
        />
      )
    }
    
    if (item.isPartiallyPaid) {
      return (
        <Chip
          icon={<HourglassIcon />}
          label="Partial"
          color="warning"
          size="small"
          sx={{ fontWeight: 600 }}
        />
      )
    }
    
    if (item.isOverdue) {
      return (
        <Chip
          icon={<WarningIcon />}
          label={`Overdue (${item.daysOverdue}d)`}
          color="error"
          size="small"
          sx={{ fontWeight: 600 }}
        />
      )
    }
    
    return (
      <Chip
        icon={<ScheduleIcon />}
        label="Unpaid"
        color="default"
        size="small"
        sx={{ fontWeight: 600 }}
      />
    )
  }

  const getRowStyle = (item: PaymentScheduleItem) => {
    if (item.isOverdue) {
      return {
        bgcolor: 'error.lighter',
        '&:hover': { bgcolor: 'error.light' }
      }
    }
    
    if (item.isPaid) {
      return {
        bgcolor: 'success.lighter',
        '&:hover': { bgcolor: 'success.light' }
      }
    }
    
    return {}
  }

  if (loading) {
    return (
      <Paper sx={{ borderRadius: 2, p: 4, textAlign: 'center' }}>
        <CircularProgress sx={{ mb: 2 }} />
        <Typography color="text.secondary">Loading payment schedule...</Typography>
      </Paper>
    )
  }

  if (!schedule || schedule.length === 0) {
    return (
      <Paper sx={{ borderRadius: 2, p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No payment schedule available</Typography>
      </Paper>
    )
  }

  return (
    <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Installment
            </TableCell>
            <TableCell sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Due Date
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Principal
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Interest
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Total Amount
            </TableCell>
            <TableCell sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Status
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem' }}>
              Paid Amount
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {schedule.map((item) => (
            <TableRow
              key={item.installmentNumber}
              sx={getRowStyle(item)}
            >
              <TableCell>
                <Typography variant="body2" fontWeight="medium">
                  #{item.installmentNumber}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="body2">
                  {formatDate(item.dueDate)}
                </Typography>
                {item.paidDate && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Paid: {formatDate(item.paidDate)}
                  </Typography>
                )}
              </TableCell>
              <TableCell align="right">
                <Stack spacing={0.5} alignItems="flex-end">
                  <Typography variant="body2" fontWeight="medium">
                    {formatCurrency(item.principalAmount)}
                  </Typography>
                  {item.principalPaid > 0 && (
                    <Typography variant="caption" color="success.main">
                      Paid: {formatCurrency(item.principalPaid)}
                    </Typography>
                  )}
                </Stack>
              </TableCell>
              <TableCell align="right">
                <Stack spacing={0.5} alignItems="flex-end">
                  <Typography variant="body2" fontWeight="medium">
                    {formatCurrency(item.interestAmount)}
                  </Typography>
                  {item.interestPaid > 0 && (
                    <Typography variant="caption" color="success.main">
                      Paid: {formatCurrency(item.interestPaid)}
                    </Typography>
                  )}
                </Stack>
              </TableCell>
              <TableCell align="right">
                <Typography variant="body2" fontWeight="bold">
                  {formatCurrency(item.totalAmount)}
                </Typography>
              </TableCell>
              <TableCell>
                {getStatusChip(item)}
              </TableCell>
              <TableCell align="right">
                <Typography 
                  variant="body2" 
                  fontWeight="medium"
                  color={item.paidAmount > 0 ? 'success.main' : 'text.secondary'}
                >
                  {formatCurrency(item.paidAmount)}
                </Typography>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
