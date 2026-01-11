import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Container,
  BottomNavigation,
  BottomNavigationAction,
  CircularProgress
} from '@mui/material'
import {
  Home as HomeIcon,
  People as PeopleIcon,
  CreditCard as CreditCardIcon,
  Description as DescriptionIcon,
  Person as PersonIcon
} from '@mui/icons-material'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { NotificationProvider } from './components/common/NotificationProvider'
import { theme } from './theme'
import LoginForm from './components/auth/LoginForm'
import Dashboard from './pages/Dashboard'
import Customers from './pages/Customers'
import AddCustomer from './pages/AddCustomer'
import Loans from './pages/Loans'
import AddLoan from './pages/AddLoan'
import LoanDetails from './pages/LoanDetails'
import Dues from './pages/Dues'
import Account from './pages/Account'
import CustomerDetails from './pages/CustomerDetails'
import InvoiceDemo from './pages/InvoiceDemo'
import InvoicePreview from './pages/InvoicePreview'
import InvoiceList from './pages/InvoiceList'
import InvoiceDetails from './pages/InvoiceDetails'
import CreateInvoice from './pages/CreateInvoice'

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default'
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography color="text.secondary">Loading...</Typography>
        </Box>
      </Box>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

// Public Route Component (redirects to dashboard if already logged in)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default'
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography color="text.secondary">Loading...</Typography>
        </Box>
      </Box>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

// Layout Component for authenticated pages with fixed header and footer
function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()

  const navigationItems = [
    { path: '/dashboard', icon: HomeIcon, label: 'Home' },
    { path: '/customers', icon: PeopleIcon, label: 'Customers' },
    { path: '/loans', icon: CreditCardIcon, label: 'Loans' },
    { path: '/invoices', icon: DescriptionIcon, label: 'Invoices' },
    // { path: '/dues', icon: DescriptionIcon, label: 'Dues' },
    { path: '/account', icon: PersonIcon, label: 'Account' },
  ]

  // Determine the current navigation value
  const getCurrentNavValue = () => {
    if (location.pathname.startsWith('/customers')) return '/customers'
    if (location.pathname.startsWith('/loans')) return '/loans'
    if (location.pathname.startsWith('/invoices')) return '/invoices'
    if (location.pathname.startsWith('/dues')) return '/dues'
    if (location.pathname.startsWith('/account')) return '/account'
    return '/dashboard'
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Fixed Header */}
      <AppBar
        position="fixed"
        sx={{
          bgcolor: 'background.paper',
          color: 'text.primary',
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
        }}
        elevation={1}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }}>
          <Typography
            variant="h6"
            component="h1"
            sx={{
              fontWeight: 700,
              fontSize: { xs: '1.125rem', sm: '1.25rem' },
              letterSpacing: '-0.01em',
            }}
          >
            Giravi Manager
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          pt: { xs: 7, sm: 8 },
          pb: { xs: 9, sm: 10 },
          bgcolor: 'background.default',
          overflow: 'auto',
          minHeight: '100vh',
        }}
      >
        <Container
          maxWidth="lg"
          sx={{
            padding: 0
            // px: { xs: 2, sm: 3 },
            // py: { xs: 2, sm: 3 },
          }}
        >
          {children}
        </Container>
      </Box>

      {/* Fixed Bottom Navigation */}
      <BottomNavigation
        value={getCurrentNavValue()}
        onChange={(_event, newValue) => navigate(newValue)}
        showLabels
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          borderTop: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          height: { xs: 64, sm: 70 },
          boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.05)',
        }}
      >
        {navigationItems.map((item) => (
          <BottomNavigationAction
            key={item.path}
            label={item.label}
            value={item.path}
            icon={<item.icon />}
            sx={{
              minWidth: { xs: 64, sm: 80 },
              '& .MuiBottomNavigationAction-label': {
                fontSize: { xs: '0.6875rem', sm: '0.75rem' },
                fontWeight: 500,
              },
              
            }}
          />
        ))}
      </BottomNavigation>
    </Box>
  )
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationProvider>
        <AuthProvider>
          <Router>
            <Routes>
              {/* Public Routes */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginForm />
                  </PublicRoute>
                }
              />

              <Route path="/invoice-demo" element={<InvoiceDemo />} />
              <Route path="/invoice/:loanId" element={<InvoicePreview />} />
              {/* Protected Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <h3>Dashboard Coming Soon</h3>
                      {/* <Dashboard /> */}
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/customers"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Customers />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/customers/:id"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <CustomerDetails />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/customers/add"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <AddCustomer />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/loans"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Loans />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/loans/add"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <AddLoan />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/loans/:id"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <LoanDetails />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/invoices"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <InvoiceList />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/invoices/create"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <CreateInvoice />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/invoices/:id"
                element={
                  <ProtectedRoute>
                    {/* <Layout> */}
                      <InvoiceDetails />
                    {/* </Layout> */}
                  </ProtectedRoute>
                }
              />

              <Route
                path="/dues"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Dues />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Account />
                    </Layout>
                  </ProtectedRoute>
                }
              />

              {/* Default redirect */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* Catch all route */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>

          </Router>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  )
}

export default App