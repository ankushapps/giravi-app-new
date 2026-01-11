import React, { useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  CircularProgress,
  Alert,
  Box
} from '@mui/material'
import { Warning as WarningIcon } from '@mui/icons-material'
import { Transaction } from '@/types'
import { transactionService } from '@/services/transactionService'
import { useNotificationContext } from '../common/NotificationProvider'
import formatFirebaseTimestamp from '@/utils/dateUtil'

interface DeleteTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Transaction
  loanId: string
  onTransactionDeleted: () => void
}

const DeleteTransactionDialog: React.FC<DeleteTransactionDialogProps> = ({
  isOpen,
  onClose,
  transaction,
  loanId,
  onTransactionDeleted
}) => {
  const { showNotification } = useNotificationContext()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    try {
      setLoading(true)
      
      const response = await transactionService.deleteTransaction(loanId, transaction.id)

      if (response.success) {
        showNotification('Transaction deleted successfully', 'success')
        onTransactionDeleted()
        onClose()
      } else {
        showNotification('Failed to delete transaction', 'error')
      }
    } catch (error) {
      console.error('Error deleting transaction:', error)
      showNotification(
        error instanceof Error ? error.message : 'Failed to delete transaction',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <WarningIcon color="error" />
        Delete Transaction
      </DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This action cannot be undone. The transaction will be permanently deleted.
        </Alert>
        
        <Box sx={{ mt: 2 }}>
          <Typography variant="body1" gutterBottom>
            Are you sure you want to delete this transaction?
          </Typography>
          
          <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
            <Typography variant="body2" color="text.secondary">
              <strong>Type:</strong> {transaction.transactionType}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Amount:</strong> ₹{transaction.amount.toLocaleString()}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Date:</strong> {formatFirebaseTimestamp(transaction.date)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Payment Method:</strong> {transaction.paidBy}
            </Typography>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleDelete}
          variant="contained"
          color="error"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={20} /> : null}
        >
          {loading ? 'Deleting...' : 'Delete Transaction'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteTransactionDialog
