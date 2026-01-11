import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Container, 
  Typography, 
  Button, 
  Box, 
  Grid, 
  CircularProgress, 
  Stack,
  Pagination
} from '@mui/material'
import { Add as AddIcon, CreditCard as CreditCardIcon, ErrorOutline } from '@mui/icons-material'
import { loanService } from '../services/loanService'
import { Loan } from '../types'
import Breadcrumb from '../components/ui/Breadcrumb'
import RetryButton from '../components/ui/RetryButton'
import ErrorBoundary from '../components/ui/ErrorBoundary'
import { useNotificationContext } from '../components/common/NotificationProvider'
import LoanCardV2 from '@/components/loans/LoanCardV2'

export default function Loans() {
    const { showNotification } = useNotificationContext()
    const navigate = useNavigate()
    const [loans, setLoans] = useState<Loan[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalLoans, setTotalLoans] = useState(0)
    const limit = 10

    const fetchLoans = async (page = 1, search = '') => {
        try {
            setLoading(true)
            setError(null)
            
            console.log('Fetching loans:', { page, search, limit })
            const response = await loanService.getLoans(page, limit, search)
            
            console.log('API Response:', response)
            
            if (response.data && response.data.loans) {
                setLoans(response.data.loans)
                setTotalPages(response.data.pagination.totalPages)
                setTotalLoans(response.data.pagination.totalItems)
                setCurrentPage(response.data.pagination.currentPage)
            } else {
                setLoans([])
                setTotalPages(1)
                setTotalLoans(0)
            }
        } catch (err) {
            console.error('Failed to fetch loans:', err)
            let errorMessage = 'Failed to load loans'
            if (err instanceof Error) {
                if (err.message.includes('network') || err.message.includes('fetch')) {
                    errorMessage = 'Network error. Please check your connection.'
                } else {
                    errorMessage = err.message
                }
            }
            setError(errorMessage)
            showNotification(errorMessage, 'error')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchLoans(1, '')
    }, [])

    const handlePageChange = (page: number) => {
        fetchLoans(page, '')
    }



    if (loading && loans.length === 0) {
        return (
            <Container maxWidth="lg" sx={{ py: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                    <Typography variant="h4" component="h1">
                        Loans
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/loans/add')}
                    >
                        Add Loan
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <CircularProgress size={40} sx={{ mb: 2 }} />
                    <Typography color="text.secondary">Loading loans...</Typography>
                </Box>
            </Container>
        )
    }

    if (error) {
        return (
            <Container maxWidth="lg" sx={{ py: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                    <Typography variant="h4" component="h1">
                        Loans
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/loans/add')}
                    >
                        Add Loan
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <ErrorOutline sx={{ fontSize: 48, color: 'error.main', mb: 2 }} />
                    <Typography variant="h6" gutterBottom>
                        Failed to Load Loans
                    </Typography>
                    <Typography color="text.secondary" sx={{ mb: 3 }}>
                        {error}
                    </Typography>
                    <RetryButton
                        onRetry={() => fetchLoans(currentPage, '')}
                        className="px-6 py-3"
                    >
                        Try Again
                    </RetryButton>
                </Box>
            </Container>
        )
    }

    return (
        <ErrorBoundary>
        <Container maxWidth="lg" sx={{ py: 3 }}>
            {/* Header */}
            <Box sx={{ mb: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Box>
                        <Typography variant="h4" component="h1">
                           Loans
                        </Typography>
                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                            {totalLoans} loan{totalLoans !== 1 ? 's' : ''} total
                        </Typography>
                    </Box>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/loans/add')}
                    >
                        Add Loan
                    </Button>
                </Stack>
                <Breadcrumb
                    items={[
                        { label: 'Loans', current: true }
                    ]}
                />
            </Box>

            {/* Loan List */}
            {loans.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <CreditCardIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="h6" gutterBottom>
                        No Loans Found
                    </Typography>
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {loans.map((loan) => (
                        <Grid item xs={12} sm={6} md={4} key={loan.id}>
                            <LoanCardV2
                                loan={loan}
                                onClick={() => navigate(`/loans/${loan.id}`)}
                            />
                        </Grid>
                    ))}
                </Grid>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <Stack spacing={2} sx={{ mt: 4 }}>
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                        Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, totalLoans)} of {totalLoans} loans
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Pagination 
                            count={totalPages} 
                            page={currentPage} 
                            onChange={(_, page) => handlePageChange(page)}
                            color="primary"
                            disabled={loading}
                            showFirstButton
                            showLastButton
                        />
                    </Box>
                </Stack>
            )}

            {/* Loading Overlay */}
            {loading && loans.length > 0 && (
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
                        zIndex: 9999
                    }}
                >
                    <Box sx={{ bgcolor: 'background.paper', borderRadius: 2, p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
                        <CircularProgress size={24} />
                        <Typography>Loading loans...</Typography>
                    </Box>
                </Box>
            )}
        </Container>
        </ErrorBoundary>
    )
}