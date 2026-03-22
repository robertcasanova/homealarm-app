import { useState, useEffect, useCallback, useRef } from 'react';
import { registerPushSubscription, unregisterPushSubscription, getVapidPublicKey } from '../services/api';

/**
 * Return type for the useNotifications hook
 */
export interface UseNotificationsReturn {
  permission: NotificationPermission;
  isSupported: boolean;
  requestPermission: () => Promise<boolean>;
  subscribe: () => Promise<PushSubscription | null>;
  unsubscribe: () => Promise<void>;
  sendNotification: (title: string, options?: NotificationOptions) => void;
}

/**
 * Custom hook for managing push notification permissions and subscriptions
 * 
 * Responsibilities:
 * - Check notification API support
 * - Request notification permissions
 * - Subscribe to push notifications
 * - Send local notifications
 * - Handle permission state changes
 * - Register push subscription with backend
 * 
 * @returns {UseNotificationsReturn} Notification state and control methods
 */
export function useNotifications(): UseNotificationsReturn {
  // Check if Notification API is supported
  const isSupported = typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
  
  // Initialize permission state
  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (isSupported && window.Notification) {
      return window.Notification.permission;
    }
    return 'denied';
  });

  // Store current subscription reference
  const subscriptionRef = useRef<PushSubscription | null>(null);

  /**
   * Request notification permission from the user
   * @returns Promise<boolean> - true if permission granted, false otherwise
   */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      console.warn('Notifications are not supported in this browser');
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result === 'granted';
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }, [isSupported]);

  /**
   * Subscribe to push notifications
   * Requires service worker to be registered and notification permission granted
   * @returns Promise<PushSubscription | null> - The push subscription or null if failed
   */
  const subscribe = useCallback(async (): Promise<PushSubscription | null> => {
    if (!isSupported) {
      return null;
    }

    if (permission !== 'granted') {
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      
      if (!subscription) {
        const vapidPublicKey = await getVapidPublicKey();
        if (!vapidPublicKey) {
          console.error('[Push] No VAPID public key from server');
          return null;
        }

        const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }

      subscriptionRef.current = subscription;

      try {
        await registerPushSubscription(subscription);
      } catch (error) {
        console.error('[Push] Failed to register with backend:', error);
      }

      return subscription;
    } catch (error) {
      console.error('[Push] Error subscribing:', error);
      return null;
    }
  }, [isSupported, permission]);

  /**
   * Unsubscribe from push notifications
   */
  const unsubscribe = useCallback(async (): Promise<void> => {
    if (!isSupported) {
      return;
    }

    try {
      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        // Unregister from backend first
        try {
          await unregisterPushSubscription(subscription.endpoint);
        } catch (error) {
          console.error('Failed to unregister push subscription from backend:', error);
          // Continue with local unsubscribe even if backend fails
        }

        // Unsubscribe locally
        await subscription.unsubscribe();
        subscriptionRef.current = null;
      }
    } catch (error) {
      console.error('Error unsubscribing from push notifications:', error);
      throw error;
    }
  }, [isSupported]);

  /**
   * Send a local notification via the service worker (required for iOS PWA)
   * Falls back to the Notification constructor on desktop if SW is unavailable
   * @param title - Notification title
   * @param options - Notification options (body, icon, etc.)
   */
  const sendNotification = useCallback(async (title: string, options?: NotificationOptions): Promise<void> => {
    if (!isSupported) {
      console.warn('Notifications are not supported in this browser');
      return;
    }

    if (permission !== 'granted') {
      console.warn('Notification permission not granted');
      return;
    }

    try {
      // Prefer service worker showNotification (required on iOS)
      const registration = await navigator.serviceWorker?.ready;
      if (registration) {
        await registration.showNotification(title, options);
      } else {
        // Fallback for desktop without SW
        new Notification(title, options);
      }
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }, [isSupported, permission]);

  /**
   * Monitor permission changes
   * Some browsers allow users to change permissions without page reload
   */
  useEffect(() => {
    if (!isSupported) {
      return;
    }

    // Check permission periodically in case it changes
    const checkPermission = () => {
      const currentPermission = Notification.permission;
      if (currentPermission !== permission) {
        setPermission(currentPermission);
      }
    };

    // Check every 5 seconds
    const intervalId = setInterval(checkPermission, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [isSupported, permission]);

  return {
    permission,
    isSupported,
    requestPermission,
    subscribe,
    unsubscribe,
    sendNotification,
  };
}

/**
 * Convert a URL-safe base64 string to a Uint8Array (for VAPID applicationServerKey)
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray as Uint8Array<ArrayBuffer>;
}
