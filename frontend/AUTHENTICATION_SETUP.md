# AWS Cognito Authentication Setup

This document describes the AWS Cognito authentication implementation for the Alarm System Frontend.

## Overview

Task 6.1 has been completed, implementing AWS Amplify with Cognito for user authentication. The implementation includes:

- Amplify configuration with Cognito User Pool
- Authentication context provider for state management
- Login, logout, and token refresh functions
- Integration with the API service for authenticated requests

## Files Created

### Configuration
- `frontend/src/config/amplify.ts` - AWS Amplify configuration with Cognito settings
- `frontend/.env.example` - Example environment variables for Cognito configuration

### Authentication Context
- `frontend/src/contexts/AuthContext.tsx` - React context for authentication state management
- `frontend/src/contexts/README.md` - Documentation for using the authentication context

### Hooks
- `frontend/src/hooks/useAuthSetup.ts` - Hook to integrate authentication with API service

### Documentation
- `frontend/AUTHENTICATION_SETUP.md` - This file

## Files Modified

- `frontend/src/services/api.ts` - Added token provider support for authenticated requests
- `frontend/src/main.tsx` - Added Amplify configuration and AuthProvider wrapper
- `frontend/src/App.tsx` - Added authentication status display and useAuthSetup hook
- `frontend/src/services/__tests__/api.test.ts` - Fixed global.fetch mock for TypeScript

## Environment Variables Required

Create a `.env` file in the `frontend` directory with the following variables:

```env
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=us-east-1_XXXXXXXXX
VITE_COGNITO_USER_POOL_CLIENT_ID=XXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_API_BASE_URL=http://localhost:3000
```

## How It Works

### 1. Amplify Configuration
The `configureAmplify()` function in `config/amplify.ts` sets up AWS Amplify with Cognito settings from environment variables.

### 2. Authentication Context
The `AuthProvider` component wraps the entire app and provides:
- `user` - Current authenticated user
- `isAuthenticated` - Boolean authentication status
- `isLoading` - Loading state during auth operations
- `error` - Error messages from failed operations
- `login(email, password)` - Login function
- `logout()` - Logout function
- `getAccessToken()` - Get current access token
- `refreshSession()` - Refresh authentication session
- `clearError()` - Clear error messages

### 3. API Integration
The API service automatically includes authentication tokens in all requests:
- The `setTokenProvider()` function is called with the `getAccessToken` method
- All API requests include the `Authorization: Bearer <token>` header
- Tokens are automatically refreshed when needed

### 4. Usage in Components
Components can access authentication state using the `useAuth()` hook:

```typescript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();
  
  // Use authentication state and methods
}
```

## Next Steps

The following tasks remain to complete the authentication implementation:

- **Task 6.2**: Create Login component with email/password form
- **Task 6.3**: Create ProtectedRoute component for route protection
- **Task 6.4**: Add authentication to API service (already completed in this task)
- **Task 6.5**: Write unit tests for authentication

## Testing

The build has been verified to work correctly:
```bash
cd frontend
npm run build
```

To run tests:
```bash
cd frontend
npm test
```

## Requirements Validated

This implementation satisfies the following requirements:

- **Requirement 9.1**: Frontend integrates with AWS Cognito for user authentication
- **Requirement 9.4**: User can submit valid credentials and authenticate with Cognito
- **Requirement 9.5**: Authentication succeeds and session is stored
- **Requirement 9.10**: Frontend supports Cognito token refresh to maintain sessions

## Notes

- The authentication context automatically checks for existing sessions on mount
- Tokens are stored securely by AWS Amplify in browser storage
- The API service will automatically include tokens in all requests once configured
- Session refresh is handled automatically by Amplify
- The Login component (task 6.2) will provide the UI for users to authenticate
