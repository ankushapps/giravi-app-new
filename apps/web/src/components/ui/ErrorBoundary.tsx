import React, { Component, ErrorInfo, ReactNode } from 'react'
import { Box, Button, Container, Paper, Typography, Stack } from '@mui/material'
import { Warning as WarningIcon, Refresh as RefreshIcon, Home as HomeIcon } from '@mui/icons-material'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
  errorInfo?: ErrorInfo
}

/**
 * ErrorBoundary component to catch and handle React errors gracefully
 */
export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    this.setState({ error, errorInfo })
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined })
  }

  handleGoHome = () => {
    window.location.href = '/dashboard'
  }

  override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <Box
          sx={{
            minHeight: '100vh',
            bgcolor: 'grey.50',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: 2,
          }}
        >
          <Container maxWidth="sm">
            <Paper
              elevation={3}
              sx={{
                p: 4,
                borderRadius: 3,
                textAlign: 'center',
              }}
            >
              <Stack spacing={3}>
                <Box>
                  <WarningIcon
                    sx={{
                      fontSize: 64,
                      color: 'error.main',
                      mb: 2,
                    }}
                  />
                  <Typography variant="h4" fontWeight="bold" gutterBottom>
                    Something went wrong
                  </Typography>
                  <Typography color="text.secondary">
                    We encountered an unexpected error. Please try refreshing the page or go back to the dashboard.
                  </Typography>
                </Box>

                {process.env.NODE_ENV === 'development' && this.state.error && (
                  <Paper
                    sx={{
                      p: 2,
                      bgcolor: 'error.lighter',
                      textAlign: 'left',
                    }}
                  >
                    <Typography variant="body2" fontWeight="medium" color="error.dark" gutterBottom>
                      Error Details (Development)
                    </Typography>
                    <Typography
                      component="pre"
                      variant="caption"
                      color="error.dark"
                      sx={{
                        overflow: 'auto',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {this.state.error.toString()}
                    </Typography>
                  </Paper>
                )}

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={this.handleRetry}
                    startIcon={<RefreshIcon />}
                  >
                    Try Again
                  </Button>
                  <Button
                    fullWidth
                    variant="contained"
                    color="inherit"
                    onClick={this.handleGoHome}
                    startIcon={<HomeIcon />}
                  >
                    Go Home
                  </Button>
                </Stack>
              </Stack>
            </Paper>
          </Container>
        </Box>
      )
    }

    return this.props.children
  }
}