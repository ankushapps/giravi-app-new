import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Box,
  Container,
  Typography,
  Avatar,
  Stack,
  Button,
  CircularProgress,
  Alert,
  Divider,
  Paper
} from '@mui/material'
import { Add as AddIcon, ArrowBack } from '@mui/icons-material'
import { Customer, Loan } from '../types'
import { customerService } from '../services/customerService'
import { loanService } from '../services/loanService'
import CustomerLoanCard from '../components/loans/CustomerLoanCard'
import LoanInterestDetailCard from '@/components/loans/LoanInterestDetailCard'
import { calculateBalances } from '@/utils/interestCalculationUtil'

export default function CustomerDetails() {
  const { id: customerId } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loans, setLoans] = useState<Loan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (customerId) {
      fetchCustomerData()
    }
  }, [customerId])

  const fetchCustomerData = async () => {
    try {
      setLoading(true)
      setError(null)

      const [customerRes, loansRes] = await Promise.all([
        customerService.getCustomer(customerId!),
        loanService.getLoansByCustomer(customerId!)
      ])

      if (customerRes.success) {
        setCustomer(customerRes.data)
      }

      if (loansRes.success) {
        setLoans(loansRes.data.loans || loansRes.data)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch customer details')
    } finally {
      setLoading(false)
    }
  }

  const calculateTotals = () => {
    const expected = { principal: 0, interest: 0 }
    const paid = { principal: 0, interest: 0 }
    const pending = { principal: 0, interest: 0 }
    loans?.forEach(loan => {
      if (loan.status === 'active') {
        expected.principal += loan.loanAmount
        expected.interest += loan.outstandingInterest || 0

        paid.principal += loan.principalPaid || 0
        paid.interest += loan.interestPaid || 0

        pending.principal += loan.loanAmount - (loan.principalPaid || 0)
        pending.interest += (loan.outstandingInterest || 0) - (loan.interestPaid || 0)
      }
    })

    return { expected, paid, pending }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)
  }

  const handleAddLoan = () => {
    navigate(`/loans/add?customerId=${customerId}`)
  }

  const handleLoanClick = (loan: Loan) => {
    navigate(`/loans/${loan.id}`)
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )
  }

  if (error || !customer) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">{error || 'Customer not found'}</Alert>
      </Container>
    )
  }

  const totals = calculateTotals()

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/customers')}
        sx={{ mb: 2 }}
      >
        Back to Customers
      </Button>

      {/* Customer Header */}
      <Paper sx={{ p: 1, mb: 1 }}>
        <Stack direction="row" spacing={2} alignItems="center" mb={2}>
          <Avatar
            sx={{
              width: 30,
              height: 30,
              bgcolor: 'primary.main',
              fontSize: '1rem'
            }}
          >
            {customer.firstName.charAt(0)}{customer.lastName.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight="bold">
              {customer.firstName} {customer.middleName} {customer.lastName}
            </Typography>
            <Typography variant="h6" color="primary.main">
              {customer.mobile}
            </Typography>
          </Box>
        </Stack>

        {/* Summary Section */}
        <Box sx={{ bgcolor: 'grey.50', p: 1, borderRadius: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" mb={1}>
            # As on Date
          </Typography>

          <Stack direction="row" spacing={4}>
            <Box flex={1}>
              <Typography variant="body1" sx={{ p: 2 }} color="text.secondary">
              </Typography>
              <Typography variant="body1" color="text.secondary">
                Expected
              </Typography>
              <Typography variant="body1" color="success.main">
                Paid
              </Typography>
              <Typography variant="body1" color="warning.main">
                Pending
              </Typography>
            </Box>

            <Box flex={1} textAlign="right">
              <Typography variant="body2" color="text.secondary" mb={1}>
                Principal
              </Typography>
              <Typography variant="body1" fontWeight="bold">
                {formatCurrency(totals.expected.principal)}
              </Typography>
              <Typography variant="body1" fontWeight="bold" color="success.main">
                {formatCurrency(totals.paid.principal)}
              </Typography>
              <Typography variant="body1" fontWeight="bold" color="warning.main">
                {formatCurrency(totals.pending.principal)}
              </Typography>
            </Box>

            <Box flex={1} textAlign="right">
              <Typography variant="body2" color="text.secondary" mb={1}>
                Interest
              </Typography>
              <Typography variant="body1" fontWeight="bold">
                {formatCurrency(totals.expected.interest)}
              </Typography>
              <Typography variant="body1" fontWeight="bold" color="success.main">
                {formatCurrency(totals.paid.interest)}
              </Typography>
              <Typography variant="body1" fontWeight="bold" color="warning.main">
                {formatCurrency(totals.pending.interest)}
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Paper>

      {/* Loans Section */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5" fontWeight="bold">
          Loans
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddLoan}
        >
          Add Loan
        </Button>
      </Stack>

      {loans.length === 0 ? (
        <Alert severity="info">No loans found for this customer</Alert>
      ) : (
        <Stack spacing={2}>
          {loans.map((loan, index) => {
            const balances = calculateBalances(loan);
            return <LoanInterestDetailCard
              onCardClick={() => navigate(`/loans/${loan.id}`)}
              balances={balances}
              loan={loan} />
          }
          )}
        </Stack>
      )}
    </Container>
  )
}
