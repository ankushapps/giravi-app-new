import React from 'react'
import { Container, Typography, Card, CardContent, Stack, Button, Box } from '@mui/material'
import { useAuth } from '../contexts/AuthContext'

export default function Account() {
  const { user, logout } = useAuth()

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 600 }}>
        Account
      </Typography>
      
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
            Profile Information
          </Typography>
          <Stack spacing={3}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                Email
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {user?.email}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                User ID
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 500, wordBreak: 'break-all' }}>
                {user?.uid}
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Button
        variant="contained"
        color="error"
        fullWidth
        size="large"
        onClick={logout}
        sx={{ py: 1.5 }}
      >
        Logout
      </Button>
    </Container>
  )
}