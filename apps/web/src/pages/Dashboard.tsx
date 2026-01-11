import { useState, useEffect } from 'react'
import { Container, Typography, Grid, Card, CardContent, Box, Stack, Avatar, CircularProgress, Alert } from '@mui/material'
import AttachMoneyIcon from '@mui/icons-material/AttachMoney'
import PeopleIcon from '@mui/icons-material/People'
import PersonIcon from '@mui/icons-material/Person'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import { dashboardService } from '../services/dashboardService'
import { InterestIncomeStats } from '../types'

export default function Dashboard() {
    const [interestStats, setInterestStats] = useState<InterestIncomeStats | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetchInterestStats()
    }, [])

    const fetchInterestStats = async () => {
        try {
            setLoading(true)
            setError(null)
            const stats = await dashboardService.getInterestIncome()
            setInterestStats(stats)
        } catch (err) {
            console.error('Error fetching interest stats:', err)
            setError('Failed to load interest income statistics')
        } finally {
            setLoading(false)
        }
    }

    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount)
    }

    return (
        <Box sx={{ width: '100%', padding: 1 }}>
            {/* Overview Section */}
            <Box sx={{ mb: { xs: 3, sm: 4 } }}>
                <Typography 
                    variant="h4" 
                    sx={{ 
                        mb: { xs: 2, sm: 3 },
                        fontWeight: 700,
                    }}
                >
                    Overview
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <Grid container spacing={{ xs: 1.5, sm: 2 }}>
                    {/* Daily Interest Income Card */}
                    <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ height: '100%' }}>
                            <CardContent>
                                <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
                                    <Avatar 
                                        sx={{ 
                                            bgcolor: 'success.lighter',
                                            color: 'success.dark',
                                            width: { xs: 40, sm: 48 },
                                            height: { xs: 40, sm: 48 },
                                        }}
                                    >
                                        <AttachMoneyIcon fontSize="small" />
                                    </Avatar>
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary"
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            Daily Interest Income
                                        </Typography>
                                        {loading ? (
                                            <CircularProgress size={20} />
                                        ) : (
                                            <Typography 
                                                variant="h5" 
                                                fontWeight="bold"
                                                sx={{ 
                                                    fontSize: { xs: '1.25rem', sm: '1.5rem' },
                                                    lineHeight: 1.2,
                                                }}
                                            >
                                                {interestStats ? formatCurrency(interestStats.totalDailyInterestIncome) : '₹0'}
                                            </Typography>
                                        )}
                                        <Typography 
                                            variant="caption" 
                                            color="text.secondary"
                                            sx={{ fontSize: { xs: '0.6875rem', sm: '0.75rem' } }}
                                        >
                                            per day
                                        </Typography>
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Monthly Interest Income Card */}
                    <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ height: '100%' }}>
                            <CardContent>
                                <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
                                    <Avatar 
                                        sx={{ 
                                            bgcolor: 'primary.lighter',
                                            color: 'primary.dark',
                                            width: { xs: 40, sm: 48 },
                                            height: { xs: 40, sm: 48 },
                                        }}
                                    >
                                        <TrendingUpIcon fontSize="small" />
                                    </Avatar>
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary"
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            Projected Monthly Income
                                        </Typography>
                                        {loading ? (
                                            <CircularProgress size={20} />
                                        ) : (
                                            <Typography 
                                                variant="h5" 
                                                fontWeight="bold"
                                                sx={{ 
                                                    fontSize: { xs: '1.25rem', sm: '1.5rem' },
                                                    lineHeight: 1.2,
                                                }}
                                            >
                                                {interestStats ? formatCurrency(interestStats.totalMonthlyInterestIncome) : '₹0'}
                                            </Typography>
                                        )}
                                        <Typography 
                                            variant="caption" 
                                            color="text.secondary"
                                            sx={{ fontSize: { xs: '0.6875rem', sm: '0.75rem' } }}
                                        >
                                            per month
                                        </Typography>
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* Pending Dues Card */}
                    <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ height: '100%' }}>
                            <CardContent>
                                <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
                                    <Avatar 
                                        sx={{ 
                                            bgcolor: 'error.lighter',
                                            color: 'error.dark',
                                            width: { xs: 40, sm: 48 },
                                            height: { xs: 40, sm: 48 },
                                        }}
                                    >
                                        <AttachMoneyIcon fontSize="small" />
                                    </Avatar>
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary"
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            Pending Dues
                                        </Typography>
                                        <Typography 
                                            variant="h5" 
                                            fontWeight="bold"
                                            sx={{ 
                                                fontSize: { xs: '1.25rem', sm: '1.5rem' },
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            $2,500
                                        </Typography>
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* New Customers Card */}
                    <Grid item xs={12} sm={6} md={3}>
                        <Card sx={{ height: '100%' }}>
                            <CardContent>
                                <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
                                    <Avatar 
                                        sx={{ 
                                            bgcolor: 'info.lighter',
                                            color: 'info.dark',
                                            width: { xs: 40, sm: 48 },
                                            height: { xs: 40, sm: 48 },
                                        }}
                                    >
                                        <PeopleIcon fontSize="small" />
                                    </Avatar>
                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary"
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            New Customers
                                        </Typography>
                                        <Typography 
                                            variant="h5" 
                                            fontWeight="bold"
                                            sx={{ 
                                                fontSize: { xs: '1.25rem', sm: '1.5rem' },
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            15
                                        </Typography>
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                {/* Interest Breakdown Section */}
                {!loading && interestStats && (
                    <Box sx={{ mt: { xs: 3, sm: 4 } }}>
                        <Typography 
                            variant="h6" 
                            sx={{ 
                                mb: { xs: 1.5, sm: 2 },
                                fontWeight: 600,
                            }}
                        >
                            Interest Income Breakdown
                        </Typography>
                        <Grid container spacing={{ xs: 1.5, sm: 2 }}>
                            {/* Daywise Loans */}
                            <Grid item xs={12} sm={4}>
                                <Card 
                                    variant="outlined"
                                    sx={{ 
                                        height: '100%',
                                        borderColor: 'primary.lighter',
                                        bgcolor: 'primary.lighter',
                                        borderWidth: 1.5,
                                    }}
                                >
                                    <CardContent>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary" 
                                            gutterBottom
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                fontWeight: 500,
                                            }}
                                        >
                                            Daywise Loans
                                        </Typography>
                                        <Typography 
                                            variant="h6" 
                                            fontWeight="bold"
                                            sx={{ 
                                                fontSize: { xs: '1.125rem', sm: '1.25rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            {interestStats.breakdown.daywise.count} loans
                                        </Typography>
                                        <Typography 
                                            variant="body2" 
                                            color="primary.dark"
                                            sx={{ 
                                                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                                                fontWeight: 600,
                                            }}
                                        >
                                            {formatCurrency(interestStats.breakdown.daywise.totalDailyInterest)}/day
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>

                            {/* 15-Day Wise Loans */}
                            <Grid item xs={12} sm={4}>
                                <Card 
                                    variant="outlined"
                                    sx={{ 
                                        height: '100%',
                                        borderColor: 'success.lighter',
                                        bgcolor: 'success.lighter',
                                        borderWidth: 1.5,
                                    }}
                                >
                                    <CardContent>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary" 
                                            gutterBottom
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                fontWeight: 500,
                                            }}
                                        >
                                            15-Day Wise Loans
                                        </Typography>
                                        <Typography 
                                            variant="h6" 
                                            fontWeight="bold"
                                            sx={{ 
                                                fontSize: { xs: '1.125rem', sm: '1.25rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            {interestStats.breakdown.fifteenDayWise.count} loans
                                        </Typography>
                                        <Typography 
                                            variant="body2" 
                                            color="success.dark"
                                            sx={{ 
                                                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                                                fontWeight: 600,
                                            }}
                                        >
                                            {formatCurrency(interestStats.breakdown.fifteenDayWise.totalDailyInterest)}/day
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>

                            {/* Monthly Loans */}
                            <Grid item xs={12} sm={4}>
                                <Card 
                                    variant="outlined"
                                    sx={{ 
                                        height: '100%',
                                        borderColor: 'warning.lighter',
                                        bgcolor: 'warning.lighter',
                                        borderWidth: 1.5,
                                    }}
                                >
                                    <CardContent>
                                        <Typography 
                                            variant="body2" 
                                            color="text.secondary" 
                                            gutterBottom
                                            sx={{ 
                                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                                fontWeight: 500,
                                            }}
                                        >
                                            Monthly Loans
                                        </Typography>
                                        <Typography 
                                            variant="h6" 
                                            fontWeight="bold"
                                            sx={{ 
                                                fontSize: { xs: '1.125rem', sm: '1.25rem' },
                                                mb: 0.5,
                                            }}
                                        >
                                            {interestStats.breakdown.monthly.count} loans
                                        </Typography>
                                        <Typography 
                                            variant="body2" 
                                            color="warning.dark"
                                            sx={{ 
                                                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                                                fontWeight: 600,
                                            }}
                                        >
                                            {formatCurrency(interestStats.breakdown.monthly.totalDailyInterest)}/day
                                        </Typography>
                                    </CardContent>
                                </Card>
                            </Grid>
                        </Grid>
                    </Box>
                )}
            </Box>

            {/* Recent Activity Section */}
            {/* <Box>
                <Typography variant="h4" sx={{ mb: 3 }}>
                    Recent Activity
                </Typography>

                <Stack spacing={2}>
                    <Card>
                        <CardContent>
                            <Stack direction="row" spacing={2} alignItems="center">
                                <Avatar sx={{ bgcolor: 'warning.light', width: 48, height: 48 }}>
                                    <PersonIcon />
                                </Avatar>
                                <Box sx={{ flexGrow: 1 }}>
                                    <Typography variant="body1" fontWeight="medium">
                                        Sarah Johnson
                                    </Typography>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <CalendarTodayIcon fontSize="small" color="action" />
                                        <Typography variant="body2" color="text.secondary">
                                            Due: 07/15/2024
                                        </Typography>
                                    </Stack>
                                </Box>
                            </Stack>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent>
                            <Stack direction="row" spacing={2} alignItems="center">
                                <Avatar sx={{ bgcolor: 'info.light', width: 48, height: 48 }}>
                                    <PersonIcon />
                                </Avatar>
                                <Box sx={{ flexGrow: 1 }}>
                                    <Typography variant="body1" fontWeight="medium">
                                        Michael Chen
                                    </Typography>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <CalendarTodayIcon fontSize="small" color="action" />
                                        <Typography variant="body2" color="text.secondary">
                                            Due: 07/20/2024
                                        </Typography>
                                    </Stack>
                                </Box>
                            </Stack>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent>
                            <Stack direction="row" spacing={2} alignItems="center">
                                <Avatar sx={{ bgcolor: 'secondary.light', width: 48, height: 48 }}>
                                    <PersonIcon />
                                </Avatar>
                                <Box sx={{ flexGrow: 1 }}>
                                    <Typography variant="body1" fontWeight="medium">
                                        Emily Rodriguez
                                    </Typography>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <CalendarTodayIcon fontSize="small" color="action" />
                                        <Typography variant="body2" color="text.secondary">
                                            Due: 07/25/2024
                                        </Typography>
                                    </Stack>
                                </Box>
                            </Stack>
                        </CardContent>
                    </Card>
                </Stack>
            </Box> */}
        </Box>
    )
}