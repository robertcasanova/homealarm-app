import clsx from 'clsx';
import styles from './ConnectionStatus.module.css';

interface ConnectionStatusProps {
  isConnected: boolean;
  isReconnecting?: boolean;
}

export function ConnectionStatus({ isConnected, isReconnecting = false }: ConnectionStatusProps) {
  // Don't show anything when connected
  if (isConnected) return null;

  return (
    <div className={clsx(
      styles.status,
      isReconnecting && styles.reconnecting
    )}>
      <div className={styles.indicator} />
      <span className={styles.text}>
        {isReconnecting ? 'Reconnecting...' : 'Disconnected'}
      </span>
    </div>
  );
}
