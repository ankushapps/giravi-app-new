import { useState } from 'react'
import {
    Card,
    CardContent,
    Box,
    Typography,
    Stack,
    Chip,
    IconButton,
    Collapse,
    Divider
} from '@mui/material'
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material'
import { Loan } from '../../types'

interface CustomerLoanCardProps {
    loan: Loan
    loanNumber: number
    onClick?: (loan: Loan) => void
}

export default function CustomerLoanCard({ loan, loanNumber, onClick }: CustomerLoanCardProps) {
    const [expanded, setExpanded] = useState(false)

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 2
        }).format(amount)
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    const getInterestPeriodText = () => {
        switch (loan.interestCalculationType) {
            case 'daywise':
                return 'per day'
            case '15-day wise':
                return 'per 15 days'
            case 'monthly':
                return 'per month'
            default:
                return ''
        }
    }

    const principalPaid = loan.principalPaid || 0
    const interestPaid = loan.interestPaid || 0
    const principalPending = loan.loanAmount - principalPaid
    const interestPending = (loan.outstandingInterest || 0) - interestPaid

    return (
        <Card
            sx={{
                borderRadius: 2,
                boxShadow: 1,
                cursor: onClick ? 'pointer' : 'default',
                '&:hover': onClick ? { boxShadow: 3 } : {}
            }}
            onClick={() => onClick?.(loan)}
        >
            <CardContent sx={{ p: 2 }}>
                {/* Header Row */}
                <Stack direction="row" spacing={2} alignItems="center" mb={2}>
                    <Chip
                        label={`#${loanNumber}`}
                        sx={{
                            bgcolor: 'success.main',
                            color: 'white',
                            fontWeight: 'bold',
                            fontSize: '1rem',
                            minWidth: 60
                        }}
                    />
                    <Typography variant="body1" fontWeight="medium">
                        {formatDate(loan.loanDate)}
                    </Typography>
                    <Typography variant="body1" fontWeight="bold">
                        {formatCurrency(loan.loanAmount)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {loan.interestRate}% (S.I.)
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {loan.tenure} {loan.tenureType === 'days' ? 'Days' : 'Months'}
                    </Typography>
                </Stack>

                {/* Summary Row */}
                <Box sx={{ bgcolor: 'grey.50', p: 1.5, borderRadius: 1, mb: 1 }}>
                    <Stack direction="row" spacing={3}>
                        <Box flex={1}>
                            <Typography variant="caption" color="text.secondary" fontWeight="bold">
                                #
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="text.secondary">
                                Paid
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="warning.main">
                                Pending
                            </Typography>
                        </Box>

                        <Box flex={1} textAlign="right">
                            <Typography variant="caption" color="text.secondary" fontWeight="bold">
                                Principal
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="success.main">
                                {formatCurrency(principalPaid)}
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="error.main">
                                {formatCurrency(principalPending)}
                            </Typography>
                        </Box>

                        <Box flex={1} textAlign="right">
                            <Typography variant="caption" color="text.secondary" fontWeight="bold">
                                Interest
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="success.main">
                                {formatCurrency(interestPaid)}
                            </Typography>
                            <Typography variant="body2" fontWeight="bold" color="error.main">
                                {formatCurrency(interestPending)}
                            </Typography>
                        </Box>
                    </Stack>
                </Box>

                {/* Interest Info Row */}
                <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ py: 1 }}
                >
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" color="primary.main" fontWeight="bold">
                            Interest: {formatCurrency(loan.outstandingInterest || 0)}*
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            ({getInterestPeriodText()})
                        </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                        <Typography
                            variant="body2"
                            color="primary.main"
                            sx={{ cursor: 'pointer' }}
                            onClick={(e) => {
                                e.stopPropagation()
                                setExpanded(!expanded)
                            }}
                        >
                            View items
                        </Typography>
                        <IconButton
                            size="small"
                            onClick={(e) => {
                                e.stopPropagation()
                                setExpanded(!expanded)
                            }}
                            sx={{
                                transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.3s'
                            }}
                        >
                            <ExpandMoreIcon />
                        </IconButton>
                    </Stack>
                </Stack>

                {/* Expandable Items Section */}
                <Collapse in={expanded}>
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ pt: 1 }}>
                        <Typography variant="subtitle2" fontWeight="bold" mb={1}>
                            Loan Items
                        </Typography>
                        <Stack spacing={1}>
                            {loan.items.map((item, index) => (
                                <Box
                                    key={index}
                                    sx={{
                                        p: 1.5,
                                        bgcolor: 'grey.50',
                                        borderRadius: 1
                                    }}
                                >
                                    <Stack direction="row" justifyContent="space-between">
                                        <Box>
                                            <Typography variant="body2" fontWeight="medium">
                                                {item.itemName}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {item.itemType}
                                            </Typography>
                                        </Box>
                                        <Box textAlign="right">
                                            <Typography variant="body2" fontWeight="medium">
                                                {formatCurrency(item.itemWorth)}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Net: {item.netWeight}g | Gross: {item.grossWeight}g
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Box>
                            ))}
                        </Stack>
                    </Box>
                </Collapse>
            </CardContent>
        </Card>
    )
}
