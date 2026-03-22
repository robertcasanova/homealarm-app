# ProtectedRoute Component - Usage Guide

The `ProtectedRoute` component has been successfully implemented for task 6.3.

## What Was Implemented

✅ **ProtectedRoute Component** (`src/components/ProtectedRoute.tsx`)
- Checks authentication status using the `useAuth` hook
- Shows loading spinner while checking authentication
- Redirects unauthenticated users (shows login prompt or custom fallback)
- Handles session expiration with error detection
- Renders protected content only when authenticated

✅ **Comprehensive Unit Tests** (`src/components/__tests__/ProtectedRoute.test.tsx`)
- 8 test cases covering all scenarios
- All tests passing ✓

✅ **Documentation** (`src/components/ProtectedRoute.README.md`)
- Complete usage guide
- Props documentation
- Integration examples

## Current Integration

The component is ready to use but not yet integrated into the main App. This is intentional because:

1. **Task 6.2** (Login component) is already implemented
2. **Task 18.1** will set up React Router with protected routes
3. The current App.tsx shows authentication status for development

## How to Use Now

### Option 1: Wrap the entire App

In `src/main.tsx`, you can wrap the App with ProtectedRoute:

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './components/Login';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <ProtectedRoute fallback={<Login />}>
        <App />
      </ProtectedRoute>
    </AuthProvider>
  </StrictMode>,
)
```

### Option 2: Protect specific sections

In `src/App.tsx`, wrap specific sections:

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <div className="container">
      <h1>Alarm System</h1>
      
      <ProtectedRoute>
        {/* Only authenticated users see this */}
        <AlarmControl />
        <SensorList />
      </ProtectedRoute>
    </div>
  );
}
```

## Features Implemented

### ✅ Authentication Check (Requirement 9.2)
- Verifies user is authenticated before showing content
- Redirects unauthenticated users to login prompt

### ✅ Session Expiration Handling (Requirement 9.9)
- Detects session expiration errors
- Shows appropriate error message
- Logs warning for debugging
- Ready for redirect integration with React Router

### ✅ Loading State
- Shows spinner while checking authentication
- Prevents flash of unauthenticated content

### ✅ Custom Fallback Support
- Accepts custom login component via `fallback` prop
- Falls back to default login prompt if not provided

## Testing

All tests pass successfully:

```bash
npm test -- ProtectedRoute
```

**Test Results:**
- ✓ Loading state display
- ✓ Unauthenticated state with default message
- ✓ Error message display
- ✓ Custom fallback rendering
- ✓ Authenticated content rendering
- ✓ Multiple children support
- ✓ Session expiration warning
- ✓ Session expiration error display

## Next Steps

The ProtectedRoute component is complete and ready for integration:

1. **Task 6.4**: Add authentication to API service (add tokens to requests)
2. **Task 18.1**: Set up React Router with protected routes
3. **Full Integration**: Use ProtectedRoute with React Router for complete authentication flow

## Technical Details

**Dependencies:**
- `useAuth` hook from `contexts/AuthContext`
- CSS variables from design system
- Spin animation from `globals.css`

**Props:**
- `children`: React.ReactNode (required) - Protected content
- `fallback`: React.ReactNode (optional) - Custom login UI

**States Handled:**
- Loading: Shows spinner
- Unauthenticated: Shows login prompt or fallback
- Authenticated: Renders children
- Session expired: Shows error and logs warning
