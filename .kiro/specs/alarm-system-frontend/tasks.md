# Implementation Plan: Alarm System Frontend

## Overview

This implementation plan breaks down the React-based alarm system frontend into discrete coding tasks. The application is built using React 19 with TypeScript and Vite, featuring real-time Socket.IO updates, PWA capabilities with VAPID web push notifications, and AWS Cognito authentication. Each task builds incrementally, with testing integrated throughout to validate functionality early.

## Tasks

- [x] 1. Project setup and configuration
  - Initialize React 19 project with TypeScript and Vite
  - Install dependencies: react, react-dom, socket.io-client, clsx, fast-check, @testing-library/react, jest, msw, aws-amplify, react-router-dom
  - Configure TypeScript with strict mode
  - Set up Jest and React Testing Library
  - Create project directory structure (components, hooks, services, styles, contexts, config, types)
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 2. Define core types and data models
  - Create types.ts with Sensor, SensorType, AlarmState, and API response types
  - Define WebSocket event types (SensorUpdateEvent, AlarmUpdateEvent)
  - Define push notification types (PushNotificationPayload, PushSubscriptionData)
  - Define PWA manifest type (WebAppManifest)
  - _Requirements: 1.2, 3.2, 5.2, 5.3, 8.4, 8.5_

- [x] 3. Set up CSS architecture and design system
  - Create variables.css with CSS custom properties (colors, spacing, typography, shadows)
  - Create globals.css with reset styles and base typography
  - Implement responsive breakpoints and mobile-first approach
  - _Requirements: 6.1, 6.2, 6.4, 6.5, 6.6, 6.7, 6.8_

- [ ] 4. Implement API service layer
  - [x] 4.1 Create API service with REST endpoints
    - Implement getHealth(), getSensors(), getAlarmState()
    - Implement armSensor(), disarmSensor(), controlAlarm()
    - Implement getVapidPublicKey(), registerPushSubscription(), unregisterPushSubscription()
    - Implement setTokenProvider(), setUnauthorizedHandler() for auth integration
    - Add error handling with descriptive messages via custom APIError class
    - Add request timeout handling (10 seconds via AbortController)
    - Handle 204/201 no-body responses
    - _Requirements: 1.1, 2.1, 2.2, 3.1, 4.1, 4.2, 4.3, 7.1, 7.3, 8.7, 9.7_
  
  - [ ]* 4.2 Write unit tests for API service
    - Test request formatting and response parsing
    - Test error handling for various HTTP status codes
    - Test timeout scenarios
    - _Requirements: 7.1, 7.3_
  
  - [ ]* 4.3 Write property test for API error handling
    - **Property 12: Error Message Display**
    - **Validates: Requirements 7.1, 7.4**

- [ ] 5. Implement WebSocket service layer
  - [x] 5.1 Create WebSocket service with Socket.IO
    - Implement connect(), disconnect(), on(), off(), isConnected()
    - Implement reconnectNow() for immediate reconnection on app resume
    - Implement setTokenProvider() for Cognito JWT auth in handshake
    - Implement pending handler buffer for handlers registered before connect()
    - Handle connection lifecycle events (connect, disconnect, connect_error)
    - Implement exponential backoff reconnection (max 10 attempts, 1s to 30s)
    - Listen for sensor:update and alarm:update events
    - _Requirements: 5.1, 5.4, 5.5, 5.6_
  
  - [ ]* 5.2 Write unit tests for WebSocket service
    - Test connection establishment and disconnection
    - Test event subscription and unsubscription
    - Test reconnection logic with exponential backoff
    - Test malformed message handling
    - _Requirements: 5.4, 5.5, 5.6_

- [ ] 6. Implement AWS Cognito authentication
  - [x] 6.1 Configure AWS Amplify with Cognito
    - Set up Amplify configuration with Cognito User Pool (region, pool ID, client ID from env vars)
    - Create AuthContext provider with login, logout, getAccessToken, refreshSession, completeNewPassword
    - Handle CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED challenge
    - Implement token refresh via fetchAuthSession
    - _Requirements: 9.1, 9.4, 9.5, 9.10, 9.11_
  
  - [x] 6.2 Create Login component
    - Build login form with email and password fields
    - Handle form submission and validation
    - Display authentication errors
    - Redirect to main app on success
    - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6_
  
  - [x] 6.3 Create ProtectedRoute component
    - Check authentication status
    - Redirect unauthenticated users to login
    - Handle session expiration
    - _Requirements: 9.2, 9.9_
  
  - [x] 6.4 Add authentication to API service
    - Create useAuthSetup hook to inject Cognito token provider into API and WebSocket services
    - Include Cognito access token in all API request headers via Authorization: Bearer
    - Include Cognito JWT in Socket.IO handshake auth
    - Handle 401 responses by triggering logout via unauthorized handler
    - _Requirements: 9.7_
  
  - [ ]* 6.5 Write unit tests for authentication
    - Test login flow with valid and invalid credentials
    - Test token refresh logic
    - Test session expiration handling
    - Test logout functionality
    - _Requirements: 9.4, 9.5, 9.6, 9.8, 9.9, 9.10_

- [x] 7. Checkpoint - Ensure authentication and services work
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement custom hooks
  - [x] 8.1 Create useAlarm hook
    - Fetch initial alarm state on mount
    - Provide activate(), disable(), stop() methods
    - Handle loading and error states
    - Provide updateState() for WebSocket updates
    - _Requirements: 3.1, 3.4, 4.1, 4.2, 4.3, 4.4, 4.5, 5.3_
  
  - [x] 8.2 Create useSensors hook
    - Fetch initial sensor data on mount
    - Provide toggleSensor() method
    - Handle loading and error states
    - Provide updateSensor() and setSensors() for WebSocket updates
    - _Requirements: 1.1, 1.3, 2.1, 2.2, 2.4, 2.5, 5.2_
  
  - [x] 8.3 Create useWebSocket hook
    - Establish WebSocket connection on mount
    - Track connection status
    - Provide subscribe() and unsubscribe() methods with handler tracking via ref
    - Listen for visibilitychange events and call reconnectNow() on app resume
    - Implement automatic reconnection (delegated to WebSocketService)
    - Clean up all tracked handlers and disconnect on unmount
    - _Requirements: 5.1, 5.4, 5.5, 5.6_
  
  - [x] 8.4 Create useNotifications hook
    - Check notification API support
    - Provide requestPermission() method
    - Implement subscribe(): fetch VAPID key from backend, call pushManager.subscribe(), register with backend
    - Implement unsubscribe(): unregister from backend, then unsubscribe locally
    - Provide sendNotification() via service worker registration.showNotification() (required for iOS PWA)
    - Handle permission state changes (poll every 5 seconds)
    - _Requirements: 8.4, 8.5, 8.6, 8.7_
  
  - [x] 8.5 Create useServiceWorker hook
    - Register service worker on mount
    - Detect service worker updates
    - Provide updateServiceWorker() method
    - Handle registration errors
    - _Requirements: 8.1, 8.3_
  
  - [ ]* 8.6 Write unit tests for custom hooks
    - Test useAlarm state management and API calls
    - Test useSensors state management and API calls
    - Test useWebSocket connection lifecycle
    - Test useNotifications permission flow
    - Test useServiceWorker registration
    - _Requirements: 1.1, 3.1, 5.1, 8.6_
  
  - [ ]* 8.7 Write property test for alarm state reactivity
    - **Property 8: Alarm State Reactivity**
    - **Validates: Requirements 3.4, 5.3**
  
  - [ ]* 8.8 Write property test for sensor state reactivity
    - **Property 2: Sensor State Reactivity**
    - **Validates: Requirements 1.3, 5.2**

- [ ] 9. Implement ToggleSwitch component
  - [x] 9.1 Create ToggleSwitch component with iOS styling
    - Build toggle with pill shape and circular knob
    - Implement smooth sliding animation (250ms)
    - Add color transitions (gray to green)
    - Support checked, disabled, and onChange props
    - Add accessibility attributes (role, aria-checked)
    - Create ToggleSwitch.module.css with iOS-style design
    - _Requirements: 6.3, 6.6, 6.8_
  
  - [ ]* 9.2 Write unit tests for ToggleSwitch
    - Test rendering in checked and unchecked states
    - Test onChange callback
    - Test disabled state
    - Test accessibility attributes
    - _Requirements: 6.3_
  
  - [ ]* 9.3 Write property test for toggle state reflection
    - **Property 5: Toggle State Reflection**
    - **Validates: Requirements 2.3, 2.4**

- [ ] 10. Implement SensorCard component
  - [x] 10.1 Create SensorCard component
    - Display sensor type, ID, and state information
    - Integrate ToggleSwitch for arm/disarm control
    - Show loading state during operations
    - Apply armed styling when sensor is armed
    - Create SensorCard.module.css with card styling
    - _Requirements: 1.2, 2.3, 2.6, 6.4, 6.5, 6.8_
  
  - [ ]* 10.2 Write unit tests for SensorCard
    - Test rendering with different sensor types
    - Test toggle interaction
    - Test loading state
    - Test armed state styling
    - _Requirements: 1.2, 2.3, 2.6_
  
  - [ ]* 10.3 Write property test for sensor display completeness
    - **Property 1: Sensor Display Completeness**
    - **Validates: Requirements 1.2**
  
  - [ ]* 10.4 Write property test for toggle action correctness
    - **Property 4: Toggle Action Correctness**
    - **Validates: Requirements 2.1, 2.2**

- [ ] 11. Implement SensorList component
  - [x] 11.1 Create SensorList component
    - Render sensors in responsive grid layout
    - Group sensors by type
    - Pass toggle handler to SensorCard components
    - Handle empty sensor list
    - Create SensorList.module.css with grid layout
    - _Requirements: 1.2, 1.4, 6.4, 6.5_
  
  - [ ]* 11.2 Write unit tests for SensorList
    - Test rendering with multiple sensors
    - Test grouping by sensor type
    - Test empty state
    - Test responsive grid layout
    - _Requirements: 1.2, 1.4_
  
  - [ ]* 11.3 Write property test for sensor type grouping
    - **Property 3: Sensor Type Grouping**
    - **Validates: Requirements 1.4**

- [ ] 12. Implement AlarmControl component
  - [x] 12.1 Create AlarmControl component
    - Display current alarm state prominently
    - Render activate, disable, and stop buttons
    - Apply distinct styling for ALARM, ACTIVE, INACTIVE states
    - Show loading state during operations
    - Disable buttons during operations
    - Add visual indicators (color, animation) for ALARM state
    - Create AlarmControl.module.css with state-specific styling
    - _Requirements: 3.2, 3.3, 3.5, 4.1, 4.2, 4.3, 4.6, 6.4, 6.5, 6.8_
  
  - [ ]* 12.2 Write unit tests for AlarmControl
    - Test rendering in different alarm states
    - Test button click handlers
    - Test loading state
    - Test button disabled state during operations
    - _Requirements: 3.2, 3.5, 4.1, 4.2, 4.3, 4.6_
  
  - [ ]* 12.3 Write property test for alarm state display
    - **Property 7: Alarm State Display**
    - **Validates: Requirements 3.2, 3.5**
  
  - [ ]* 12.4 Write property test for operation debouncing
    - **Property 6: Operation Debouncing**
    - **Validates: Requirements 2.6, 4.6**

- [ ] 13. Implement notification components
  - [x] 13.1 Create ErrorNotification component
    - Display error messages with context
    - Support auto-dismiss after 5 seconds
    - Support manual dismissal
    - Stack multiple errors
    - Create ErrorNotification.module.css
    - _Requirements: 7.1, 7.4, 7.5_
  
  - [x] 13.2 Create NotificationPermissionPrompt component
    - Display permission request UI
    - Handle user response (grant, deny, dismiss)
    - Store permission preference
    - Show only once per session unless dismissed
    - Create NotificationPermissionPrompt.module.css
    - _Requirements: 8.6_
  
  - [ ]* 13.3 Write unit tests for notification components
    - Test ErrorNotification rendering and dismissal
    - Test auto-dismiss timeout
    - Test NotificationPermissionPrompt user interactions
    - _Requirements: 7.1, 7.5, 8.6_
  
  - [ ]* 13.4 Write property test for error message display
    - **Property 12: Error Message Display**
    - **Validates: Requirements 7.1, 7.4**
  
  - [ ]* 13.5 Write property test for error message lifecycle
    - **Property 14: Error Message Lifecycle**
    - **Validates: Requirements 7.5**

- [ ] 14. Implement ConnectionStatus component
  - [x] 14.1 Create ConnectionStatus component
    - Display connection status indicator
    - Show "Reconnecting..." during reconnection attempts
    - Hide when connected
    - Create ConnectionStatus.module.css
    - _Requirements: 5.5_
  
  - [ ]* 14.2 Write unit tests for ConnectionStatus
    - Test visibility when disconnected
    - Test hidden state when connected
    - Test reconnecting message
    - _Requirements: 5.5_
  
  - [ ]* 14.3 Write property test for connection status visibility
    - **Property 9: Connection Status Visibility**
    - **Validates: Requirements 5.5**

- [x] 15. Checkpoint - Ensure all components render correctly
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 16. Implement service worker for PWA
  - [x] 16.1 Create service worker with caching and push support
    - Implement cache-first strategy for static assets
    - Implement network-first strategy for API calls with cache fallback
    - Cache app shell for offline functionality
    - Listen for push events and display notifications
    - Handle notification click events
    - _Requirements: 8.1, 8.3, 8.4, 8.5, 8.8_
  
  - [x] 16.2 Create web app manifest
    - Define app name, short_name, description
    - Specify icons for various sizes (192x192, 512x512)
    - Set display mode to "standalone"
    - Configure theme and background colors
    - _Requirements: 8.1, 8.2_
  
  - [ ]* 16.3 Write unit tests for service worker
    - Test caching strategies
    - Test push event handling
    - Test notification click handling
    - Test offline functionality
    - _Requirements: 8.3, 8.4, 8.5, 8.8_
  
  - [ ]* 16.4 Write property test for alarm state push notifications
    - **Property 15: Alarm State Push Notifications**
    - **Validates: Requirements 8.4**
  
  - [ ]* 16.5 Write property test for critical sensor push notifications
    - **Property 16: Critical Sensor Push Notifications**
    - **Validates: Requirements 8.5**
  
  - [ ]* 16.6 Write property test for offline data display
    - **Property 17: Offline Data Display**
    - **Validates: Requirements 8.8**

- [ ] 17. Implement main App component
  - [x] 17.1 Create App component with state orchestration
    - Initialize useAlarm, useSensors, useWebSocket, useNotifications, useServiceWorker, useAuthSetup hooks
    - Fetch initial data on mount
    - Subscribe to WebSocket events (sensor:update, alarm:update)
    - Handle WebSocket reconnection and state refresh (fetch fresh data on reconnect)
    - Auto-subscribe to push notifications when permission already granted
    - Manage error state and display
    - Render ConnectionStatus, ErrorNotificationContainer, NotificationPermissionPrompt, AlarmControl, SensorList
    - Create App.module.css with layout styling
    - _Requirements: 1.1, 1.3, 1.5, 3.1, 3.4, 5.1, 5.2, 5.3, 5.6, 7.1, 7.3, 8.6, 8.9_
  
  - [ ]* 17.2 Write integration tests for App component
    - Test initial data loading
    - Test WebSocket event handling
    - Test error display
    - Test component interactions
    - _Requirements: 1.1, 3.1, 5.1, 5.2, 5.3_
  
  - [ ]* 17.3 Write property test for success feedback
    - **Property 13: Success Feedback**
    - **Validates: Requirements 7.2**

- [ ] 18. Implement routing and authentication flow
  - [x] 18.1 Set up React Router with protected routes
    - Create BrowserRouter configuration in main.tsx
    - /login route → Login component (public)
    - / route → ProtectedRoute wrapping App (requires auth)
    - Catch-all route → redirect to /
    - Handle authentication redirects
    - _Requirements: 9.2, 9.5, 9.9_
  
  - [x] 18.2 Create main entry point (main.tsx)
    - Configure AWS Amplify
    - Render App with BrowserRouter, AuthProvider, and Routes
    - Register service worker (production only, or when VITE_SW_ENABLED)
    - Periodic service worker update check (every hour)
    - _Requirements: 8.3, 9.1, 10.1_
  
  - [ ]* 18.3 Write integration tests for authentication flow
    - Test unauthenticated redirect to login
    - Test successful login redirect to app
    - Test logout flow
    - Test session expiration
    - _Requirements: 9.2, 9.5, 9.8, 9.9_

- [ ] 19. Implement responsive design and CSS polish
  - [x] 19.1 Add responsive breakpoints and mobile styles
    - Implement mobile-first responsive layout
    - Test on various viewport sizes (320px to 2560px)
    - Ensure no horizontal scrolling or overflow
    - _Requirements: 6.4, 6.5_
  
  - [x] 19.2 Add transitions and animations
    - Add hover and active state transitions to all interactive elements
    - Add smooth animations for state changes
    - Implement ALARM state animation (pulse, shake, or glow)
    - _Requirements: 6.6, 6.8_
  
  - [ ]* 19.3 Write property test for responsive layout adaptation
    - **Property 10: Responsive Layout Adaptation**
    - **Validates: Requirements 6.4**
  
  - [ ]* 19.4 Write property test for interactive element transitions
    - **Property 11: Interactive Element Transitions**
    - **Validates: Requirements 6.7**

- [ ] 20. Final integration and end-to-end testing
  - [x] 20.1 Test complete user flows
    - Test login → view sensors → toggle sensor → logout flow
    - Test alarm activation and deactivation
    - Test WebSocket reconnection and state sync
    - Test offline mode and cached data
    - Test push notification delivery
    - _Requirements: 1.1, 2.1, 2.2, 4.1, 4.2, 5.4, 5.6, 8.4, 8.8, 9.2, 9.5, 9.8_
  
  - [x] 20.2 Test error scenarios
    - Test API unavailable on load
    - Test network timeout
    - Test malformed API responses
    - Test WebSocket disconnection during operation
    - Test rapid successive toggle actions
    - Test notification permission denied
    - _Requirements: 1.5, 2.5, 4.5, 5.4, 7.1, 7.3_
  
  - [x] 20.3 Run full property test suite with increased iterations
    - Run all property tests with 1000 iterations
    - Verify no flaky tests
    - Ensure >80% code coverage
    - _Requirements: All testable requirements_

- [x] 21. Final checkpoint - Ensure all tests pass and app is ready
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties across many inputs
- Unit tests validate specific examples, edge cases, and error conditions
- Authentication is implemented early to secure all subsequent API calls
- Service worker and PWA features are implemented after core functionality
- The implementation follows a bottom-up approach: services → hooks → components → integration
