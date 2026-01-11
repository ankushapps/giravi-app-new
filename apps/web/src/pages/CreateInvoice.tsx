import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  IconButton,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Divider,
} from '@mui/material';
import { ArrowBack, Add as AddIcon } from '@mui/icons-material';
import { InvoiceInput, InvoiceItemInput } from '../types';
import { invoiceService } from '../services/invoiceService';
import InvoiceItemRow, { InvoiceItemRowData } from '../components/invoice/InvoiceItemRow';
import Breadcrumb from '../components/ui/Breadcrumb';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useNotificationContext } from '../components/common/NotificationProvider';

interface FormErrors {
  [key: string]: string;
}

export default function CreateInvoice() {
  const navigate = useNavigate();
  const { showNotification } = useNotificationContext();

  // Form state
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [mobile, setMobile] = useState('');
  const [items, setItems] = useState<InvoiceItemRowData[]>([]);

  // UI state
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [loadingInvoiceNumber, setLoadingInvoiceNumber] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Calculate total amount
  const totalAmount = items.reduce((sum, item) => sum + item.total, 0);

  // Fetch next invoice number on component mount
  useEffect(() => {
    const fetchNextInvoiceNumber = async () => {
      try {
        setLoadingInvoiceNumber(true);
        const response = await invoiceService.getNextInvoiceNumber();
        if (response.success && response.data) {
          setInvoiceNumber(response.data.nextInvoiceNumber);
        }
      } catch (error) {
        console.error('Error fetching next invoice number:', error);
        showNotification('Failed to fetch invoice number. Please refresh the page.', 'error');
      } finally {
        setLoadingInvoiceNumber(false);
      }
    };

    fetchNextInvoiceNumber();
  }, [showNotification]);

  // Generate unique ID for new items
  const generateItemId = () => `item-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;

  // Add new item
  const handleAddItem = () => {
    const newItem: InvoiceItemRowData = {
      id: generateItemId(),
      description: '',
      weight: 0,
      rate: 0,
      total: 0,
    };
    setItems([...items, newItem]);
  };

  // Update item
  const handleUpdateItem = (id: string, field: keyof InvoiceItemRowData, value: any) => {
    setItems(prevItems =>
      prevItems.map(item => (item.id === id ? { ...item, [field]: value } : item))
    );

    // Clear item-specific errors when data changes
    if (submitAttempted) {
      const itemIndex = items.findIndex(item => item.id === id);
      if (itemIndex !== -1) {
        const errorKey = `items.${itemIndex}.${field}`;
        if (errors[errorKey]) {
          setErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[errorKey];
            return newErrors;
          });
        }
      }
    }
  };

  // Remove item
  const handleRemoveItem = (id: string) => {
    setItems(prevItems => prevItems.filter(item => item.id !== id));

    // Clear errors for removed item
    if (submitAttempted) {
      const itemIndex = items.findIndex(item => item.id === id);
      if (itemIndex !== -1) {
        setErrors(prev => {
          const newErrors = { ...prev };
          Object.keys(newErrors).forEach(key => {
            if (key.startsWith(`items.${itemIndex}`)) {
              delete newErrors[key];
            }
          });
          return newErrors;
        });
      }
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Validate invoice number (auto-generated, should always be present)
    if (!invoiceNumber.trim()) {
      newErrors.invoiceNumber = 'Invoice number is missing. Please refresh the page.';
    }

    // Validate date
    if (!date) {
      newErrors.date = 'Invoice date is required';
    }

    // Validate customer name
    if (!customerName.trim()) {
      newErrors.customerName = 'Customer name is required';
    }

    // Validate address
    if (!address.trim()) {
      newErrors.address = 'Address is required';
    }

    // Validate mobile
    if (!mobile.trim()) {
      newErrors.mobile = 'Mobile number is required';
    } else if (!/^\d{10}$/.test(mobile.trim())) {
      newErrors.mobile = 'Mobile number must be 10 digits';
    }

    // Validate items
    if (items.length === 0) {
      newErrors.items = 'At least one item is required';
    } else {
      items.forEach((item, index) => {
        if (!item.description.trim()) {
          newErrors[`items.${index}.description`] = 'Description is required';
        }
        if (item.weight <= 0) {
          newErrors[`items.${index}.weight`] = 'Weight must be greater than 0';
        }
        if (item.rate <= 0) {
          newErrors[`items.${index}.rate`] = 'Rate must be greater than 0';
        }
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);

    if (!validateForm()) {
      showNotification('Please fix the errors in the form before submitting', 'error');
      // Scroll to first error
      const firstErrorElement = document.querySelector('.Mui-error');
      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Show confirmation dialog
    setShowConfirmDialog(true);
  };

  // Handle confirmed submission
  const handleConfirmSubmit = async () => {
    try {
      setLoading(true);
      setShowConfirmDialog(false);

      // Prepare invoice data
      const invoiceItems: InvoiceItemInput[] = items.map(item => ({
        description: item.description,
        weight: item.weight,
        rate: item.rate,
      }));

      const invoiceInput: InvoiceInput = {
        invoiceNumber: invoiceNumber.trim(),
        date,
        customerName: customerName.trim(),
        address: address.trim(),
        mobile: mobile.trim(),
        items: invoiceItems,
      };

      // Create invoice
      const response = await invoiceService.createInvoice(invoiceInput);

      if (response.success && response.data) {
        showNotification('Invoice created successfully!', 'success');

        // Navigate to the created invoice
        navigate(`/invoices/${response.data.id}`);
      } else {
        throw new Error('Failed to create invoice - invalid response');
      }
    } catch (error) {
      console.error('Error creating invoice:', error);

      let errorMessage = 'Failed to create invoice';
      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else if (error.message.includes('validation')) {
          errorMessage = 'Validation error. Please check your input and try again.';
        } else {
          errorMessage = error.message;
        }
      }

      showNotification(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Clear field error on change
  const clearFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      {/* Header */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          borderBottom: 1,
          borderColor: 'divider',
          mb: { xs: 2, sm: 3 },
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              py: { xs: 1.5, sm: 2 },
              display: 'flex',
              flexDirection: 'column',
              gap: { xs: 1.5, sm: 2 },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
              <IconButton
                onClick={() => navigate('/invoices')}
                aria-label="Go back to invoices"
                size="small"
              >
                <ArrowBack />
              </IconButton>
              <Typography
                variant="h5"
                fontWeight="bold"
                sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}
              >
                Create Invoice
              </Typography>
            </Box>
            <Breadcrumb
              items={[
                { label: 'Invoices', path: '/invoices' },
                { label: 'Create Invoice', current: true },
              ]}
            />
          </Box>
        </Container>
      </Box>

      {/* Form */}
      <Container maxWidth="md" sx={{ pb: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 3 } }}
        >
          {/* Basic Information */}
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Typography variant="h6" sx={{ mb: 3, fontSize: { xs: '1.125rem', sm: '1.25rem' } }}>
              Invoice Details
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Invoice Number and Date */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 2,
                }}
              >
                <TextField
                  label="Invoice Number"
                  value={invoiceNumber}
                  error={!!errors.invoiceNumber}
                  helperText={errors.invoiceNumber || 'Auto-generated'}
                  placeholder="Loading..."
                  disabled={true}
                  required
                  fullWidth
                  autoComplete="off"
                  InputProps={{
                    readOnly: true,
                  }}
                />

                <TextField
                  label="Invoice Date"
                  type="date"
                  value={date}
                  onChange={e => {
                    setDate(e.target.value);
                    clearFieldError('date');
                  }}
                  error={!!errors.date}
                  helperText={errors.date}
                  disabled={loading}
                  required
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Box>

              {/* Customer Name */}
              <TextField
                label="Customer Name"
                value={customerName}
                onChange={e => {
                  setCustomerName(e.target.value);
                  clearFieldError('customerName');
                }}
                error={!!errors.customerName}
                helperText={errors.customerName}
                placeholder="Enter full name"
                disabled={loading}
                required
                fullWidth
                autoComplete="name"
              />

              {/* Address */}
              <TextField
                label="Address"
                value={address}
                onChange={e => {
                  setAddress(e.target.value);
                  clearFieldError('address');
                }}
                error={!!errors.address}
                helperText={errors.address}
                placeholder="Enter complete address"
                disabled={loading}
                required
                fullWidth
                multiline
                rows={3}
                autoComplete="street-address"
              />

              {/* Mobile */}
              <TextField
                label="Mobile Number"
                type="tel"
                value={mobile}
                onChange={e => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setMobile(value);
                  clearFieldError('mobile');
                }}
                error={!!errors.mobile}
                helperText={errors.mobile || 'Enter 10-digit mobile number'}
                placeholder="9876543210"
                disabled={loading}
                required
                fullWidth
                inputProps={{
                  maxLength: 10,
                  pattern: '[0-9]*',
                  inputMode: 'numeric',
                }}
                autoComplete="tel"
              />
            </Box>
          </Paper>

          {/* Items Section */}
          <Paper sx={{ p: { xs: 2, sm: 3 } }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 3,
                flexWrap: 'wrap',
                gap: 2,
              }}
            >
              <Typography variant="h6">Items</Typography>
            </Box>

            {items.length === 0 ? (
              <Box
                sx={{
                  py: 4,
                  textAlign: 'center',
                  bgcolor: 'grey.50',
                  borderRadius: 1,
                  border: errors.items ? '1px solid' : 'none',
                  borderColor: 'error.main',
                }}
              >
                <Typography color="text.secondary">
                  No items added yet. Click "Add Item" to get started.
                </Typography>
                {errors.items && (
                  <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                    {errors.items}
                  </Typography>
                )}
              </Box>
            ) : (
              <Box
                sx={{
                  overflowX: { xs: 'auto', md: 'visible' },
                  mx: { xs: -2, sm: -3 },
                  px: { xs: 2, sm: 3 },
                }}
              >
                {items.map((item, index) => (
                  <InvoiceItemRow
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdateItem}
                    onRemove={handleRemoveItem}
                    readOnly={loading}
                    errors={{
                      description: errors[`items.${index}.description`],
                      weight: errors[`items.${index}.weight`],
                      rate: errors[`items.${index}.rate`],
                    }}
                  />
                ))}
              </Box>
            )}

            {/* Total Display */}
            {items.length > 0 && (
              <>
                <Divider sx={{ my: 3 }} />
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 2,
                    flexWrap: 'wrap',
                    bgcolor: 'primary.50',
                    p: 2,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'primary.200',
                  }}
                >
                  <Typography variant="h6" fontWeight="bold" sx={{ color: 'text.primary' }}>
                    Total Amount:
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    sx={{
                      color: 'primary.main',
                      fontSize: { xs: '1.5rem', sm: '2rem' },
                    }}
                  >
                    {formatCurrency(totalAmount)}
                  </Typography>
                </Box>
              </>
            )}
            <Box sx={{ mt: 1, display: 'flex', flexDirection: 'row-reverse' }}>
              {' '}
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddItem}
                disabled={loading}
                size="small"
              >
                Add Item
              </Button>
            </Box>
          </Paper>

          {/* Submit Button */}
          <Box sx={{ pt: 2, pb: { xs: 2, sm: 0 } }}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              sx={{
                py: { xs: 1.5, sm: 2 },
                fontSize: { xs: '1rem', sm: '1.125rem' },
                fontWeight: 600,
              }}
            >
              {loading ? (
                <>
                  <CircularProgress size={20} sx={{ mr: 1 }} color="inherit" />
                  Creating Invoice...
                </>
              ) : (
                'Create Invoice'
              )}
            </Button>
          </Box>
        </Box>
      </Container>

      {/* Loading Overlay */}
      {loading && (
        <Box
          sx={{
            position: 'fixed',
            inset: 0,
            bgcolor: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1300,
          }}
        >
          <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
            <CircularProgress size={24} />
            <Typography>Creating invoice...</Typography>
          </Paper>
        </Box>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmSubmit}
        title="Create Invoice"
        message={`Are you sure you want to create invoice ${invoiceNumber} for ${customerName} with a total amount of ${formatCurrency(totalAmount)}?`}
        confirmText="Create Invoice"
        cancelText="Review Again"
        type="info"
        loading={loading}
      />
    </Box>
  );
}
