import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Container,
  Box,
  IconButton,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Button,
  Grid,
  Stack,
  Avatar,
  Divider,
  Alert,
  Chip
} from '@mui/material'
import {
  ArrowBack as ArrowBackIcon,
  CalendarToday as CalendarIcon,
  Percent as PercentIcon,
  AccessTime as ClockIcon,
  Scale as ScaleIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  Error as ErrorIcon,
  Payment as PaymentIcon,
  Warning as WarningIcon
} from '@mui/icons-material'
import { loanService } from '../services/loanService'
import { Loan } from '../types'
import { useNotificationContext } from '../components/common/NotificationProvider'
import RecordPaymentDialog from '../components/loans/RecordPaymentDialog'
import PaymentScheduleTable from '../components/loans/PaymentScheduleTable'
import OutstandingBalanceCard from '../components/loans/OutstandingBalanceCard'
import LoanClosureDialog from '../components/loans/LoanClosureDialog'
import TopUpDialog from '../components/loans/TopUpDialog'
import OverduePaymentsBadge from '../components/loans/OverduePaymentsBadge'
import InterestHistoryTimeline from '../components/loans/InterestHistoryTimeline'
import { paymentService, PaymentSchedule, OverduePayment } from '../services/paymentService'
import LoanInterestDetailCard from '@/components/loans/LoanInterestDetailCard'
import formatFirebaseTimestamp, { calculateDueDate } from '@/utils/dateUtil'
import TransactionBar, { TRANSACTION_MENU_ACTIONS } from '@/components/loans/TransactionBar'
import LoanFloatingActions from '@/components/loans/LoanFloatingActions'
import { getReminderMessage } from '@/utils/messageUtil'
import { calculateBalances } from '@/utils/interestCalculationUtil'
import EditTransactionDialog from '@/components/loans/EditTransactionDialog'
import DeleteTransactionDialog from '@/components/loans/DeleteTransactionDialog'
import { Transaction } from '@/types'

export default function LoanDetails() {
  const { showNotification } = useNotificationContext()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loan, setLoan] = useState<Loan | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [isClosureDialogOpen, setIsClosureDialogOpen] = useState(false)
  const [isTopUpDialogOpen, setIsTopUpDialogOpen] = useState(false)
  const [paymentSchedule, setPaymentSchedule] = useState<PaymentSchedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [overduePayments, setOverduePayments] = useState<OverduePayment[]>([])
  const [overdueLoading, setOverdueLoading] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)

  useEffect(() => {
    if (id) {
      fetchLoanDetails(id)
      // fetchPaymentSchedule(id)
      // fetchOverduePayments(id)
    }
  }, [id])

  const fetchLoanDetails = async (loanId: string) => {
    try {
      setLoading(true)
      setError(null)

      const response = await loanService.getLoanById(loanId)

      if (response.success && response.data) {
        setLoan(response.data)
      } else {
        setError('Loan not found')
      }
    } catch (err) {
      console.error('Failed to fetch loan details:', err)
      setError(err instanceof Error ? err.message : 'Failed to load loan details')
      showNotification('Failed to load loan details', 'error')
    } finally {
      setLoading(false)
    }
  }

  const fetchPaymentSchedule = async (loanId: string) => {
    try {
      setScheduleLoading(true)
      setScheduleError(null)

      const response = await paymentService.getPaymentSchedule(loanId)

      if (response.success && response.data) {
        setPaymentSchedule(response.data)
      } else {
        setScheduleError('Payment schedule not found')
      }
    } catch (err) {
      console.error('Failed to fetch payment schedule:', err)
      setScheduleError(err instanceof Error ? err.message : 'Failed to load payment schedule')
      // Don't show notification for schedule errors as it's not critical
    } finally {
      setScheduleLoading(false)
    }
  }

  const fetchOverduePayments = async (loanId: string) => {
    try {
      setOverdueLoading(true)

      const response = await paymentService.getOverduePayments(loanId)

      if (response.success && response.data) {
        // TODO
        // setOverduePayments(response.data)

      }
    } catch (err) {
      console.error('Failed to fetch overdue payments:', err)
      // Silently fail - don't show error for overdue payments
    } finally {
      setOverdueLoading(false)
    }
  }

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
      month: 'long',
      year: 'numeric'
    })
  }

  const formatCustomerName = (customer: any) => {
    if (!customer) return 'Unknown Customer'
    const parts = [customer.firstName, customer.middleName, customer.lastName].filter(Boolean)
    return parts.join(' ')
  }

  const handlePaymentRecorded = () => {
    showNotification('Payment recorded successfully', 'success')
    if (id) {
      fetchLoanDetails(id)
      // fetchPaymentSchedule(id)
      // fetchOverduePayments(id)
    }
  }

  const handleOpenPaymentDialog = () => {
    setIsPaymentDialogOpen(true)
  }

  const handleClosePaymentDialog = () => {
    setIsPaymentDialogOpen(false)
  }

  const handleOpenClosureDialog = () => {
    setIsClosureDialogOpen(true)
  }

  const handleCloseClosureDialog = () => {
    setIsClosureDialogOpen(false)
  }

  const handleLoanClosed = () => {
    showNotification('Loan closed successfully', 'success')
    // Redirect to loans list after closure
    setTimeout(() => {
      navigate('/loans')
    }, 1500)
  }

  const handleOpenTopUpDialog = () => {
    setIsTopUpDialogOpen(true)
  }

  const handleCloseTopUpDialog = () => {
    setIsTopUpDialogOpen(false)
  }

  const handleTopUpProcessed = () => {
    showNotification('Top-up processed successfully', 'success')
    if (id) {
      fetchLoanDetails(id)
      // fetchPaymentSchedule(id)
      // fetchOverduePayments(id)
    }
  }

  const handleTransactionMenuClick = (action: string, transaction: Transaction) => {
    setSelectedTransaction(transaction)
    
    switch (action) {
      case TRANSACTION_MENU_ACTIONS.EDIT:
        setIsEditDialogOpen(true)
        break
      case TRANSACTION_MENU_ACTIONS.DELETE:
        setIsDeleteDialogOpen(true)
        break
      case TRANSACTION_MENU_ACTIONS.DOWNLOAD:
        // TODO: Implement download receipt functionality
        showNotification('Download receipt feature coming soon', 'info')
        break
      default:
        break
    }
  }

  const handleTransactionUpdated = () => {
    if (id) {
      fetchLoanDetails(id)
    }
  }

  const handleTransactionDeleted = () => {
    if (id) {
      fetchLoanDetails(id)
    }
  }

  const balances = loan ? calculateBalances(loan) : null;

  const onWhatsappClick = () => {
    if (!loan || !balances) return;

    const phoneNumber = loan.customerMobile;
    if (phoneNumber) {
      const reminderMessage = getReminderMessage(
        loan.customerName || '',
        balances.principalPending,
        balances.interestPending,
        calculateDueDate(loan.loanDate, loan.tenure, loan.tenureType),
        loan.id,
        loan.tenantId
      );
      const url = `https://wa.me/+91${phoneNumber}?text=${encodeURIComponent(reminderMessage)}`;
      window.open(url, '_blank');
    } else {
      showNotification('Customer WhatsApp number not found!', 'error');
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <IconButton onClick={() => navigate('/loans')} edge="start">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5">Loan Details</Typography>
        </Stack>

        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <CircularProgress sx={{ mb: 2 }} />
            <Typography color="text.secondary">Loading loan details...</Typography>
          </CardContent>
        </Card>
      </Container>
    )
  }

  if (error || !loan) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <IconButton onClick={() => navigate('/loans')} edge="start">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5">Loan Details</Typography>
        </Stack>

        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <ErrorIcon sx={{ fontSize: 48, color: 'error.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>Failed to Load Loan</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>{error}</Typography>
            <Button variant="contained" onClick={() => navigate('/loans')}>
              Back to Loans
            </Button>
          </CardContent>
        </Card>
      </Container>
    )
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3, pb: 10 }}>
      {/* Header */}
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <IconButton onClick={() => navigate('/loans')} edge="start">
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h5">Loan Details</Typography>
          <Chip
            label={loan.status === 'active' ? 'Active' : loan.status === 'closed' ? 'Closed' : loan.status === 'defaulted' ? 'Defaulted' : 'Unknown'}
            color={loan.status === 'active' ? 'success' : loan.status === 'closed' ? 'default' : loan.status === 'defaulted' ? 'error' : 'warning'}
            sx={{
              fontWeight: 'bold',
              fontSize: '0.875rem',
              height: 32,
              minWidth: 90
            }}
          />
        </Stack>
        <Stack direction="row" spacing={2}>
          {/* <Button
            size='small'
            sx={{
              p: 1,
              fontSize: 12
            }}
            variant="contained"
            // startIcon={<PaymentIcon />}
            onClick={handleOpenPaymentDialog}
            disabled={loan?.status === 'closed'}
          >
            Record Payment
          </Button> */}
          {loan?.status === 'active' && (
            <>
              {/* TODO: */}
              {/* <Button
                variant="outlined"
                color="primary"
                onClick={handleOpenTopUpDialog}
              >
                Top-Up
              </Button> */}
              {/* <Button
                variant="outlined"
                color="error"
                onClick={handleOpenClosureDialog}
              >
                Close Loan
              </Button> */}
            </>
          )}
        </Stack>
      </Stack>

      {/* Customer Information */}
      {/* <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Customer Information</Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <Avatar sx={{ bgcolor: 'primary.light', width: 56, height: 56 }}>
                <PersonIcon />
              </Avatar>
              <Box>
                <Typography variant="h6">
                  {loan.customer ? formatCustomerName(loan.customer) : 'Loading...'}
                </Typography>
                {loan.customer && (
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                    <PhoneIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {loan.customer.mobile}
                    </Typography>
                  </Stack>
                )}
              </Box>
            </Stack>
          </CardContent>
        </Card> */}

      {balances && <LoanInterestDetailCard balances={balances} loan={loan} />}

      {/* Content */}
      <Stack spacing={3}>
        {/* Outstanding Balance */}
        {/* <OutstandingBalanceCard
          loan={loan}
          paymentSchedule={paymentSchedule}
          loading={scheduleLoading}
        /> */}

        {/* Overdue Payments Section */}
        {!overdueLoading && overduePayments.length > 0 && (
          <Card sx={{ bgcolor: 'error.lighter', borderColor: 'error.main', borderWidth: 2, borderStyle: 'solid' }}>
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
                <WarningIcon sx={{ color: 'error.main', fontSize: 32 }} />
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" color="error.main" fontWeight="bold">
                    Overdue Payments
                  </Typography>
                  <Typography variant="body2" color="error.dark">
                    {overduePayments.length} installment{overduePayments.length !== 1 ? 's' : ''} overdue - Immediate action required
                  </Typography>
                </Box>
                <OverduePaymentsBadge
                  overdueCount={overduePayments.length}
                  totalOverdueAmount={overduePayments.reduce((sum, p) => sum + p.totalAmount, 0)}
                  size="medium"
                />
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={2}>
                {overduePayments.map((payment) => {
                  const urgencyLevel = payment.daysOverdue > 30 ? 'critical' : payment.daysOverdue > 15 ? 'high' : 'medium'
                  const urgencyColor = urgencyLevel === 'critical' ? 'error' : urgencyLevel === 'high' ? 'warning' : 'info'

                  return (
                    <Card
                      key={payment.installmentNumber}
                      variant="outlined"
                      sx={{
                        bgcolor: 'background.paper',
                        borderColor: urgencyLevel === 'critical' ? 'error.main' : 'divider',
                        borderWidth: urgencyLevel === 'critical' ? 2 : 1
                      }}
                    >
                      <CardContent>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                          <Box sx={{ flexGrow: 1 }}>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                              <Typography variant="subtitle1" fontWeight="bold">
                                Installment #{payment.installmentNumber}
                              </Typography>
                              <Chip
                                label={`${payment.daysOverdue} days overdue`}
                                color={urgencyColor}
                                size="small"
                                icon={<WarningIcon />}
                              />
                            </Stack>

                            <Grid container spacing={2} sx={{ mt: 1 }}>
                              <Grid item xs={6} sm={3}>
                                <Typography variant="caption" color="text.secondary">
                                  Due Date
                                </Typography>
                                <Typography variant="body2" fontWeight="medium">
                                  {formatDate(payment.dueDate)}
                                </Typography>
                              </Grid>
                              <Grid item xs={6} sm={3}>
                                <Typography variant="caption" color="text.secondary">
                                  Principal
                                </Typography>
                                <Typography variant="body2" fontWeight="medium">
                                  {formatCurrency(payment.principalAmount)}
                                </Typography>
                              </Grid>
                              <Grid item xs={6} sm={3}>
                                <Typography variant="caption" color="text.secondary">
                                  Interest
                                </Typography>
                                <Typography variant="body2" fontWeight="medium">
                                  {formatCurrency(payment.interestAmount)}
                                </Typography>
                              </Grid>
                              <Grid item xs={6} sm={3}>
                                <Typography variant="caption" color="text.secondary">
                                  Total Due
                                </Typography>
                                <Typography variant="body2" fontWeight="bold" color="error.main">
                                  {formatCurrency(payment.totalAmount)}
                                </Typography>
                              </Grid>
                            </Grid>
                          </Box>
                        </Stack>
                      </CardContent>
                    </Card>
                  )
                })}
              </Stack>

              <Alert severity="error" sx={{ mt: 2 }}>
                <Typography variant="body2" fontWeight="medium">
                  Please record payment immediately to avoid additional penalties and maintain good loan standing.
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        )}

        {/* Transactions */}
        <Stack direction={'row'} sx={{ display: 'flex', justifyContent: 'space-between', p: 1, alignContent: 'center', alignItems: 'center' }}> <Typography variant="h6" gutterBottom>
          Transactions ({loan.transactions?.length || 0})
        </Typography>
          {/* <Button size='small' variant='outlined' onClick={() => navigate(`/invoice/${loan.id}`)}>
          Print
        </Button> */}
        </Stack>
        {loan.transactions && loan.transactions.length > 0 ? (
          <Stack spacing={0}>
            {loan.transactions.map((transaction, index) => {
              return (
                <TransactionBar 
                  key={transaction.id} 
                  data={transaction}
                  isLoanClosed={loan.status === 'closed'}
                  isFirstTransaction={index === 0}
                  onMenuItemClick={handleTransactionMenuClick}
                />
              )
            })}
          </Stack>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" color="text.secondary">
              No transactions yet
            </Typography>
          </Box>
        )}
      </Stack>

      {/* Record Payment Dialog */}
      {id && (
        <RecordPaymentDialog
          isOpen={isPaymentDialogOpen}
          onClose={handleClosePaymentDialog}
          loanId={id}
          loan={loan}
          onPaymentRecorded={handlePaymentRecorded}
        />
      )}

      {/* Loan Closure Dialog */}
      {id && (
        <LoanClosureDialog
          isOpen={isClosureDialogOpen}
          onClose={handleCloseClosureDialog}
          loanId={id}
          onLoanClosed={handleLoanClosed}
        />
      )}

      {/* Top-Up Dialog */}
      {id && loan && (
        <TopUpDialog
          isOpen={isTopUpDialogOpen}
          onClose={handleCloseTopUpDialog}
          loanId={id}
          currentPrincipal={loan.loanAmount}
          onTopUpProcessed={handleTopUpProcessed}
        />
      )}

      {/* Edit Transaction Dialog */}
      {selectedTransaction && id && (
        <EditTransactionDialog
          isOpen={isEditDialogOpen}
          onClose={() => {
            setIsEditDialogOpen(false)
            setSelectedTransaction(null)
          }}
          transaction={selectedTransaction}
          loanId={id}
          onTransactionUpdated={handleTransactionUpdated}
        />
      )}

      {/* Delete Transaction Dialog */}
      {selectedTransaction && id && (
        <DeleteTransactionDialog
          isOpen={isDeleteDialogOpen}
          onClose={() => {
            setIsDeleteDialogOpen(false)
            setSelectedTransaction(null)
          }}
          transaction={selectedTransaction}
          loanId={id}
          onTransactionDeleted={handleTransactionDeleted}
        />
      )}

      {/* Floating Actions */}
      <LoanFloatingActions
        recordPaymentClick={handleOpenPaymentDialog}
        printclick={() => navigate(`/invoice/${loan.id}`)}
        whatsappClick={() => onWhatsappClick()}
      />
    </Container>
  )
}