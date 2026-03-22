# Authentication Context

This directory contains the authentication context and provider for AWS Cognito integration.

## Overview

The authentication system uses AWS Amplify with Cognito to provide secure user authentication. The `AuthContext` manages the authentication state and provides methods for login, logout, and token management.

## Setup

### 1. Configure Environment Variables

Create a `.env` file in the frontend directory with your Cognito configuration:

```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
VITE_COGNITO_USER_POOL_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_API_BASE_URL=http://localhost:3000
```

### 2. AWS Cognito Setup

Ensure your AWS Cognito User Pool is configured with:
- Email as the username attribute
- Password requirements (min 8 chars, uppercase, lowercase, numbers, special chars)
- An app client with no client secret (for public web apps)

### 3. Integration

The authentication is automatically configured in `main.tsx`:

```typescript
import { configureAmplify } from './config/amplify'
import { AuthProvider } from './contexts/AuthContext'

configureAmplify();

<AuthProvider>
  <App />
</AuthProvider>
```

## Usage

### Using the Auth Hook

```typescript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { 
    user, 
    isAuthenticated, 
    isLoading, 
    error,
    login, 
    logout,
    getAccessToken,
    refreshSession,
    clearError
  } = useAuth();

  // Login
  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password');
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Get access token for API calls
  const makeAuthenticatedRequest = async () => {
    const token = await getAccessToken();
    // Use token in API request
  };

  return (
    <div>
      {isLoading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {isAuthenticated ? (
        <button onClick={handleLogout}>Logout</button>
      ) : (
        <button onClick={handleLogin}>Login</button>
      )}
    </div>
  );
}
```

### API Integration

The API service automatically includes authentication tokens in all requests. Set up the token provider in your app:

```typescript
import { useAuthSetup } from '../hooks/useAuthSetup';

function App() {
  useAuthSetup(); // Call once at app root
  
  // Rest of your app
}
```

## Authentication Flow

1. **Initial Load**: The `AuthProvider` checks if a user is already authenticated
2. **Login**: User provides email and password, Cognito validates and returns tokens
3. **Token Storage**: Amplify automatically stores tokens securely
4. **API Requests**: The API service includes the access token in the Authorization header
5. **Token Refresh**: Tokens are automatically refreshed when they expire
6. **Logout**: Clears all tokens and resets authentication state

## State Management

The authentication context maintains the following state:

- `user`: Current authenticated user object (or null)
- `isAuthenticated`: Boolean indicating if user is logged in
- `isLoading`: Boolean indicating if auth operation is in progress
- `error`: Error message from last failed operation (or null)

## Methods

- `login(email, password)`: Authenticate user with Cognito
- `logout()`: Sign out the current user
- `getAccessToken()`: Get the current access token for API calls
- `refreshSession()`: Force refresh the authentication session
- `clearError()`: Clear any authentication errors

## Error Handling

Authentication errors are stored in the context state and can be displayed to users. Common errors include:

- Invalid credentials
- User not found
- Network errors
- Session expired

Always wrap auth operations in try-catch blocks and handle errors appropriately.

## Security Notes

- Never commit `.env` files with real credentials
- Access tokens are automatically included in API requests
- Tokens are stored securely by AWS Amplify
- Sessions automatically refresh before expiration
- Always use HTTPS in production
