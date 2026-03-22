import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  confirmSignIn,
  type SignInInput,
  type AuthUser,
} from 'aws-amplify/auth';

/**
 * Authentication state interface
 */
interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * Authentication context interface
 */
interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  refreshSession: () => Promise<void>;
  clearError: () => void;
  completeNewPassword: (newPassword: string) => Promise<void>;
  requiresNewPassword: boolean;
}

/**
 * Create authentication context
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Authentication provider props
 */
interface AuthProviderProps {
  children: React.ReactNode;
}

/**
 * Authentication provider component
 * 
 * Manages user authentication state using AWS Cognito.
 * Provides login, logout, token refresh, and session management.
 */
export function AuthProvider({ children }: AuthProviderProps): React.ReactElement {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });
  
  const [requiresNewPassword, setRequiresNewPassword] = useState(false);

  /**
   * Check if user is already authenticated on mount
   */
  const checkAuthStatus = useCallback(async () => {
    try {
      const user = await getCurrentUser();
      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      // User is not authenticated
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  }, []);

  /**
   * Initialize authentication state on mount
   */
  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  /**
   * Login with email and password
   */
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const signInInput: SignInInput = {
        username: email,
        password,
      };

      const result = await signIn(signInInput);
      
      console.log('Sign in result:', result);

      if (result.isSignedIn) {
        const user = await getCurrentUser();
        setState({
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
        setRequiresNewPassword(false);
      } else {
        // Handle additional sign-in steps
        const nextStep = result.nextStep?.signInStep;
        
        if (nextStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
          // User needs to set a new password
          setRequiresNewPassword(true);
          setState((prev) => ({ ...prev, isLoading: false, error: null }));
          return; // Don't throw error, let the UI handle password change
        }
        
        let errorMessage = 'Sign in requires additional steps';
        
        if (nextStep === 'CONFIRM_SIGN_UP') {
          errorMessage = 'Please confirm your email address before signing in';
        } else if (nextStep === 'CONFIRM_SIGN_IN_WITH_SMS_CODE' || nextStep === 'CONFIRM_SIGN_IN_WITH_TOTP_CODE') {
          errorMessage = 'MFA verification required (not yet supported)';
        } else if (nextStep) {
          errorMessage = `Additional step required: ${nextStep}`;
        }
        
        throw new Error(errorMessage);
      }
    } catch (error) {
      let errorMessage = 'Login failed';
      
      if (error instanceof Error) {
        errorMessage = error.message;
        
        // Provide user-friendly messages for common errors
        if (errorMessage.includes('UserNotFoundException')) {
          errorMessage = 'User not found. Please check your email address';
        } else if (errorMessage.includes('NotAuthorizedException')) {
          errorMessage = 'Incorrect email or password';
        } else if (errorMessage.includes('UserNotConfirmedException')) {
          errorMessage = 'Please confirm your email address before signing in';
        } else if (errorMessage.includes('InvalidParameterException')) {
          errorMessage = 'Invalid login credentials format';
        } else if (errorMessage.includes('NetworkError')) {
          errorMessage = 'Network error. Please check your connection';
        }
      }
      
      console.error('Login error:', error);
      
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: errorMessage,
      });
      throw error;
    }
  }, []);

  /**
   * Logout the current user
   */
  const logout = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      await signOut();
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Logout failed';
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      throw error;
    }
  }, []);

  /**
   * Get the current access token
   * Returns null if not authenticated or token is unavailable
   */
  const getAccessToken = useCallback(async (): Promise<string | null> => {
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.accessToken?.toString();
      return token || null;
    } catch (error) {
      console.error('Failed to get access token:', error);
      return null;
    }
  }, []);

  /**
   * Refresh the current session
   * This will automatically refresh the tokens if they are expired
   */
  const refreshSession = useCallback(async (): Promise<void> => {
    try {
      await fetchAuthSession({ forceRefresh: true });
    } catch (error) {
      console.error('Failed to refresh session:', error);
      // If refresh fails, user might need to re-authenticate
      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: 'Session expired. Please login again.',
      });
      throw error;
    }
  }, []);

  /**
   * Complete new password challenge
   */
  const completeNewPassword = useCallback(async (newPassword: string): Promise<void> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await confirmSignIn({ challengeResponse: newPassword });
      
      if (result.isSignedIn) {
        const user = await getCurrentUser();
        setState({
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
        setRequiresNewPassword(false);
      } else {
        throw new Error('Password change was not successful');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Password change failed';
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      throw error;
    }
  }, []);

  /**
   * Clear any authentication errors
   */
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const contextValue: AuthContextType = {
    ...state,
    login,
    logout,
    getAccessToken,
    refreshSession,
    clearError,
    completeNewPassword,
    requiresNewPassword,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

/**
 * Hook to use authentication context
 * Must be used within an AuthProvider
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
