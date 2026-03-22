import { io, Socket } from 'socket.io-client';

// Configuration
const WEBSOCKET_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Reconnection configuration
const MAX_RECONNECTION_ATTEMPTS = 10;
const INITIAL_RECONNECTION_DELAY = 1000; // 1 second
const MAX_RECONNECTION_DELAY = 30000; // 30 seconds

/**
 * WebSocket service for real-time communication with the backend
 * Manages Socket.IO connection lifecycle and event handling
 */
class WebSocketService {
  private socket: Socket | null = null;
  private reconnectionAttempts = 0;
  private reconnectionDelay = INITIAL_RECONNECTION_DELAY;
  private reconnectionTimer: ReturnType<typeof setTimeout> | null = null;
  private isManualDisconnect = false;
  private tokenProvider: (() => Promise<string | null>) | null = null;
  private pendingHandlers: Array<{ event: string; handler: (data: unknown) => void }> = [];

  /**
   * Set the token provider for authentication
   */
  setTokenProvider(provider: () => Promise<string | null>): void {
    this.tokenProvider = provider;
  }

  /**
   * Establish WebSocket connection to the server
   */
  async connect(): Promise<void> {
    // Don't reconnect if already connected
    if (this.socket?.connected) {
      return;
    }

    // Reset manual disconnect flag
    this.isManualDisconnect = false;

    // Get auth token
    let token: string | null = null;
    if (this.tokenProvider) {
      token = await this.tokenProvider();
    }

    // Create socket instance with configuration
    this.socket = io(WEBSOCKET_URL, {
      reconnection: false, // We'll handle reconnection manually
      timeout: 20000,
      auth: token ? { token } : undefined,
    });

    // Set up connection lifecycle event handlers
    this.setupConnectionHandlers();

    // Apply any handlers that were registered before the socket was created
    for (const { event, handler } of this.pendingHandlers) {
      this.socket.on(event, handler);
    }
    this.pendingHandlers = [];
  }

  /**
   * Disconnect from the WebSocket server
   */
  disconnect(): void {
    this.isManualDisconnect = true;
    this.clearReconnectionTimer();
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.reconnectionAttempts = 0;
    this.reconnectionDelay = INITIAL_RECONNECTION_DELAY;
  }

  /**
   * Subscribe to a WebSocket event
   * @param event - Event name to listen for
   * @param handler - Callback function to handle the event
   */
  on(event: string, handler: (data: unknown) => void): void {
    if (!this.socket) {
      // Buffer the handler — it will be applied once connect() creates the socket
      this.pendingHandlers.push({ event, handler });
      return;
    }
    this.socket.on(event, handler);
  }

  /**
   * Unsubscribe from a WebSocket event
   * @param event - Event name to stop listening for
   * @param handler - Callback function to remove
   */
  off(event: string, handler?: (data: unknown) => void): void {
    // Remove from pending handlers if socket isn't created yet
    if (handler) {
      this.pendingHandlers = this.pendingHandlers.filter(
        (h) => !(h.event === event && h.handler === handler)
      );
    } else {
      this.pendingHandlers = this.pendingHandlers.filter((h) => h.event !== event);
    }
    if (!this.socket) {
      return;
    }
    if (handler) {
      this.socket.off(event, handler);
    } else {
      this.socket.off(event);
    }
  }

  /**
   * Check if WebSocket is currently connected
   * @returns true if connected, false otherwise
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Force an immediate reconnection (e.g. when app returns from background)
   * Resets backoff and reconnects right away if not connected
   */
  reconnectNow(): void {
    if (this.socket?.connected || this.isManualDisconnect) {
      return;
    }
    this.clearReconnectionTimer();
    this.reconnectionAttempts = 0;
    this.reconnectionDelay = INITIAL_RECONNECTION_DELAY;
    this.connect();
  }

  /**
   * Set up connection lifecycle event handlers
   */
  private setupConnectionHandlers(): void {
    if (!this.socket) return;

    // Connection established
    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.reconnectionAttempts = 0;
      this.reconnectionDelay = INITIAL_RECONNECTION_DELAY;
      this.clearReconnectionTimer();
    });

    // Connection lost
    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      
      // Only attempt reconnection if not manually disconnected
      if (!this.isManualDisconnect) {
        this.attemptReconnection();
      }
    });

    // Connection error
    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error.message);
      
      // Only attempt reconnection if not manually disconnected
      if (!this.isManualDisconnect) {
        this.attemptReconnection();
      }
    });
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  private attemptReconnection(): void {
    // Check if we've exceeded max attempts
    if (this.reconnectionAttempts >= MAX_RECONNECTION_ATTEMPTS) {
      console.error('Max reconnection attempts reached. Giving up.');
      return;
    }

    // Clear any existing reconnection timer
    this.clearReconnectionTimer();

    // Increment attempt counter
    this.reconnectionAttempts++;

    console.log(
      `Attempting reconnection ${this.reconnectionAttempts}/${MAX_RECONNECTION_ATTEMPTS} in ${this.reconnectionDelay}ms`
    );

    // Schedule reconnection attempt
    this.reconnectionTimer = setTimeout(() => {
      if (!this.isManualDisconnect) {
        this.connect();
      }
    }, this.reconnectionDelay);

    // Calculate next delay with exponential backoff
    this.reconnectionDelay = Math.min(
      this.reconnectionDelay * 2,
      MAX_RECONNECTION_DELAY
    );
  }

  /**
   * Clear the reconnection timer
   */
  private clearReconnectionTimer(): void {
    if (this.reconnectionTimer) {
      clearTimeout(this.reconnectionTimer);
      this.reconnectionTimer = null;
    }
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();

// Export class for testing purposes
export { WebSocketService };
