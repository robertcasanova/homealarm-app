import { useState } from 'react';
import styles from './NotificationPermissionPrompt.module.css';

interface NotificationPermissionPromptProps {
  onPermissionGranted: () => void;
  onPermissionDenied: () => void;
  onDismiss: () => void;
}

export function NotificationPermissionPrompt({
  onPermissionGranted,
  onPermissionDenied,
  onDismiss
}: NotificationPermissionPromptProps) {
  // Check if we should show the prompt on initial render
  const shouldShow = () => {
    const hasSeenPrompt = sessionStorage.getItem('notificationPromptSeen');
    if (hasSeenPrompt) return false;
    
    // Check if Notification API exists
    if (typeof Notification === 'undefined') return false;
    
    return Notification.permission === 'default';
  };

  const [isVisible, setIsVisible] = useState(shouldShow);
  
  // Detect iOS not in standalone mode
  const isIOSNotInstalled = typeof navigator !== 'undefined' && 
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !((window.navigator as unknown as { standalone?: boolean }).standalone) &&
    !window.matchMedia('(display-mode: standalone)').matches;

  const handleGrant = async () => {
    sessionStorage.setItem('notificationPromptSeen', 'true');
    setIsVisible(false);
    
    if (typeof Notification !== 'undefined') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        onPermissionGranted();
      } else {
        onPermissionDenied();
      }
    } else {
      onPermissionDenied();
    }
  };

  const handleDeny = () => {
    sessionStorage.setItem('notificationPromptSeen', 'true');
    setIsVisible(false);
    onPermissionDenied();
  };

  const handleDismissClick = () => {
    setIsVisible(false);
    onDismiss();
  };

  if (!isVisible) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.prompt}>
        <div className={styles.header}>
          <span className={styles.icon}>🔔</span>
          <h2 className={styles.title}>Enable Notifications</h2>
        </div>
        
        <p className={styles.description}>
          {isIOSNotInstalled 
            ? 'To receive notifications on iOS, first add this app to your Home Screen: tap the Share button, then "Add to Home Screen".'
            : 'Get instant alerts when your alarm system is triggered or when critical sensor events occur.'
          }
        </p>

        <div className={styles.actions}>
          {isIOSNotInstalled ? (
            <button
              className={styles.secondaryButton}
              onClick={handleDismissClick}
            >
              Got it
            </button>
          ) : (
            <>
              <button
                className={styles.primaryButton}
                onClick={handleGrant}
              >
                Enable Notifications
              </button>
              <button
                className={styles.secondaryButton}
                onClick={handleDeny}
              >
                Not Now
              </button>
            </>
          )}
        </div>

        <button
          className={styles.dismissButton}
          onClick={handleDismissClick}
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
