import React, { useState, useEffect, useRef } from 'react'
import {
  Box,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Typography,
  CircularProgress,
  Paper,
  Popper,
  Button
} from '@mui/material'
import {
  ExpandMore as ExpandMoreIcon,
  Search as SearchIcon,
  Person as PersonIcon
} from '@mui/icons-material'
import { customerService } from '../../services/customerService'
import { Customer } from '../../types'

interface CustomerSelectorProps {
  selectedCustomer?: Customer
  onCustomerSelect: (customer: Customer) => void
  error?: string
  disabled?: boolean
  className?: string
}

/**
 * CustomerSelector component provides a searchable dropdown for customer selection
 * Integrates with customer service to load and search customers
 */
export default function CustomerSelector({
  selectedCustomer,
  onCustomerSelect,
  error,
  disabled = false,
  className = ''
}: CustomerSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLButtonElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Debug: Log selected customer changes
  useEffect(() => {
    console.log('CustomerSelector - selectedCustomer prop changed:', selectedCustomer)
  }, [selectedCustomer])

  // Load customers when component mounts or search term changes
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        setLoading(true)
        setLoadError(null)

        console.log('Loading customers with search term:', searchTerm)

        // Load customers with search term
        const response = await customerService.getCustomers(1, 50, searchTerm)

        console.log('Customer API response:', response)

        if (response.data && response.data.customers) {
          console.log('Loaded customers:', response.data.customers.length)
          setCustomers(response.data.customers)
        } else {
          console.warn('No customers in response')
          setCustomers([])
        }
      } catch (err) {
        console.error('Failed to load customers:', err)
        let errorMessage = 'Failed to load customers'
        if (err instanceof Error) {
          if (err.message.includes('network') || err.message.includes('fetch')) {
            errorMessage = 'Network error. Please check your connection.'
          } else {
            errorMessage = err.message
          }
        }
        setLoadError(errorMessage)
        setCustomers([])
      } finally {
        setLoading(false)
      }
    }

    loadCustomers()
  }, [searchTerm])

  // Close dropdown when clicking outside
  // useEffect(() => {
  //   const handleClickOutside = (event: MouseEvent) => {
  //     if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
  //       setIsOpen(false)
  //     }
  //   }

  //   document.addEventListener('mousedown', handleClickOutside)
  //   return () => document.removeEventListener('mousedown', handleClickOutside)
  // }, [])

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isOpen])

  const formatCustomerName = (customer: Customer) => {
    const parts = [customer.firstName, customer.middleName, customer.lastName].filter(Boolean)
    return parts.join(' ')
  }

  const handleToggleDropdown = () => {
    if (!disabled) {
      setIsOpen(!isOpen)
      if (!isOpen) {
        setSearchTerm('')
      }
    }
  }

  const handleCustomerSelect = (customer: Customer) => {
    console.log('Customer selected:', customer)
    onCustomerSelect(customer)
    setIsOpen(false)
    setSearchTerm('')
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value)
  }

  // Filter customers based on search term (client-side filtering for better UX)
  const filteredCustomers = searchTerm.trim()
    ? customers.filter(customer => {
      const name = formatCustomerName(customer).toLowerCase()
      const mobile = customer.mobile?.toLowerCase() || ''
      const search = searchTerm.toLowerCase()
      return name.includes(search) || mobile.includes(search)
    })
    : customers

  return (
    <Box sx={{ position: 'relative', width: '100%' }} className={className}>
      {/* Dropdown trigger */}
      <Button
        ref={dropdownRef}
        fullWidth
        onClick={handleToggleDropdown}
        disabled={disabled}
        variant="outlined"
        sx={{
          justifyContent: 'space-between',
          textTransform: 'none',
          py: 1.5,
          px: 2,
          borderRadius: 3,
          borderColor: error ? 'error.main' : 'grey.300',
          '&:hover': {
            borderColor: error ? 'error.main' : 'grey.400',
          },
          bgcolor: disabled ? 'grey.50' : 'white',
        }}
        endIcon={
          <ExpandMoreIcon
            sx={{
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s',
            }}
          />
        }
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flex: 1 }}>
          <PersonIcon sx={{ fontSize: 20, color: 'text.secondary', flexShrink: 0 }} />
          <Box
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              textAlign: 'left',
              flex: 1,
            }}
          >
            {selectedCustomer ? (
              <Typography variant="body2" component="span">
                {formatCustomerName(selectedCustomer)}
                <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                  ({selectedCustomer.mobile})
                </Typography>
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Select Customer
              </Typography>
            )}
          </Box>
        </Box>
      </Button>

      {/* Error message */}
      {error && (
        <Typography variant="caption" color="error" className='custom-error' sx={{ mt: 0.5, display: 'block' }}>
          {error}
        </Typography>
      )}

      {/* Dropdown menu */}
      {isOpen && (
        <Popper
          open={isOpen}
          anchorEl={dropdownRef.current}
          placement="bottom-start"
          sx={{ zIndex: 1300, width: dropdownRef.current?.offsetWidth }}
        >
          <Paper
            elevation={8}
            sx={{
              mt: 0.5,
              maxHeight: 400,
              overflow: 'hidden',
              borderRadius: 3,
            }}
          >
            {/* Search input */}
            {/* <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
              <TextField
                inputRef={searchInputRef}
                fullWidth
                size="small"
                placeholder="Search customers by name or mobile..."
                value={searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Box> */}

            {/* Customer list */}
            <Box sx={{ maxHeight: 300, overflowY: 'auto' }}>
              {loading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4 }}>
                  <CircularProgress size={24} />
                  <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                    Loading customers...
                  </Typography>
                </Box>
              ) : loadError ? (
                <Box sx={{ px: 2, py: 3, textAlign: 'center' }}>
                  <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                    {loadError}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => {
                      setLoadError(null)
                      setSearchTerm('')
                    }}
                  >
                    Try again
                  </Button>
                </Box>
              ) : filteredCustomers.length === 0 ? (
                <Box sx={{ px: 2, py: 3, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    {searchTerm ? 'No customers found matching your search.' : 'No customers available.'}
                  </Typography>
                </Box>
              ) : (
                <List role="listbox" sx={{ py: 0 }}>
                  {filteredCustomers.map((customer) => (
                    <ListItem key={customer.id} disablePadding>
                      <ListItemButton
                        onClick={() => handleCustomerSelect(customer)}
                        selected={selectedCustomer?.id === customer.id}
                        role="option"
                        aria-selected={selectedCustomer?.id === customer.id}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: 'primary.light', width: 32, height: 32 }}>
                            <PersonIcon sx={{ fontSize: 18 }} />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={formatCustomerName(customer)}
                          secondary={`${customer.mobile} • ${customer.address}`}
                          primaryTypographyProps={{
                            variant: 'body2',
                            fontWeight: 500,
                            noWrap: true,
                          }}
                          secondaryTypographyProps={{
                            variant: 'caption',
                            noWrap: true,
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>
        </Popper>
      )}
    </Box>
  )
}