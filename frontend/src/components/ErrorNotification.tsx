import { useEffect } from 'react';
import styles from './ErrorNotification.module.css';

interface ErrorNotificationProps {
  message: string;
  onDismiss: () => void;
  autoDismiss?: boolean;
  autoDismissDelay?: number;
}

export function ErrorNotification({
  message,
  onDismiss,
  autoDismiss = true,
  autoDismissDelay = 5000
}: ErrorNotificationProps) {
  useEffect(() => {
    if (autoDismiss) {
      const timer = setTimeout(() => {
        onDismiss();
      }, autoDismissDelay);

      return () => clearTimeout(timer);
    }
  }, [autoDismiss, autoDismissDelay, onDismiss]);

  return (
    <div className={styles.notification} role="alert">
      <div className={styles.content}>
        <span className={styles.icon}>⚠️</span>
        <p className={styles.message}>{message}</p>
      </div>
      <button
        className={styles.dismissButton}
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </div>
  );
}

interface ErrorNotificationContainerProps {
  errors: string[];
  onDismiss: (index: number) => void;
}

export function ErrorNotificationContainer({
  errors,
  onDismiss
}: ErrorNotificationContainerProps) {
  if (errors.length === 0) return null;

  return (
    <div className={styles.container}>
      {errors.map((error, index) => (
        <ErrorNotification
          key={`${error}-${index}`}
          message={error}
          onDismiss={() => onDismiss(index)}
        />
      ))}
    </div>
  );
}
