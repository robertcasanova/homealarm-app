import { useState, useEffect, useCallback } from 'react';

/**
 * Return type for the useServiceWorker hook
 */
export interface UseServiceWorkerReturn {
  isRegistered: boolean;
  isUpdateAvailable: boolean;
  registration: ServiceWorkerRegistration | null;
  updateServiceWorker: () => Promise<void>;
}

/**
 * Custom hook for managing service worker registration and updates
 * 
 * Responsibilities:
 * - Register service worker on app load
 * - Detect service worker updates
 * - Provide method to apply updates
 * - Handle registration errors
 * - Track registration status
 * 
 * Requirements: 8.1, 8.3
 * 
 * @returns {UseServiceWorkerReturn} Service worker state and control methods
 */
export function useServiceWorker(): UseServiceWorkerReturn {
  // Check if service workers are supported
  const isSupported = typeof window !== 'undefined' && 'serviceWorker' in navigator;
  
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState<boolean>(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  /**
   * Update the service worker to the new version
   * This will activate the waiting service worker
   */
  const updateServiceWorker = useCallback(async (): Promise<void> => {
    if (!registration || !registration.waiting) {
      console.warn('No service worker update available');
      return;
    }

    try {
      // Tell the waiting service worker to skip waiting and become active
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      
      // Reload the page to use the new service worker
      window.location.reload();
    } catch (error) {
      console.error('Error updating service worker:', error);
      throw error;
    }
  }, [registration]);

  /**
   * Register service worker and set up update detection
   */
  useEffect(() => {
    if (!isSupported) {
      console.warn('Service workers are not supported in this browser');
      return;
    }

    // Only register in production or if explicitly enabled
    if (!import.meta.env.PROD && !import.meta.env.VITE_SW_ENABLED) {
      console.log('Service worker registration skipped in development');
      return;
    }

    /**
     * Register the service worker
     */
    const registerServiceWorker = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/service-worker.js', {
          scope: '/',
        });

        setRegistration(reg);
        setIsRegistered(true);

        console.log('Service worker registered successfully');

        // Check for updates immediately
        reg.update();

        // Set up update detection
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          
          if (!newWorker) {
            return;
          }

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // New service worker is installed and ready to activate
              setIsUpdateAvailable(true);
              console.log('Service worker update available');
            }
          });
        });

        // Listen for messages from the service worker
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (event.data && event.data.type === 'SW_UPDATED') {
            setIsUpdateAvailable(true);
          }
        });

      } catch (error) {
        console.error('Service worker registration failed:', error);
        setIsRegistered(false);
      }
    };

    // Register the service worker
    registerServiceWorker();

    // Check for updates periodically (every hour)
    const updateInterval = setInterval(() => {
      if (registration) {
        registration.update();
      }
    }, 60 * 60 * 1000); // 1 hour

    // Cleanup
    return () => {
      clearInterval(updateInterval);
    };
  }, [isSupported]); // Only run once on mount

  return {
    isRegistered,
    isUpdateAvailable,
    registration,
    updateServiceWorker,
  };
}
