import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  Stack,
  CircularProgress
} from '@mui/material'
import { Transaction } from '@/types'
import { transactionService } from '@/services/transactionService'
import { useNotificationContext } from '../common/NotificationProvider'
import formatFirebaseTimestamp from '@/utils/dateUtil'
import NumberField from '../ui/NumberField'

interface EditTransactionDialogProps {
  isOpen: boolean
  onClose: () => void
  transaction: Transaction
  loanId: string
  onTransactionUpdated: () => void
}

const EditTransactionDialog: React.FC<EditTransactionDialogProps> = ({
  isOpen,
  onClose,
  transaction,
  loanId,
  onTransactionUpdated
}) => {
  const { showNotification } = useNotificationContext()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    amount: transaction.amount,
    paidBy: transaction.paidBy,
    note: transaction.note || '',
    date: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    if (isOpen) {
      setFormData({
        amount: transaction.amount,
        paidBy: transaction.paidBy,
        note: transaction.note || '',
        date: formatFirebaseTimestamp(transaction.date)
      })
    }
  }, [isOpen, transaction])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    debugger
    if (formData.amount <= 0) {
      showNotification('Amount must be greater than 0', 'error')
      return
    }

    try {
      setLoading(true)

      const response = await transactionService.updateTransaction(
        loanId,
        transaction.id,
        {
          transactionType: transaction.transactionType as any,
          amount: formData.amount,
          paidBy: formData.paidBy as any,
          note: formData.note,
          date: new Date().toISOString().split('T')[0]
        }
      )

      if (response.success) {
        showNotification('Transaction updated successfully', 'success')
        onTransactionUpdated()
        onClose()
      } else {
        showNotification('Failed to update transaction', 'error')
      }
    } catch (error) {
      console.error('Error updating transaction:', error)
      showNotification(
        error instanceof Error ? error.message : 'Failed to update transaction',
        'error'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>Edit Transaction</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              label="Transaction Type"
              value={transaction.transactionType}
              disabled
              fullWidth
            />

            <NumberField
              label="Amount"
              // type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
              required
              fullWidth
              inputProps={{ min: 0, step: 0.01 }}
            />

            <TextField
              label="Payment Method"
              select
              value={formData.paidBy}
              onChange={(e) => setFormData({ ...formData, paidBy: e.target.value as any })}
              required
              fullWidth
            >
              <MenuItem value="cash">Cash</MenuItem>
              <MenuItem value="UPI">UPI</MenuItem>
              <MenuItem value="card">Card</MenuItem>
              <MenuItem value="bank transfer">Bank Transfer</MenuItem>
            </TextField>

            <TextField
              label="Date"
              value={formData.date}
              disabled
              fullWidth
            />

            <TextField
              label="Note"
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              multiline
              rows={3}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Updating...' : 'Update Transaction'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default EditTransactionDialog
