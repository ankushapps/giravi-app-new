import React, { useMemo, useState } from 'react';
import {
  Card,
  Box,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText
} from '@mui/material';
import {
  ArrowDownward,
  ArrowUpward,
  MoreVert,
  GetApp,
  Edit,
  Delete
} from '@mui/icons-material';
import { format, parseISO } from 'date-fns';
import { Transaction } from '@/types';
import formatFirebaseTimestamp from '@/utils/dateUtil';

export const TRANSACTION_MENU_ACTIONS = {
  DOWNLOAD: 'DOWNLOAD',
  EDIT: 'EDIT',
  DELETE: 'DELETE'
} as const;

interface TransactionCardProps {
  data: Transaction;
  isLoanClosed?: boolean;
  isFirstTransaction?: boolean;
  onMenuItemClick?: (action: string, transaction: Transaction) => void;
}

const TransactionBar: React.FC<TransactionCardProps> = ({
  data,
  isLoanClosed = false,
  isFirstTransaction = false,
  onMenuItemClick
}) => {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleMenuItemClick = (action: string) => {
    onMenuItemClick?.(action, data);
    handleClose();
  };

  const isCredit = useMemo(() => {
    // TODO: closure and top-up implementation
    if (data.transactionType === 'interest payment' || data.transactionType === 'principal payment') {
      return true;
    } else {
      return false;
    }
  }, [data]);

  return (
    <Card sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', marginBottom: 1.5, boxShadow: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', flex: 2 }}>
        <Box sx={{
          backgroundColor: isCredit ? '#e6ffe6' : '#ffe6e6',
          borderRadius: '50%', padding: '10px', display: 'flex', alignItems: 'center',
          justifyContent: 'center', marginRight: 2
        }}>
          {isCredit ? <ArrowDownward sx={{ color: isCredit ? '#00e676' : '#ff0000' }} />
            : <ArrowUpward sx={{ color: isCredit ? '#00e676' : '#ff0000' }} />}
        </Box>
        <Box>
          <Typography variant="h6" sx={{ color: '#4b0082' }}>{formatFirebaseTimestamp(data.date)}</Typography>
          <Typography sx={{
            backgroundColor: isCredit ? '#e6ffe6' : '#ffe6e6', padding: '2px 6px',
            borderRadius: '4px', color: isCredit ? '#00e676' : '#ff0000'
          }}>
            {data.transactionType}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        <Typography variant="h5" sx={{ color: isCredit ? '#00e676' : '#ff0000' }}>₹{data.amount.toLocaleString()}</Typography>
        <IconButton onClick={handleMenuClick}>
          <MoreVert />
        </IconButton>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
        >
          {isLoanClosed ? (
            <MenuItem onClick={() => handleMenuItemClick(TRANSACTION_MENU_ACTIONS.DOWNLOAD)}>
              <ListItemIcon>
                <GetApp fontSize="small" sx={{ color: '#4b0082' }} />
              </ListItemIcon>
              <ListItemText primary="Download Receipt" primaryTypographyProps={{ color: '#4b0082' }} />
            </MenuItem>
          ) : (
            <>
              {!isFirstTransaction && (
                <MenuItem onClick={() => handleMenuItemClick(TRANSACTION_MENU_ACTIONS.EDIT)}>
                  <ListItemIcon>
                    <Edit fontSize="small" sx={{ color: '#4b0082' }} />
                  </ListItemIcon>
                  <ListItemText primary="Edit Transaction" primaryTypographyProps={{ color: '#4b0082' }} />
                </MenuItem>
              )}
              <MenuItem onClick={() => handleMenuItemClick(TRANSACTION_MENU_ACTIONS.DOWNLOAD)}>
                <ListItemIcon>
                  <GetApp fontSize="small" sx={{ color: '#4b0082' }} />
                </ListItemIcon>
                <ListItemText primary="Download Receipt" primaryTypographyProps={{ color: '#4b0082' }} />
              </MenuItem>
              {!isFirstTransaction && (
                <MenuItem onClick={() => handleMenuItemClick(TRANSACTION_MENU_ACTIONS.DELETE)}>
                  <ListItemIcon>
                    <Delete fontSize="small" sx={{ color: '#ff0000' }} />
                  </ListItemIcon>
                  <ListItemText primary="Delete" primaryTypographyProps={{ color: '#ff0000' }} />
                </MenuItem>
              )}
            </>
          )}
        </Menu>
      </Box>
    </Card>
  );
};

export default TransactionBar;
