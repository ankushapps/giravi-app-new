import {
    Card,
    CardContent,
    Typography,
    Box,
    Stack,
    Divider,
    IconButton,
    Collapse
} from '@mui/material'
import {
    ExpandMore as ExpandMoreIcon,
    Info as InfoIcon
} from '@mui/icons-material'
import { useState } from 'react'
import { Loan } from '../../types/index'
import { BalanceCalculation, calculateBalances } from '@/utils/interestCalculationUtil'
import formatFirebaseTimestamp from '@/utils/dateUtil'
import { getTenuretypeForUI } from '@/utils'

interface LoanInterestDetailCardProps {
    loan: Loan
    installmentNumber?: number
    balances: BalanceCalculation,
    onCardClick?: () => void
}

export default function LoanInterestDetailCard({
    loan,
    installmentNumber,
    balances,
    onCardClick
}: LoanInterestDetailCardProps) {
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

    return (
        <Card
            onClick={onCardClick}
            sx={{
                borderRadius: 2,
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                overflow: 'visible'
            }}
        >
            <CardContent sx={{ p: 2 }}>
                {/* Header */}
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, display: 'flex', justifyContent: 'space-between' }}>
                    <Box
                        sx={{
                            bgcolor: 'success.main',
                            color: 'white',
                            borderRadius: 2,
                            px: 1,
                            py: 1,
                            minWidth: 60,
                            textAlign: 'center'
                        }}
                    >
                        <Typography variant="h6" fontWeight="bold">
                            #{installmentNumber || '1'}
                        </Typography>
                    </Box>
                    <Box>
                        <Typography variant="body2" color="text.secondary">
                            Loan Date
                        </Typography>
                        <Typography variant="body1" fontWeight="medium">
                            {formatFirebaseTimestamp(loan.loanDate)}
                        </Typography>
                    </Box>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center" sx={{ flex: 1, fontSize: '12px', justifyContent: 'space-between' }}>
                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Amount
                            </Typography>
                            <Typography variant="h6" fontWeight="bold" color="primary.main">
                                {formatCurrency(loan.loanAmount)}
                            </Typography>
                        </Box>
                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Interest
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                                {loan.interestRate}% ({loan.interestType === 'simple' ? 'S.I' : 'C.I'})
                            </Typography>
                        </Box>
                        <Box>
                            <Typography variant="body2" color="text.secondary">
                                Tenure
                            </Typography>
                            <Typography variant="body1" fontWeight="medium">
                                {loan.tenure} {loan.tenureType === 'days' ? 'Days' : 'Months'}
                            </Typography>
                        </Box>
                    </Stack>
                </Stack>

                <Divider sx={{ my: 2 }} />

                {/* Balance Grid */}
                <Box sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                        <Box sx={{ width: 40 }}>
                            <Typography variant="body2" fontWeight="bold" color="text.secondary">
                                #
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="body2" fontWeight="bold" color="text.secondary">
                                Principal
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="body2" fontWeight="bold" color="text.secondary">
                                Interest
                            </Typography>
                        </Box>
                    </Stack>

                    {/* Paid Row */}
                    <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                        <Box sx={{ width: 40 }}>
                            <Typography variant="body1" fontWeight="medium" color="success.main">
                                Paid
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="h6" fontWeight="bold" color="success.main">
                                {formatCurrency(balances.principalPaid)}
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="h6" fontWeight="bold" color="success.main">
                                {formatCurrency(balances.interestPaid)}
                            </Typography>
                        </Box>
                    </Stack>

                    {/* Pending Row */}
                    <Stack direction="row" spacing={2}>
                        <Box sx={{ width: 40 }}>
                            <Typography variant="body1" fontWeight="medium" color="error.main">
                                Pending
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="h6" fontWeight="bold" color="error.main">
                                {formatCurrency(balances.principalPending)}
                            </Typography>
                        </Box>
                        <Box sx={{ flex: 1, textAlign: 'right' }}>
                            <Typography variant="h6" fontWeight="bold" color="error.main">
                                {formatCurrency(balances.interestPending)}
                            </Typography>
                        </Box>
                    </Stack>
                </Box>

                <Divider sx={{ my: 1 }} />

                {/* Interest Per Day */}
                <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{
                        bgcolor: 'success.lighter',
                        borderRadius: 2,
                        p: 1
                    }}
                >
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body1" color="primary.dark">
                            Interest:
                        </Typography>
                        <Typography variant="h6" color="success.main">
                            {formatCurrency(balances.perDayInterest)}*
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {`(/${getTenuretypeForUI(loan.tenureType)})`}
                        </Typography>
                        {/* <IconButton size="small" sx={{ ml: 0.5 }}>
                            <InfoIcon fontSize="small" color="action" />
                        </IconButton> */}
                    </Stack>

                    <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                        onClick={() => setExpanded(!expanded)}
                        sx={{ cursor: 'pointer' }}
                    >
                        {/* <Typography variant="body1" fontWeight="small" color="primary.main">
                            View items
                        </Typography> */}
                        <IconButton
                            size="small"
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
                    <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                            Loan Items ({loan.items.length})
                        </Typography>
                        <Stack spacing={1.5} sx={{ mt: 1 }}>
                            {loan.items.map((item, index) => (
                                <Box
                                    key={index}
                                    sx={{
                                        p: 1.5,
                                        bgcolor: 'white',
                                        borderRadius: 1,
                                        border: '1px solid',
                                        borderColor: 'divider'
                                    }}
                                >
                                    <Stack direction="column" spacing={1} alignItems="center">
                                        {item.imageUrl && (
                                            <Box
                                                component="img"
                                                src={item.imageUrl}
                                                alt={item.itemName}
                                                sx={{
                                                    width: 50,
                                                    height: 50,
                                                    borderRadius: 1,
                                                    objectFit: 'cover'
                                                }}
                                            />
                                        )}
                                        <Box sx={{ flex: 1, display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                            <Typography variant="body2" fontWeight="medium">
                                                {item.itemName}
                                            </Typography>
                                            <Typography variant="body2" fontWeight="bold">
                                                {formatCurrency(item.itemWorth)}
                                            </Typography>
                                        </Box>
                                        <Box sx={{ flex: 1, display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                            <Typography variant="caption" color="text.secondary">
                                                {item.itemType} • Net: {item.netWeight}g • Gross: {item.grossWeight}g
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
