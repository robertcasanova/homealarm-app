// Core sensor and device types
export type SensorType = 'presence' | 'temperature' | 'contact' | 'siren' | 'opening' | 'light' | 'switch';

export interface Sensor {
  id: string;
  type: SensorType;
  isArmed: boolean;
  isInAlarm: boolean;
  properties: Record<string, unknown>;
  // Legacy config structure for backward compatibility
  config?: {
    id: string;
    type: SensorType;
  };
}

// Alarm state types
export type AlarmState = 'ALARM' | 'ACTIVE' | 'INACTIVE';

export interface AlarmStatus {
  state: AlarmState;
  timestamp?: number;
}

// API response types
export interface APIError {
  message: string;
  code?: string;
  details?: any;
}

export interface HealthResponse {
  status: string;
}

export interface AlarmResponse {
  state: AlarmState;
}

// WebSocket event types
export interface SensorUpdateEvent {
  sensorId: string;
  armed?: boolean;
  state?: any;
}

export interface AlarmUpdateEvent {
  state: AlarmState;
  timestamp: number;
}

// Push notification types
export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  data?: any;
  actions?: NotificationAction[];
}

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

// PWA manifest type
export interface WebAppManifest {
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
