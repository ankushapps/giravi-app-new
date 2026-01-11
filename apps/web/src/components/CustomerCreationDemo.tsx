import React, { useState } from 'react'
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Alert,
  Box,
  Stack
} from '@mui/material'
import { useCustomerCreation } from '../hooks'
import { CustomerInput } from '../types'

export const CustomerCreationDemo: React.FC = () => {
    const { createCustomerWithFiles, creating, error, customer, reset } = useCustomerCreation()

    const [formData, setFormData] = useState<CustomerInput>({
        firstName: '',
        lastName: '',
        address: '',
        mobile: '',
        email: ''
    })

    const [files, setFiles] = useState<{
        aadharCard?: File
        panCard?: File
    }>({})

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'aadharCard' | 'panCard') => {
        const file = e.target.files?.[0]
        if (file) {
            setFiles(prev => ({ ...prev, [type]: file }))
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const result = await createCustomerWithFiles(formData, files)

        if (result) {
            console.log('Customer created successfully:', result)
            // Reset form or redirect
            setFormData({
                firstName: '',
                lastName: '',
                address: '',
                mobile: '',
                email: ''
            })
            setFiles({})
        }
    }

    const handleReset = () => {
        reset()
        setFormData({
            firstName: '',
            lastName: '',
            address: '',
            mobile: '',
            email: ''
        })
        setFiles({})
    }

    return (
        <Container maxWidth="md" sx={{ py: 4 }}>
            <Paper elevation={2} sx={{ p: 4, borderRadius: 2 }}>
                <Typography variant="h4" fontWeight="bold" gutterBottom>
                    Create Customer (New Workflow)
                </Typography>

                <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
                    <Stack spacing={3}>
                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    required
                                    label="First Name"
                                    name="firstName"
                                    value={formData.firstName}
                                    onChange={handleInputChange}
                                />
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    required
                                    label="Last Name"
                                    name="lastName"
                                    value={formData.lastName}
                                    onChange={handleInputChange}
                                />
                            </Grid>
                        </Grid>

                        <TextField
                            fullWidth
                            required
                            label="Mobile"
                            name="mobile"
                            type="tel"
                            value={formData.mobile}
                            onChange={handleInputChange}
                        />

                        <TextField
                            fullWidth
                            label="Email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleInputChange}
                        />

                        <TextField
                            fullWidth
                            required
                            label="Address"
                            name="address"
                            multiline
                            rows={3}
                            value={formData.address}
                            onChange={handleInputChange}
                        />

                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <Typography variant="body2" fontWeight="medium" gutterBottom>
                                    Aadhar Card
                                </Typography>
                                <Button
                                    variant="outlined"
                                    component="label"
                                    fullWidth
                                >
                                    Choose File
                                    <input
                                        type="file"
                                        hidden
                                        accept="image/*,.pdf"
                                        onChange={(e) => handleFileChange(e, 'aadharCard')}
                                    />
                                </Button>
                                {files.aadharCard && (
                                    <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                                        Selected: {files.aadharCard.name}
                                    </Typography>
                                )}
                            </Grid>

                            <Grid item xs={12} sm={6}>
                                <Typography variant="body2" fontWeight="medium" gutterBottom>
                                    PAN Card
                                </Typography>
                                <Button
                                    variant="outlined"
                                    component="label"
                                    fullWidth
                                >
                                    Choose File
                                    <input
                                        type="file"
                                        hidden
                                        accept="image/*,.pdf"
                                        onChange={(e) => handleFileChange(e, 'panCard')}
                                    />
                                </Button>
                                {files.panCard && (
                                    <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                                        Selected: {files.panCard.name}
                                    </Typography>
                                )}
                            </Grid>
                        </Grid>

                        {error && (
                            <Alert severity="error">{error}</Alert>
                        )}

                        {customer && (
                            <Alert severity="success">
                                Customer created successfully! ID: {customer.id}
                            </Alert>
                        )}

                        <Stack direction="row" spacing={2}>
                            <Button
                                type="submit"
                                variant="contained"
                                disabled={creating}
                                fullWidth
                            >
                                {creating ? 'Creating Customer...' : 'Create Customer'}
                            </Button>

                            <Button
                                type="button"
                                variant="outlined"
                                onClick={handleReset}
                            >
                                Reset
                            </Button>
                        </Stack>
                    </Stack>
                </Box>

                <Paper sx={{ mt: 3, p: 2, bgcolor: 'info.lighter' }}>
                    <Typography variant="body2" fontWeight="medium" color="info.dark" gutterBottom>
                        How it works:
                    </Typography>
                    <Box component="ol" sx={{ pl: 2, m: 0 }}>
                        <Typography component="li" variant="caption" color="info.dark">
                            Fill in customer details
                        </Typography>
                        <Typography component="li" variant="caption" color="info.dark">
                            Select files (optional)
                        </Typography>
                        <Typography component="li" variant="caption" color="info.dark">
                            Click "Create Customer"
                        </Typography>
                        <Typography component="li" variant="caption" color="info.dark">
                            Files are uploaded first to get URLs
                        </Typography>
                        <Typography component="li" variant="caption" color="info.dark">
                            Customer is created with the file URLs
                        </Typography>
                        <Typography component="li" variant="caption" color="info.dark">
                            No multipart form data needed!
                        </Typography>
                    </Box>
                </Paper>
            </Paper>
        </Container>
    )
}