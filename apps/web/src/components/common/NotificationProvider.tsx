import React, { createContext, useContext, ReactNode, useEffect } from 'react';
import { Snackbar, Alert } from '@mui/material';
import { useNotification, NotificationSeverity } from '../../hooks/useNotification';
import { notificationService } from '../../services/notificationService';

interface NotificationContextType {
  showNotification: (message: string, severity?: NotificationSeverity) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export const useNotificationContext = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      'useNotificationContext must be used within NotificationProvider'
    );
  }
  return context;
};

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
}) => {
  const { notification, showNotification, hideNotification } = useNotification();

  // Register the notification callback with the service
  useEffect(() => {
    notificationService.setCallback(showNotification);
  }, [showNotification]);

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      <Snackbar
        open={notification.open}
        autoHideDuration={3000}
        onClose={hideNotification}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={hideNotification}
          severity={notification.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
};
