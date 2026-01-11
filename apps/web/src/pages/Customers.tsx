import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Container,
    Typography,
    Button,
    Box,
    CircularProgress,
    Stack,
    Grid,
    Pagination
} from '@mui/material'
import {
    Add as AddIcon,
    PersonOutline as PersonOutlineIcon,
    ErrorOutline as ErrorOutlineIcon
} from '@mui/icons-material'
import { customerService } from '../services/customerService'
import { Customer } from '../types'
import CustomerCard from '../components/customers/CustomerCard'
import { useNotificationContext } from '../components/common/NotificationProvider'

export default function Customers() {
    const navigate = useNavigate()
    const { showNotification } = useNotificationContext()
    const [customers, setCustomers] = useState<Customer[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [searchTerm] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalCustomers, setTotalCustomers] = useState(0)
    const limit = 10

    const fetchCustomers = async (page = 1, search = '') => {
        try {
            setLoading(true)
            setError(null)

            console.log('Fetching customers:', { page, search, limit })
            const response = await customerService.getCustomers(page, limit, search)

            console.log('API Response:', response)

            if (response.data && response.data.customers) {
                setCustomers(response.data.customers)
                setTotalPages(response.data.pagination.totalPages)
                setTotalCustomers(response.data.pagination.totalItems)
                setCurrentPage(response.data.pagination.currentPage)
            } else {
                setCustomers([])
                setTotalPages(1)
                setTotalCustomers(0)
            }
        } catch (err) {
            console.error('Failed to fetch customers:', err)
            setError(err instanceof Error ? err.message : 'Failed to load customers')
            showNotification('Failed to load customers', 'error')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchCustomers(1, searchTerm)
    }, [])

    const handlePageChange = (page: number) => {
        fetchCustomers(page, searchTerm)
    }



    if (loading && customers.length === 0) {
        return (
            <Container maxWidth="lg" sx={{ py: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                    <Typography variant="h4" component="h1">
                        Customers
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/customers/add')}
                    >
                        Add Customer
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <CircularProgress size={48} sx={{ mb: 2 }} />
                    <Typography variant="body1" color="text.secondary">
                        Loading customers...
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
                        Customers
                    </Typography>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/customers/add')}
                    >
                        Add Customer
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <ErrorOutlineIcon sx={{ fontSize: 64, color: 'error.main', mb: 2 }} />
                    <Typography variant="h6" gutterBottom>
                        Failed to Load Customers
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                        {error}
                    </Typography>
                    <Button
                        variant="contained"
                        onClick={() => fetchCustomers(currentPage, searchTerm)}
                    >
                        Try Again
                    </Button>
                </Box>
            </Container>
        )
    }

    return (
        <Container maxWidth="lg" sx={{ py: 3 }}>
            {/* Header */}
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
                <Box>
                    <Typography variant="h4" component="h1">
                        Customers
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {totalCustomers} customer{totalCustomers !== 1 ? 's' : ''} total
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => navigate('/customers/add')}
                >
                    Add Customer
                </Button>
            </Stack>

            {/* Customer List */}
            {customers.length === 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <PersonOutlineIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
                    <Typography variant="h6" gutterBottom>
                        No Customers Found
                    </Typography>
                    {/* <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                        {searchTerm ? 'No customers match your search criteria.' : 'Get started by adding your first customer.'}
                    </Typography> */}
                    {/* <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => navigate('/customers/add')}
                    >
                        Add Customer
                    </Button> */}
                </Box>
            ) : (
                <>
                    <Grid container spacing={2}>
                        {customers.map((customer) => (
                            <Grid item xs={12} sm={6} md={4} key={customer.id}>
                                <CustomerCard
                                    customer={customer}
                                    onClick={() => navigate(`/customers/${customer.id}`)}
                                />
                            </Grid>
                        ))}
                    </Grid>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <Stack spacing={2} sx={{ mt: 4, alignItems: 'center' }}>
                            <Typography variant="body2" color="text.secondary">
                                Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, totalCustomers)} of {totalCustomers} customers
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
            {loading && customers.length > 0 && (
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
                        zIndex: 1300,
                    }}
                >
                    <Box
                        sx={{
                            bgcolor: 'background.paper',
                            borderRadius: 2,
                            p: 3,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                        }}
                    >
                        <CircularProgress size={24} />
                        <Typography>Loading customers...</Typography>
                    </Box>
                </Box>
            )}
        </Container>
    )
}