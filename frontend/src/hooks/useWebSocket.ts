import { useState, useEffect, useCallback, useRef } from 'react';
import { websocketService } from '../services/websocket';

/**
 * Return type for the useWebSocket hook
 */
export interface UseWebSocketReturn {
  isConnected: boolean;
  error: string | null;
  subscribe: (event: string, handler: (data: unknown) => void) => void;
  unsubscribe: (event: string, handler: (data: unknown) => void) => void;
}

/**
 * Custom hook for managing WebSocket connection and events
 * 
 * Responsibilities:
 * - Establish WebSocket connection on mount
 * - Track connection status
 * - Provide subscribe() and unsubscribe() methods for event handling
 * - Implement automatic reconnection (handled by websocketService)
 * - Clean up on unmount
 * 
 * @param url - WebSocket server URL (optional, defaults to service configuration)
 * @returns {UseWebSocketReturn} Connection status and event subscription methods
 */
export function useWebSocket(url?: string): UseWebSocketReturn {
  // Initialize with current connection status to avoid setting state in effect
  const [isConnected, setIsConnected] = useState<boolean>(() => websocketService.isConnected());
  const [error, setError] = useState<string | null>(null);
  
  // Use ref to store handlers to avoid recreating them on every render
  const handlersRef = useRef<Map<string, Set<(data: unknown) => void>>>(new Map());

  /**
   * Subscribe to a WebSocket event
   * Stores the handler reference for cleanup
   */
  const subscribe = useCallback((event: string, handler: (data: unknown) => void) => {
    // Add handler to our tracking map
    if (!handlersRef.current.has(event)) {
      handlersRef.current.set(event, new Set());
    }
    handlersRef.current.get(event)?.add(handler);

    // Subscribe to the event
    websocketService.on(event, handler);
  }, []);

  /**
   * Unsubscribe from a WebSocket event
   * Removes the handler reference from tracking
   */
  const unsubscribe = useCallback((event: string, handler: (data: unknown) => void) => {
    // Remove handler from our tracking map
    const handlers = handlersRef.current.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        handlersRef.current.delete(event);
      }
    }

    // Unsubscribe from the event
    websocketService.off(event, handler);
  }, []);

  /**
   * Initialize WebSocket connection and set up connection status tracking
   */
  useEffect(() => {
    // Connect to WebSocket server
    websocketService.connect();

    // Set up connection status handlers
    const handleConnect = () => {
      setIsConnected(true);
      setError(null);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleError = (err: unknown) => {
      const errorMessage = err instanceof Error ? err.message : 'WebSocket connection error';
      setError(errorMessage);
      setIsConnected(false);
    };

    // Reconnect immediately when app returns from background
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        websocketService.reconnectNow();
      }
    };

    // Subscribe to connection lifecycle events
    websocketService.on('connect', handleConnect);
    websocketService.on('disconnect', handleDisconnect);
    websocketService.on('connect_error', handleError);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup on unmount
    return () => {
      // Unsubscribe from connection lifecycle events
      websocketService.off('connect', handleConnect);
      websocketService.off('disconnect', handleDisconnect);
      websocketService.off('connect_error', handleError);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      // Capture current handlers to avoid stale closure
      const currentHandlers = handlersRef.current;
      
      // Unsubscribe from all tracked event handlers
      currentHandlers.forEach((handlers, event) => {
        handlers.forEach((handler) => {
          websocketService.off(event, handler);
        });
      });
      currentHandlers.clear();

      // Disconnect from WebSocket
      websocketService.disconnect();
    };
  }, [url]); // Re-run if URL changes

  return {
    isConnected,
    error,
    subscribe,
    unsubscribe,
  };
}
