import { NotificationSeverity } from '../hooks/useNotification';

type NotificationCallback = (message: string, severity: NotificationSeverity) => void;

class NotificationService {
  private callback: NotificationCallback | null = null;

  setCallback(callback: NotificationCallback) {
    this.callback = callback;
  }

  show(message: string, severity: NotificationSeverity = 'info') {
    if (this.callback) {
      this.callback(message, severity);
    } else {
      console.warn('Notification callback not set:', message);
    }
  }

  success(message: string) {
    this.show(message, 'success');
  }

  error(message: string) {
    this.show(message, 'error');
  }

  warning(message: string) {
    this.show(message, 'warning');
  }

  info(message: string) {
    this.show(message, 'info');
  }
}

export const notificationService = new NotificationService();
