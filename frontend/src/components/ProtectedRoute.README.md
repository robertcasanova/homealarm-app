# ProtectedRoute Component

The `ProtectedRoute` component provides authentication protection for routes in the alarm system frontend application.

## Features

- **Authentication Check**: Verifies user authentication status before rendering protected content
- **Loading State**: Shows a loading spinner while checking authentication
- **Session Expiration Handling**: Detects and handles expired sessions
- **Redirect to Login**: Redirects unauthenticated users to login (or shows fallback)
- **Custom Fallback**: Supports custom fallback UI for unauthenticated users

## Requirements

Validates requirements:
- **9.2**: Redirect unauthenticated users to login page
- **9.9**: Handle session expiration

## Usage

### Basic Usage

Wrap any component that requires authentication:

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';
import { Dashboard } from './components/Dashboard';

function App() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
```

### With Custom Fallback

Provide a custom login component as fallback:

```tsx
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';

function App() {
  return (
    <ProtectedRoute fallback={<Login />}>
      <Dashboard />
    </ProtectedRoute>
  );
}
```

### With React Router (Future Integration)

When React Router is added, the component can be integrated like this:

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
```

## Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `children` | `React.ReactNode` | Yes | The protected content to render when authenticated |
| `fallback` | `React.ReactNode` | No | Custom UI to show when not authenticated (defaults to built-in login prompt) |

## Behavior

### Loading State
- Shows a centered loading spinner with "Loading..." text
- Displayed while `isLoading` is `true` from `useAuth()`

### Unauthenticated State
- If `fallback` prop is provided, renders the fallback component
- Otherwise, shows a default "Authentication Required" message
- Displays any authentication errors from the auth context

### Authenticated State
- Renders the protected `children` content
- User can access the protected features

### Session Expiration
- Detects session expiration errors from the auth context
- Logs a warning to the console
- Shows the error message to the user
- In a full router setup, would redirect to `/login`

## Styling

The component uses inline styles with CSS variables from the design system:

- Colors: `--color-primary`, `--color-surface`, `--color-text-*`, `--color-danger`
- Spacing: `--space-sm`, `--space-md`, `--space-lg`, `--space-xl`
- Border radius: `--radius-sm`, `--radius-md`
- Shadows: `--shadow-sm`, `--shadow-md`
- Font sizes: `--font-size-sm`

The loading spinner uses a CSS animation (`spin`) defined in `globals.css`.

## Testing

The component includes comprehensive unit tests covering:

- Loading state display
- Unauthenticated state with default and custom fallback
- Authenticated state rendering
- Error message display
- Session expiration handling
- Multiple children rendering

Run tests with:

```bash
npm test -- ProtectedRoute.test.tsx
```

## Dependencies

- `react`: For component structure
- `useAuth` hook from `contexts/AuthContext`: For authentication state

## Future Enhancements

When React Router is integrated (task 18.1):
- Add automatic redirect to `/login` for unauthenticated users
- Add redirect back to original route after successful login
- Support for nested protected routes
- Route-based session expiration handling
