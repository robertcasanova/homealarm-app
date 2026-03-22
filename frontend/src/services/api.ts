import type { Sensor, HealthResponse, AlarmResponse, PushSubscriptionData } from '../types';

// Configuration
// Use environment variable if available, otherwise default to localhost
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const REQUEST_TIMEOUT = 10000; // 10 seconds

/**
 * Token provider function type
 * This function should return the current access token or null if not authenticated
 */
type TokenProvider = () => Promise<string | null>;

/**
 * Unauthorized handler function type
 * This function will be called when a 401 response is received
 */
type UnauthorizedHandler = () => void;

/**
 * Global token provider
 * This will be set by the authentication context
 */
let tokenProvider: TokenProvider | null = null;

/**
 * Global unauthorized handler
 * This will be set by the authentication context to handle 401 responses
 */
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Set the token provider function
 * This should be called by the authentication context on initialization
 */
export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/**
 * Set the unauthorized handler function
 * This should be called by the authentication context to handle 401 responses
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  unauthorizedHandler = handler;
}

/**
 * Custom error class for API errors
 */
export class APIError extends Error {
  public statusCode?: number;
  public code?: string;
  public details?: unknown;

  constructor(
    message: string,
    statusCode?: number,
    code?: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'APIError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/**
 * Creates a fetch request with timeout
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = REQUEST_TIMEOUT
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new APIError('Request timeout - the server took too long to respond', 408);
    }
    throw error;
  }
}

/**
 * Handles API response and errors
 */
async function handleResponse<T>(response: Response): Promise<T> {
  // Handle 401 Unauthorized - session expired or invalid token
  if (response.status === 401) {
    // Call the unauthorized handler if set (will redirect to login)
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new APIError(
      'Your session has expired. Please login again.',
      401,
      'UNAUTHORIZED'
    );
  }

  // Handle 204 No Content and 201 Created with no body
  if (response.status === 204 || response.status === 201) {
    return undefined as T;
  }

  // Try to parse JSON response
  let data: unknown;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new APIError(
      'Invalid response format from server',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  // Handle error responses
  if (!response.ok) {
    const errorData = data as { error?: string; message?: string; code?: string; details?: unknown };
    const message = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new APIError(message, response.status, errorData.code, errorData.details);
  }

  return data as T;
}

/**
 * Get authorization headers with access token
 */
async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (tokenProvider) {
    const token = await tokenProvider();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  return headers;
}

/**
 * Makes a GET request to the API
 */
async function get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }

  try {
    const headers = await getAuthHeaders();
    const response = await fetchWithTimeout(url.toString(), {
      method: 'GET',
      headers,
    });
    return handleResponse<T>(response);
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Unable to connect to alarm system - please check your network connection', 0, 'NETWORK_ERROR');
    }
    throw new APIError('An unexpected error occurred', 0, 'UNKNOWN_ERROR', error);
  }
}

/**
 * Makes a PUT request to the API
 */
async function put<T>(endpoint: string, body?: unknown): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetchWithTimeout(url, {
      method: 'PUT',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return handleResponse<T>(response);
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Unable to connect to alarm system - please check your network connection', 0, 'NETWORK_ERROR');
    }
    throw new APIError('An unexpected error occurred', 0, 'UNKNOWN_ERROR', error);
  }
}

/**
 * Makes a POST request to the API
 */
async function post<T>(endpoint: string, body?: unknown): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetchWithTimeout(url, {
      method: 'POST',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return handleResponse<T>(response);
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Unable to connect to alarm system - please check your network connection', 0, 'NETWORK_ERROR');
    }
    throw new APIError('An unexpected error occurred', 0, 'UNKNOWN_ERROR', error);
  }
}

/**
 * Makes a DELETE request to the API
 */
async function del<T>(endpoint: string): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const headers = await getAuthHeaders();
    const response = await fetchWithTimeout(url, {
      method: 'DELETE',
      headers,
    });
    return handleResponse<T>(response);
  } catch (error) {
    if (error instanceof APIError) {
      throw error;
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new APIError('Unable to connect to alarm system - please check your network connection', 0, 'NETWORK_ERROR');
    }
    throw new APIError('An unexpected error occurred', 0, 'UNKNOWN_ERROR', error);
  }
}

// ============================================================================
// API Service Methods
// ============================================================================

/**
 * Check API health status
 */
export async function getHealth(): Promise<HealthResponse> {
  return get<HealthResponse>('/api/health');
}

/**
 * Get all sensors with their current state
 * @param refresh - If true, fetches fresh state from Home Assistant
 */
export async function getSensors(refresh: boolean = false): Promise<Sensor[]> {
  const params = refresh ? { refresh: 'true' } : undefined;
  return get<Sensor[]>('/api/sensors', params);
}

/**
 * Get current alarm state
 */
export async function getAlarmState(): Promise<AlarmResponse> {
  return get<AlarmResponse>('/api/alarm');
}

/**
 * Arm a specific sensor
 * @param sensorId - The ID of the sensor to arm
 */
export async function armSensor(sensorId: string): Promise<void> {
  return put<void>(`/api/sensors/${encodeURIComponent(sensorId)}/arm`);
}

/**
 * Disarm a specific sensor
 * @param sensorId - The ID of the sensor to disarm
 */
export async function disarmSensor(sensorId: string): Promise<void> {
  return put<void>(`/api/sensors/${encodeURIComponent(sensorId)}/disarm`);
}

/**
 * Control the alarm system
 * @param action - The action to perform: 'activate', 'disable', or 'stop'
 */
export async function controlAlarm(action: 'activate' | 'disable' | 'stop'): Promise<void> {
  return put<void>(`/api/alarm/${action}`);
}

/**
 * Get the VAPID public key for push notification subscription
 */
export async function getVapidPublicKey(): Promise<string> {
  const response = await get<{ publicKey: string }>('/api/push/vapid-public-key');
  return response.publicKey;
}

/**
 * Register a push notification subscription
 * @param subscription - The push subscription object from the browser
 */
export async function registerPushSubscription(subscription: PushSubscription): Promise<void> {
  const subscriptionData: PushSubscriptionData = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: arrayBufferToBase64(subscription.getKey('p256dh')),
      auth: arrayBufferToBase64(subscription.getKey('auth')),
    },
  };
  return post<void>('/api/push/subscribe', subscriptionData);
}

/**
 * Unregister a push notification subscription
 * @param endpoint - The endpoint URL of the subscription to remove
 */
export async function unregisterPushSubscription(endpoint: string): Promise<void> {
  return del<void>(`/api/push/unsubscribe?endpoint=${encodeURIComponent(endpoint)}`);
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Convert ArrayBuffer to Base64 string
 */
function arrayBufferToBase64(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Export the API service as a default object for convenience
export default {
  getHealth,
  getSensors,
  getAlarmState,
  armSensor,
  disarmSensor,
  controlAlarm,
  registerPushSubscription,
  unregisterPushSubscription,
  getVapidPublicKey,
  setTokenProvider,
  setUnauthorizedHandler,
};
