# Design Document: Alarm System Frontend

## Overview

The Alarm System Frontend is a React 19 PWA (Progressive Web App) that provides a real-time interface for monitoring and controlling a Home Assistant alarm system. The application communicates with an Express + Socket.IO backend via REST endpoints and WebSocket connections to provide immediate updates when sensor or alarm states change. Authentication is handled by AWS Cognito, and push notifications are delivered via the Web Push protocol (VAPID).

The frontend architecture follows React best practices with functional components, custom hooks for state management, and a service layer for API communication. The design emphasizes a minimalist, Apple-inspired aesthetic with iOS-style toggle switches and smooth animations.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React 19 Application                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Presentation Layer                       │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐   │  │
│  │  │   App    │  │  Alarm   │  │  SensorList      │   │  │
│  │  │Component │  │ Control  │  │  Component       │   │  │
│  │  └──────────┘  └──────────┘  └──────────────────┘   │  │
│  │       │              │               │               │  │
│  │       └──────────────┴───────────────┘               │  │
│  │                      │                                │  │
│  └──────────────────────┼────────────────────────────────┘  │
│                         │                                    │
│  ┌──────────────────────┼────────────────────────────────┐  │
│  │              Auth Layer                               │  │
│  │  ┌──────────────────────────────────────────────┐    │  │
│  │  │  AuthContext (Cognito) + ProtectedRoute       │    │  │
│  │  │  useAuthSetup → token injection into API/WS   │    │  │
│  │  └──────────────────────────────────────────────┘    │  │
│  └──────────────────────┼────────────────────────────────┘  │
│                         │                                    │
│  ┌──────────────────────┼────────────────────────────────┐  │
│  │              State Management Layer                   │  │
│  │  ┌──────────────────────────────────────────────┐    │  │
│  │  │  Custom Hooks (useAlarm, useSensors,         │    │  │
│  │  │  useWebSocket, useNotifications,             │    │  │
│  │  │  useServiceWorker, useAuthSetup)             │    │  │
│  │  └──────────────────────────────────────────────┘    │  │
│  └──────────────────────┼────────────────────────────────┘  │
│                         │                                    │
│  ┌──────────────────────┼────────────────────────────────┐  │
│  │              Service Layer                            │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────┐ │  │
│  │  │ API Service  │  │   WebSocket  │  │   Types    │ │  │
│  │  │ (+ auth)     │  │   Service    │  │            │ │  │
│  │  └──────────────┘  └──────────────┘  └────────────┘ │  │
│  └──────────────────────┼────────────────────────────────┘  │
└─────────────────────────┼──────────────────────────────────┘
                          │
                          ▼
              ┌───────────────────────┐
              │   Backend API         │
              │  (VITE_API_BASE_URL)  │
              │                       │
              │  REST + Socket.IO     │
              │  + Web Push (VAPID)   │
              └───────────────────────┘
```

### Technology Stack

- **React 19**: UI framework with functional components and hooks
- **TypeScript**: Type safety and better developer experience
- **Vite**: Build tool and dev server
- **Socket.IO Client**: WebSocket communication for real-time updates
- **CSS Modules**: Scoped component styling
- **clsx**: Utility for conditional CSS class composition
- **CSS Variables**: Theming and design tokens
- **Fetch API**: HTTP requests to REST endpoints
- **AWS Amplify**: Cognito authentication integration
- **React Router**: Client-side routing with protected routes
- **Service Worker**: PWA support, offline functionality, and push notifications
- **Web Push API + VAPID**: Push notification delivery (backend sends via `web-push` library)
- **IndexedDB**: Client-side storage for offline data caching

### Communication Patterns

1. **Initial Load**: REST API calls to fetch current state (with Cognito JWT in Authorization header)
2. **Real-Time Updates**: Socket.IO events for state changes (with JWT in handshake auth)
3. **User Actions**: REST API calls with optimistic UI updates
4. **Error Recovery**: Automatic reconnection with exponential backoff, plus immediate reconnect on `visibilitychange` (app resume from background)
5. **Push Notifications**: Backend sends VAPID web push to all registered subscribers on alarm trigger; service worker displays notification
6. **Offline Mode**: Service worker serves cached data when offline
7. **Authentication**: Cognito login → JWT tokens → injected into API and WebSocket via `useAuthSetup` hook

## Components and Interfaces

### Component Hierarchy

```
BrowserRouter
├── /login → Login
└── / → ProtectedRoute
         └── App
             ├── ConnectionStatus
             ├── ErrorNotificationContainer
             ├── NotificationPermissionPrompt
             ├── Header
             ├── AlarmControl
             └── SensorList
                 └── SensorCard (multiple)
                     └── ToggleSwitch
```

### Core Components

#### App Component
**Purpose**: Root component that orchestrates the application

**State**:
- Sensors array
- Alarm state
- WebSocket connection status
- Error messages

**Responsibilities**:
- Initialize WebSocket connection
- Fetch initial data
- Manage global state
- Handle error display

#### AlarmControl Component
**Purpose**: Display and control the alarm system state

**Props**:
```typescript
interface AlarmControlProps {
  alarmState: 'ALARM' | 'ACTIVE' | 'INACTIVE';
  onActivate: () => Promise<void>;
  onDisable: () => Promise<void>;
  onStop: () => Promise<void>;
  isLoading: boolean;
}
```

**Responsibilities**:
- Display current alarm state with visual indicators
- Provide buttons for alarm actions
- Show loading states during operations
- Apply distinct styling for each alarm state

#### SensorList Component
**Purpose**: Display all sensors in an organized layout

**Props**:
```typescript
interface SensorListProps {
  sensors: Sensor[];
  onToggleSensor: (sensorId: string, armed: boolean) => Promise<void>;
}
```

**Responsibilities**:
- Render sensor cards in a responsive grid
- Group sensors by type
- Pass toggle actions to individual sensor cards

#### SensorCard Component
**Purpose**: Display individual sensor information and controls

**Props**:
```typescript
interface SensorCardProps {
  sensor: Sensor;
  onToggle: (armed: boolean) => Promise<void>;
  isLoading: boolean;
}
```

**Responsibilities**:
- Display sensor type, ID, and current state
- Render iOS-style toggle switch
- Handle toggle interactions
- Show loading state during operations

#### ToggleSwitch Component
**Purpose**: Reusable iOS-style toggle switch

**Props**:
```typescript
interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  label?: string;
}
```

**Responsibilities**:
- Render iOS-style toggle with smooth animations
- Handle user interactions
- Support disabled state
- Provide accessibility attributes

#### NotificationPermissionPrompt Component
**Purpose**: Request notification permissions from user

**Props**:
```typescript
interface NotificationPermissionPromptProps {
  onPermissionGranted: () => void;
  onPermissionDenied: () => void;
  onDismiss: () => void;
}
```

**Responsibilities**:
- Display permission request UI
- Handle user response
- Store permission preference
- Show only once per session unless dismissed

### Custom Hooks

#### useAlarm Hook
**Purpose**: Manage alarm state and operations

```typescript
interface UseAlarmReturn {
  alarmState: 'ALARM' | 'ACTIVE' | 'INACTIVE' | null;
  isLoading: boolean;
  error: string | null;
  activate: () => Promise<void>;
  disable: () => Promise<void>;
  stop: () => Promise<void>;
  updateState: (newState: string) => void;
}

function useAlarm(): UseAlarmReturn
```

**Responsibilities**:
- Fetch initial alarm state
- Provide methods for alarm actions
- Handle loading and error states
- Update state from WebSocket events

#### useSensors Hook
**Purpose**: Manage sensor data and operations

```typescript
interface UseSensorsReturn {
  sensors: Sensor[];
  isLoading: boolean;
  error: string | null;
  toggleSensor: (sensorId: string, armed: boolean) => Promise<void>;
  updateSensor: (sensorId: string, updates: Partial<Sensor>) => void;
  setSensors: (sensors: Sensor[]) => void;
}

function useSensors(): UseSensorsReturn
```

**Responsibilities**:
- Fetch initial sensor data
- Provide method to toggle sensor state
- Handle loading and error states
- Update individual sensors from WebSocket events

#### useWebSocket Hook
**Purpose**: Manage WebSocket connection and events

```typescript
interface UseWebSocketReturn {
  isConnected: boolean;
  error: string | null;
  subscribe: (event: string, handler: (data: unknown) => void) => void;
  unsubscribe: (event: string, handler: (data: unknown) => void) => void;
}

function useWebSocket(url?: string): UseWebSocketReturn
```

**Responsibilities**:
- Establish WebSocket connection on mount
- Handle connection lifecycle (connect, disconnect, reconnect)
- Provide event subscription mechanism with handler tracking via ref
- Track connection status
- Implement automatic reconnection logic (delegated to WebSocketService)
- Listen for `visibilitychange` events and call `reconnectNow()` when app returns from background
- Clean up all tracked handlers and disconnect on unmount

#### useNotifications Hook
**Purpose**: Manage push notification permissions and subscriptions

```typescript
interface UseNotificationsReturn {
  permission: NotificationPermission;
  isSupported: boolean;
  requestPermission: () => Promise<boolean>;
  subscribe: () => Promise<PushSubscription | null>;
  unsubscribe: () => Promise<void>;
  sendNotification: (title: string, options?: NotificationOptions) => void;
}

function useNotifications(): UseNotificationsReturn
```

**Responsibilities**:
- Check notification API support
- Request notification permissions
- Subscribe to push notifications
- Send local notifications
- Handle permission state changes
- Register push subscription with backend

#### useServiceWorker Hook
**Purpose**: Manage service worker registration and updates

```typescript
interface UseServiceWorkerReturn {
  isRegistered: boolean;
  isUpdateAvailable: boolean;
  registration: ServiceWorkerRegistration | null;
  updateServiceWorker: () => Promise<void>;
}

function useServiceWorker(): UseServiceWorkerReturn
```

**Responsibilities**:
- Register service worker on app load
- Detect service worker updates
- Provide method to apply updates
- Handle registration errors
- Track registration status

#### useAuthSetup Hook
**Purpose**: Wire authentication tokens into API and WebSocket services

```typescript
function useAuthSetup(): void
```

**Responsibilities**:
- Set the token provider on the API service (so all requests include the Cognito JWT)
- Set the token provider on the WebSocket service (so Socket.IO handshake includes the JWT)
- Set the unauthorized handler on the API service (logout on 401)
- Called once at the App root level

### Service Layer

#### API Service
**Purpose**: Encapsulate all REST API calls

```typescript
interface APIService {
  getHealth(): Promise<{ status: string }>;
  getSensors(refresh?: boolean): Promise<Sensor[]>;
  getAlarmState(): Promise<{ state: string }>;
  armSensor(sensorId: string): Promise<void>;
  disarmSensor(sensorId: string): Promise<void>;
  controlAlarm(action: 'activate' | 'disable' | 'stop'): Promise<void>;
  getVapidPublicKey(): Promise<string>;
  registerPushSubscription(subscription: PushSubscription): Promise<void>;
  unregisterPushSubscription(endpoint: string): Promise<void>;
  setTokenProvider(provider: () => Promise<string | null>): void;
  setUnauthorizedHandler(handler: () => void): void;
}
```

**Implementation Details**:
- Base URL: configurable via `VITE_API_BASE_URL` env var (defaults to `http://localhost:3000`)
- All requests include Cognito JWT in `Authorization: Bearer <token>` header (via token provider)
- 401 responses trigger the unauthorized handler (logout + redirect to login)
- Error handling with descriptive messages via custom `APIError` class
- Request timeout handling (10 seconds via AbortController)
- Response validation; handles 204/201 no-body responses

#### WebSocket Service
**Purpose**: Manage WebSocket connection using Socket.IO

```typescript
interface WebSocketService {
  connect(): Promise<void>;
  disconnect(): void;
  on(event: string, handler: (data: any) => void): void;
  off(event: string, handler?: (data: any) => void): void;
  isConnected(): boolean;
  reconnectNow(): void;
  setTokenProvider(provider: () => Promise<string | null>): void;
}
```

**Implementation Details**:
- URL configurable via `VITE_API_BASE_URL` env var
- Cognito JWT passed in Socket.IO `auth` option during handshake
- Manual reconnection management with exponential backoff (1s → 30s, max 10 attempts)
- `reconnectNow()` resets backoff and reconnects immediately (used on `visibilitychange`)
- Pending handler buffer: handlers registered before `connect()` are queued and applied once the socket is created

**Events**:
- `sensor:update` - Sensor state changed
- `alarm:update` - Alarm state changed
- `connect` - Connection established
- `disconnect` - Connection lost
- `connect_error` - Connection error

#### Service Worker
**Purpose**: Enable PWA features, offline support, and push notifications

**Responsibilities**:
- Cache application assets for offline use
- Intercept network requests and serve cached responses when offline
- Listen for push events from backend
- Display push notifications
- Handle notification clicks
- Sync data when connection is restored

**Caching Strategy**:
- Cache-first for static assets (JS, CSS, images)
- Network-first for API calls with cache fallback
- Cache app shell for offline functionality

**Push Event Handling**:
```typescript
self.addEventListener('push', (event: PushEvent) => {
  const data = event.data?.json();
  const options = {
    body: data.body,
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    vibrate: [200, 100, 200],
    data: data.data,
    actions: data.actions
  };
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});
```

**Notification Click Handling**:
```typescript
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow('/')
  );
});
```

## Data Models

### Sensor Type

```typescript
type SensorType = 
  | 'presence'
  | 'temperature'
  | 'contact'
  | 'siren'
  | 'opening'
  | 'light'
  | 'switch';

interface Sensor {
  id: string;
  type: SensorType;
  isArmed: boolean;
  isInAlarm: boolean;
  properties: Record<string, unknown>;
}
```

### Alarm State Type

```typescript
type AlarmState = 'ALARM' | 'ACTIVE' | 'INACTIVE';

interface AlarmStatus {
  state: AlarmState;
  timestamp?: number;
}
```

### API Response Types

```typescript
interface APIError {
  message: string;
  code?: string;
  details?: any;
}

interface SensorsResponse {
  sensors: Sensor[];
}

interface AlarmResponse {
  state: AlarmState;
}
```

### WebSocket Event Types

```typescript
interface SensorUpdateEvent {
  sensorId: string;
  armed?: boolean;
  state?: any;
}

interface AlarmUpdateEvent {
  state: AlarmState;
  timestamp: number;
}
```

### Push Notification Types

```typescript
interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: any;
  actions?: NotificationAction[];
}

interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}
```

### PWA Manifest Type

```typescript
interface WebAppManifest {
  name: string;
  short_name: string;
  description: string;
  start_url: string;
  display: 'standalone' | 'fullscreen' | 'minimal-ui' | 'browser';
  background_color: string;
  theme_color: string;
  icons: Array<{
    src: string;
    sizes: string;
    type: string;
    purpose?: 'any' | 'maskable' | 'monochrome';
  }>;
}
```

## CSS Architecture

### CSS Modules Structure

Each component has its own CSS Module file with scoped styles:

```
src/
├── components/
│   ├── App.tsx
│   ├── App.module.css
│   ├── AlarmControl.tsx
│   ├── AlarmControl.module.css
│   ├── SensorCard.tsx
│   └── SensorCard.module.css
└── styles/
    ├── variables.css      # CSS custom properties
    ├── globals.css        # Global styles and resets
    └── themes.css         # Theme definitions
```

### CSS Variables (Design Tokens)

**Color Palette**:
```css
:root {
  /* Primary Colors */
  --color-primary: #007AFF;
  --color-primary-hover: #0051D5;
  --color-primary-active: #004FC4;
  
  /* Semantic Colors */
  --color-success: #34C759;
  --color-warning: #FF9500;
  --color-danger: #FF3B30;
  --color-inactive: #8E8E93;
  
  /* Neutral Colors */
  --color-background: #FFFFFF;
  --color-surface: #F2F2F7;
  --color-border: #C6C6C8;
  --color-text-primary: #000000;
  --color-text-secondary: #3C3C43;
  --color-text-tertiary: #8E8E93;
  
  /* Alarm State Colors */
  --color-alarm: #FF3B30;
  --color-active: #34C759;
  --color-inactive: #8E8E93;
}
```

**Spacing Scale**:
```css
:root {
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
}
```

**Typography**:
```css
:root {
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', sans-serif;
  
  --font-size-xs: 12px;
  --font-size-sm: 14px;
  --font-size-md: 16px;
  --font-size-lg: 20px;
  --font-size-xl: 24px;
  --font-size-2xl: 32px;
  
  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
  
  --line-height-tight: 1.2;
  --line-height-normal: 1.5;
  --line-height-relaxed: 1.75;
}
```

**Shadows and Effects**:
```css
:root {
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.07);
  --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.1);
  
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-full: 9999px;
  
  --transition-fast: 150ms ease;
  --transition-normal: 250ms ease;
  --transition-slow: 350ms ease;
}
```

### Component Styling Pattern

**Example: SensorCard Component**

```typescript
// SensorCard.tsx
import styles from './SensorCard.module.css';
import clsx from 'clsx';

interface SensorCardProps {
  sensor: Sensor;
  isLoading: boolean;
}

export function SensorCard({ sensor, isLoading }: SensorCardProps) {
  return (
    <div className={clsx(
      styles.card,
      isLoading && styles.loading,
      sensor.armed && styles.armed
    )}>
      {/* Component content */}
    </div>
  );
}
```

```css
/* SensorCard.module.css */
.card {
  background: var(--color-surface);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-normal);
}

.card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.card.loading {
  opacity: 0.6;
  pointer-events: none;
}

.card.armed {
  border: 2px solid var(--color-active);
}
```

### iOS-Style Toggle Switch

The toggle switch will be implemented using CSS Modules with the following characteristics:

- Smooth sliding animation (250ms ease)
- Rounded pill shape with circular knob
- Color transitions: gray (off) → green (on)
- Scale animation on interaction
- Disabled state with reduced opacity

```css
/* ToggleSwitch.module.css */
.toggle {
  position: relative;
  width: 51px;
  height: 31px;
  background: var(--color-border);
  border-radius: var(--radius-full);
  transition: background var(--transition-normal);
  cursor: pointer;
}

.toggle.checked {
  background: var(--color-success);
}

.toggle.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 27px;
  height: 27px;
  background: white;
  border-radius: 50%;
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-normal);
}

.toggle.checked .knob {
  transform: translateX(20px);
}
```

### Responsive Design

**Breakpoints**:
```css
:root {
  --breakpoint-sm: 640px;
  --breakpoint-md: 768px;
  --breakpoint-lg: 1024px;
  --breakpoint-xl: 1280px;
}
```

**Mobile-First Approach**:
- Base styles for mobile (320px+)
- Progressive enhancement for larger screens
- Flexible grid layouts using CSS Grid and Flexbox
- Responsive typography using clamp()

```css
.container {
  padding: var(--space-md);
  max-width: 1200px;
  margin: 0 auto;
}

@media (min-width: 768px) {
  .container {
    padding: var(--space-lg);
  }
}

@media (min-width: 1024px) {
  .container {
    padding: var(--space-xl);
  }
}
```


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Sensor Display Completeness
*For any* sensor received from the API, the rendered output should contain the sensor's type, identifier, and current state information.

**Validates: Requirements 1.2**

### Property 2: Sensor State Reactivity
*For any* sensor state change (whether from user action or WebSocket update), the UI should update to reflect the new state within the next render cycle.

**Validates: Requirements 1.3, 5.2**

### Property 3: Sensor Type Grouping
*For any* set of sensors, sensors of the same type should be rendered in the same group or section of the UI.

**Validates: Requirements 1.4**

### Property 4: Toggle Action Correctness
*For any* sensor toggle interaction, toggling to armed should call PUT /sensors/{id}/arm, and toggling to disarmed should call PUT /sensors/{id}/disarm.

**Validates: Requirements 2.1, 2.2**

### Property 5: Toggle State Reflection
*For any* sensor, the toggle button's visual state (checked/unchecked) should match the sensor's armed property at all times.

**Validates: Requirements 2.3, 2.4**

### Property 6: Operation Debouncing
*For any* sensor or alarm operation in progress, the corresponding control buttons should be disabled until the operation completes.

**Validates: Requirements 2.6, 4.6**

### Property 7: Alarm State Display
*For any* alarm state value (ALARM, ACTIVE, INACTIVE), the UI should display the state in a prominent location with distinct visual styling.

**Validates: Requirements 3.2, 3.5**

### Property 8: Alarm State Reactivity
*For any* alarm state change (whether from user action or WebSocket update), the UI should update to reflect the new state within the next render cycle.

**Validates: Requirements 3.4, 5.3**

### Property 9: Connection Status Visibility
*For any* WebSocket connection state, when disconnected, a connection status indicator should be visible in the UI.

**Validates: Requirements 5.5**

### Property 10: Responsive Layout Adaptation
*For any* viewport width (mobile, tablet, desktop), the layout should adapt appropriately without horizontal scrolling or content overflow.

**Validates: Requirements 6.4**

### Property 11: Interactive Element Transitions
*For any* interactive element (button, toggle, card), CSS transitions should be defined for hover and active states.

**Validates: Requirements 6.7**

### Property 12: Error Message Display
*For any* failed API request, an error message should be displayed in the UI with context about which operation failed.

**Validates: Requirements 7.1, 7.4**

### Property 13: Success Feedback
*For any* successful operation (sensor toggle, alarm action), visual confirmation should be provided to the user.

**Validates: Requirements 7.2**

### Property 14: Error Message Lifecycle
*For any* displayed error message, it should be cleared when the user initiates a new action or after a timeout period.

**Validates: Requirements 7.5**

### Property 15: Alarm State Push Notifications
*For any* alarm state change to ALARM, a push notification should be sent to the user (if permissions granted).

**Validates: Requirements 8.4**

### Property 16: Critical Sensor Push Notifications
*For any* critical sensor event, a push notification should be sent to the user (if permissions granted).

**Validates: Requirements 8.5**

### Property 17: Offline Data Display
*For any* network disconnection, the application should display cached sensor and alarm data from the most recent successful fetch.

**Validates: Requirements 8.8**

## Error Handling

### API Error Handling

**Network Errors**:
- Catch fetch failures and connection timeouts
- Display user-friendly messages: "Unable to connect to alarm system"
- Provide retry mechanisms for critical operations

**HTTP Error Responses**:
- Handle 4xx errors (client errors): Display specific error messages
- Handle 5xx errors (server errors): Display generic error with retry option
- Parse error response bodies for detailed messages when available

**Timeout Handling**:
- Set reasonable timeouts for API requests (5-10 seconds)
- Cancel in-flight requests when component unmounts
- Show loading indicators during operations

### WebSocket Error Handling

**Connection Failures**:
- Implement exponential backoff for reconnection attempts
- Maximum retry attempts: 10
- Backoff strategy: Start at 1s, double each attempt, max 30s
- Display connection status to user

**Message Handling Errors**:
- Validate incoming WebSocket messages against expected schema
- Log malformed messages to console
- Gracefully ignore invalid messages without crashing

**Reconnection Strategy**:
- On disconnect: Attempt automatic reconnection with exponential backoff (1s → 30s, max 10 attempts)
- On `visibilitychange` (app resume): Call `reconnectNow()` to bypass backoff and reconnect immediately
- On reconnect: Fetch fresh state from REST API to ensure consistency
- During reconnection: Show "Reconnecting..." status

### UI Error States

**Optimistic Updates**:
- Apply UI changes immediately on user action
- Revert changes if API call fails
- Show error message explaining the failure

**Error Notifications**:
- Display errors in a dedicated notification area
- Auto-dismiss after 5 seconds for non-critical errors
- Require user dismissal for critical errors
- Stack multiple errors if they occur simultaneously

**Graceful Degradation**:
- If WebSocket fails: Fall back to periodic polling (every 5 seconds)
- If API is slow: Show loading states, don't block UI
- If data is stale: Show last known state with staleness indicator

## Testing Strategy

### Dual Testing Approach

The testing strategy employs both unit tests and property-based tests to ensure comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, and error conditions
- **Property tests**: Verify universal properties across all inputs

Both approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Unit Testing

**Component Testing**:
- Test individual component rendering with specific props
- Test user interactions (clicks, toggles)
- Test conditional rendering based on state
- Test error boundaries and fallback UI

**Hook Testing**:
- Test custom hooks with React Testing Library
- Test state updates and side effects
- Test cleanup on unmount
- Test error handling in hooks

**Service Testing**:
- Mock fetch API for API service tests
- Test request formatting and response parsing
- Test error handling for various HTTP status codes
- Mock WebSocket for WebSocket service tests

**Integration Testing**:
- Test component interactions
- Test data flow from services through hooks to components
- Test WebSocket event handling end-to-end
- Test error propagation through the component tree

**Edge Cases to Test**:
- Empty sensor list
- API unavailable on initial load
- WebSocket disconnection during operation
- Rapid successive toggle actions
- Malformed API responses
- Network timeout scenarios
- Notification permission denied
- Service worker registration failure
- Push notification delivery failure
- Offline mode with no cached data
- Service worker update available

### Property-Based Testing

**Configuration**:
- Library: fast-check (for TypeScript/JavaScript)
- Minimum iterations per test: 100
- Each test tagged with: **Feature: alarm-system-frontend, Property {number}: {property_text}**

**Property Test Coverage**:

Each correctness property listed above should be implemented as a property-based test:

1. **Property 1**: Generate random sensor objects, render, verify all fields present
2. **Property 2**: Generate random state changes, verify UI updates
3. **Property 3**: Generate random sensor arrays, verify grouping by type
4. **Property 4**: Generate random toggle actions, verify correct API calls
5. **Property 5**: Generate random sensor states, verify toggle reflects armed property
6. **Property 6**: Generate random operations, verify buttons disabled during execution
7. **Property 7**: Generate random alarm states, verify distinct styling
8. **Property 8**: Generate random alarm state changes, verify UI updates
9. **Property 9**: Generate connection state changes, verify indicator visibility
10. **Property 10**: Generate random viewport sizes, verify responsive behavior
11. **Property 11**: Generate random interactive elements, verify transitions defined
12. **Property 12**: Generate random API failures, verify error messages
13. **Property 13**: Generate random successful operations, verify confirmation
14. **Property 14**: Generate random error scenarios, verify error clearing
15. **Property 15**: Generate alarm state changes to ALARM, verify push notifications sent
16. **Property 16**: Generate critical sensor events, verify push notifications sent
17. **Property 17**: Generate offline scenarios, verify cached data displayed

**Generator Strategies**:
- Sensor generators: Random types, IDs, armed states, and state data
- Alarm state generators: Random ALARM, ACTIVE, INACTIVE values
- Event generators: Random WebSocket events with valid payloads
- Error generators: Random HTTP status codes and error messages
- Viewport generators: Random widths (320px to 2560px)
- Notification generators: Random notification payloads with titles, bodies, and actions
- Offline scenario generators: Random network states and cached data

### Test Organization

```
src/
├── components/
│   ├── __tests__/
│   │   ├── App.test.tsx
│   │   ├── AlarmControl.test.tsx
│   │   ├── SensorCard.test.tsx
│   │   ├── ToggleSwitch.test.tsx
│   │   └── NotificationPermissionPrompt.test.tsx
│   └── __properties__/
│       ├── App.properties.test.tsx
│       ├── SensorCard.properties.test.tsx
│       └── AlarmControl.properties.test.tsx
├── hooks/
│   ├── __tests__/
│   │   ├── useAlarm.test.ts
│   │   ├── useSensors.test.ts
│   │   ├── useWebSocket.test.ts
│   │   ├── useNotifications.test.ts
│   │   └── useServiceWorker.test.ts
│   └── __properties__/
│       └── hooks.properties.test.ts
├── services/
│   ├── __tests__/
│   │   ├── api.test.ts
│   │   └── websocket.test.ts
│   └── __properties__/
│       └── api.properties.test.ts
└── service-worker/
    └── __tests__/
        ├── sw.test.ts
        └── push-notifications.test.ts
```

### Testing Tools

- **Jest**: Test runner and assertion library
- **React Testing Library**: Component testing utilities
- **@testing-library/react-hooks**: Hook testing utilities
- **fast-check**: Property-based testing library
- **MSW (Mock Service Worker)**: API mocking for tests
- **jest-websocket-mock**: WebSocket mocking for tests
- **Workbox Testing**: Service worker testing utilities

### Continuous Testing

- Run unit tests on every file save (watch mode)
- Run full test suite (unit + property) before commits
- Run property tests with increased iterations (1000+) in CI/CD
- Measure and maintain >80% code coverage
- Track property test failure rates to identify flaky tests
