import React from 'react'
import { Container, Typography } from '@mui/material'

export default function Dues() {
  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Dues
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Dues management page coming soon...
      </Typography>
    </Container>
  )
}