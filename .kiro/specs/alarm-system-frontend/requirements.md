# Requirements Document

## Introduction

This document specifies the requirements for a React-based frontend application that interfaces with an existing Home Assistant alarm system backend API. The frontend will provide users with a visual interface to monitor sensors, control the alarm system, and view real-time system status. The backend is a Node.js + Express + Socket.IO server that manages sensor state, alarm logic, Home Assistant integration, and web push notifications.

## Glossary

- **Frontend**: The React 19 PWA that provides the user interface
- **Backend_API**: The Express REST + Socket.IO API (configurable via `VITE_API_BASE_URL` env var)
- **Sensor**: A device that monitors environmental conditions (presence, temperature, contact, siren, opening, light, switch)
- **Alarm_System**: The overall security system that can be in ALARM, ACTIVE, or INACTIVE state
- **Alarm_State**: The current operational mode of the alarm system (ALARM=ringing, ACTIVE=armed, INACTIVE=disabled)
- **Sensor_State**: The current status of an individual sensor (armed/disarmed and its readings)
- **VAPID**: Voluntary Application Server Identification — the key pair used for Web Push authentication
- **Cognito**: AWS Cognito User Pool used for user authentication and JWT token issuance

## Requirements

### Requirement 1: Display Sensor Information

**User Story:** As a user, I want to view all sensors and their current states, so that I can monitor my home security system at a glance.

#### Acceptance Criteria

1. WHEN the Frontend loads, THE Frontend SHALL fetch sensor data from the Backend_API
2. WHEN sensor data is received, THE Frontend SHALL display each sensor with its type, identifier, and current state
3. WHEN a sensor's state changes, THE Frontend SHALL update the display to reflect the new state
4. THE Frontend SHALL group or organize sensors by type for easier navigation
5. WHEN the Backend_API is unavailable, THE Frontend SHALL display an appropriate error message

### Requirement 2: Control Individual Sensors

**User Story:** As a user, I want to arm and disarm individual sensors using toggle buttons, so that I can easily customize which parts of my security system are active.

#### Acceptance Criteria

1. WHEN a user toggles a sensor from disarmed to armed, THE Frontend SHALL send a PUT request to /sensors/{id}/arm
2. WHEN a user toggles a sensor from armed to disarmed, THE Frontend SHALL send a PUT request to /sensors/{id}/disarm
3. THE Frontend SHALL display each sensor with a toggle button that reflects its current armed/disarmed state
4. WHEN a toggle request succeeds, THE Frontend SHALL update the sensor's displayed state
5. WHEN a toggle request fails, THE Frontend SHALL display an error message and revert the toggle to its previous state
6. WHILE a sensor operation is in progress, THE Frontend SHALL disable the toggle button to prevent duplicate requests

### Requirement 3: Display Alarm System State

**User Story:** As a user, I want to see the current alarm state prominently displayed, so that I immediately know if my system is armed, disarmed, or alarming.

#### Acceptance Criteria

1. WHEN the Frontend loads, THE Frontend SHALL fetch the current alarm state from the Backend_API
2. THE Frontend SHALL display the alarm state (ALARM, ACTIVE, INACTIVE) in a prominent location
3. WHEN the alarm state is ALARM, THE Frontend SHALL use visual indicators (color, animation) to draw attention
4. WHEN the alarm state changes, THE Frontend SHALL update the display immediately
5. THE Frontend SHALL use distinct visual styling for each alarm state (ALARM, ACTIVE, INACTIVE)

### Requirement 4: Control Alarm System

**User Story:** As a user, I want to activate, disable, or stop the alarm system, so that I can control my home security.

#### Acceptance Criteria

1. WHEN a user clicks activate, THE Frontend SHALL send a PUT request to /alarm/activate
2. WHEN a user clicks disable, THE Frontend SHALL send a PUT request to /alarm/disable
3. WHEN a user clicks stop, THE Frontend SHALL send a PUT request to /alarm/stop
4. WHEN an alarm control request succeeds, THE Frontend SHALL update the displayed alarm state
5. WHEN an alarm control request fails, THE Frontend SHALL display an error message
6. WHILE an alarm operation is in progress, THE Frontend SHALL disable alarm control buttons

### Requirement 5: Real-Time Sensor Updates

**User Story:** As a user, I want the frontend to automatically update when sensor states change, so that I always see current information without manual refreshing.

#### Acceptance Criteria

1. WHEN the Frontend initializes, THE Frontend SHALL establish a WebSocket connection to the Backend_API
2. WHEN a sensor state changes on the backend, THE Frontend SHALL receive an update via WebSocket and update the display
3. WHEN the alarm state changes on the backend, THE Frontend SHALL receive an update via WebSocket and update the display
4. IF the WebSocket connection is lost, THEN THE Frontend SHALL attempt to reconnect automatically with exponential backoff (1s to 30s, max 10 attempts)
5. WHILE the WebSocket is disconnected, THE Frontend SHALL display a connection status indicator
6. WHEN the WebSocket reconnects, THE Frontend SHALL fetch the current state to ensure data consistency
7. WHEN the app returns from background (visibilitychange → visible), THE Frontend SHALL immediately attempt WebSocket reconnection, bypassing the backoff timer

### Requirement 6: Styling and User Interface

**User Story:** As a user, I want a clean, minimalist interface with Apple-inspired design, so that I can easily understand and control my alarm system with an elegant experience.

#### Acceptance Criteria

1. THE Frontend SHALL use CSS Modules with clsx for component styling
2. THE Frontend SHALL use CSS variables for theming (colors, spacing, typography)
3. THE Frontend SHALL implement iOS-style toggle switches for sensor arm/disarm controls
4. THE Frontend SHALL use a minimalist design aesthetic with clean lines, ample whitespace, and subtle shadows
5. THE Frontend SHALL provide a responsive layout that works on different screen sizes
6. THE Frontend SHALL use a refined color palette with smooth transitions and animations
7. THE Frontend SHALL use clear visual hierarchy with typography and spacing inspired by Apple's design language
8. THE Frontend SHALL ensure all interactive elements have smooth hover and active state transitions

### Requirement 7: Error Handling and User Feedback

**User Story:** As a user, I want clear feedback when operations succeed or fail, so that I understand what's happening with my system.

#### Acceptance Criteria

1. WHEN any API request fails, THE Frontend SHALL display a user-friendly error message
2. WHEN an operation succeeds, THE Frontend SHALL provide visual confirmation
3. IF the Backend_API is unreachable, THEN THE Frontend SHALL display a connection error message
4. WHEN displaying errors, THE Frontend SHALL include enough context for the user to understand what went wrong
5. THE Frontend SHALL clear error messages when the user takes a new action or after a timeout

### Requirement 8: Progressive Web App and Push Notifications

**User Story:** As a user, I want to install the alarm system as a web app on my desktop or iPhone and receive push notifications, so that I can be alerted about alarm events even when the app is not open.

#### Acceptance Criteria

1. THE Frontend SHALL be a Progressive Web App (PWA) that can be installed on desktop and mobile devices
2. THE Frontend SHALL include a web app manifest with appropriate icons, name, and theme colors
3. THE Frontend SHALL implement a service worker for offline functionality and push notification support
4. WHEN the alarm state changes to ALARM, THE Backend SHALL send a web push notification to all registered subscribers via VAPID
5. WHEN a critical sensor event occurs, THE Frontend SHALL send a local notification via the service worker (using `registration.showNotification()` for iOS PWA compatibility)
6. THE Frontend SHALL request notification permissions from the user on first launch
7. WHEN the user grants notification permissions, THE Frontend SHALL fetch the VAPID public key from the backend, subscribe via `pushManager.subscribe()`, and register the subscription with the backend via `POST /api/push/subscribe`
8. THE Frontend SHALL work offline and display cached data when no network connection is available
9. WHEN the app loads and notification permission is already granted, THE Frontend SHALL auto-subscribe to push notifications to ensure the backend always has a valid subscription
10. THE Frontend SHALL detect iOS Safari not in standalone mode and prompt the user to "Add to Home Screen" for full PWA push notification support

### Requirement 9: Authentication and Authorization

**User Story:** As a user, I want to securely authenticate using AWS Cognito, so that only authorized users can access and control the alarm system.

#### Acceptance Criteria

1. THE Frontend SHALL integrate with AWS Cognito for user authentication via AWS Amplify
2. WHEN a user visits the application, THE Frontend SHALL redirect unauthenticated users to a login page
3. THE Frontend SHALL provide a login form with email and password fields
4. WHEN a user submits valid credentials, THE Frontend SHALL authenticate with Cognito and store the session
5. WHEN authentication succeeds, THE Frontend SHALL redirect the user to the main application
6. WHEN authentication fails, THE Frontend SHALL display an appropriate error message
7. THE Frontend SHALL include the Cognito access token in all API requests to the Backend_API and in Socket.IO handshake auth
8. THE Frontend SHALL provide a logout button that clears the session and redirects to login
9. WHEN a user's session expires, THE Frontend SHALL redirect to the login page
10. THE Frontend SHALL support Cognito token refresh to maintain sessions
11. WHEN Cognito requires a new password (CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED challenge), THE Frontend SHALL display a password change form and complete the challenge via `confirmSignIn`

### Requirement 10: React Application Structure

**User Story:** As a developer, I want a well-structured React application, so that the code is maintainable and extensible.

#### Acceptance Criteria

1. THE Frontend SHALL be built using React with functional components
2. THE Frontend SHALL use React hooks for state management
3. THE Frontend SHALL separate API communication logic into dedicated service modules
4. THE Frontend SHALL organize components into logical, reusable units
5. THE Frontend SHALL follow React best practices for component composition and data flow
