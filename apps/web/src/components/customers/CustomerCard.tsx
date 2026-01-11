import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Stack from '@mui/material/Stack'
import Box from '@mui/material/Box'
import Avatar from '@mui/material/Avatar'
import Typography from '@mui/material/Typography'
import PersonIcon from '@mui/icons-material/Person'
import PhoneIcon from '@mui/icons-material/Phone'
import { Customer } from '../../types'

interface CustomerCardProps {
  customer: Customer
  onClick?: (customer: Customer) => void
}

/**
 * CustomerCard component displays essential customer information in a card format
 * Shows customer name and mobile number with click interaction support
 */
export default function CustomerCard({ customer, onClick }: CustomerCardProps) {
  const formatName = (customer: Customer) => {
    const parts = [customer.firstName, customer.middleName, customer.lastName].filter(Boolean)
    return parts.join(' ')
  }

  const handleClick = () => {
    debugger
    if (onClick) {
      onClick(customer)
    }
  }

  return (
    <Card
      sx={{
        cursor: 'pointer',
        height: '100%',
        transition: 'all 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 16px rgba(0, 0, 0, 0.1)',
        },
        '&:active': {
          transform: 'translateY(0)',
        },
      }}
      onClick={handleClick}
    >
      <CardActionArea
        aria-label={`Customer card for ${formatName(customer)}`}
        sx={{ height: '100%' }}
      >
        <CardContent>
          <Stack 
            direction="row" 
            spacing={{ xs: 1.5, sm: 2 }} 
            alignItems="center"
          >
            <Avatar 
              sx={{ 
                bgcolor: 'primary.lighter',
                color: 'primary.dark',
                width: { xs: 44, sm: 48 },
                height: { xs: 44, sm: 48 },
                fontWeight: 600,
              }}
            >
              <PersonIcon fontSize="medium" />
            </Avatar>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography 
                variant="h6" 
                noWrap
                sx={{ 
                  fontSize: { xs: '1rem', sm: '1.125rem' },
                  fontWeight: 600,
                  mb: 0.5,
                }}
              >
                {formatName(customer)}
              </Typography>
              <Stack 
                direction="row" 
                spacing={0.75} 
                alignItems="center"
              >
                <PhoneIcon 
                  fontSize="small" 
                  sx={{ 
                    color: 'text.secondary',
                    fontSize: { xs: '1rem', sm: '1.125rem' },
                  }} 
                />
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  noWrap
                  sx={{ 
                    fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                  }}
                >
                  {customer.mobile}
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}