import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { setTokenProvider, setUnauthorizedHandler } from '../services/api';
import { websocketService } from '../services/websocket';

/**
 * Hook to set up authentication integration with API and WebSocket services
 * 
 * This hook should be called once at the app root level to ensure
 * that the API service has access to the authentication token provider
 * and can handle unauthorized responses (401) by logging out the user.
 */
export function useAuthSetup(): void {
  const { getAccessToken, logout } = useAuth();

  useEffect(() => {
    // Set the token provider for the API service
    setTokenProvider(getAccessToken);

    // Set the token provider for the WebSocket service
    websocketService.setTokenProvider(getAccessToken);

    // Set the unauthorized handler to logout on 401 responses
    setUnauthorizedHandler(() => {
      // Logout will clear the session and redirect to login
      logout().catch((error) => {
        console.error('Failed to logout after 401 response:', error);
      });
    });
  }, [getAccessToken, logout]);
}
