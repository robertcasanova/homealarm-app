import fetch from 'node-fetch';
import WebSocket from 'ws';
import { Device } from '../types';

const HA_URL = process.env.HA_URL || 'http://localhost:8123';
const HA_TOKEN = process.env.HA_TOKEN || '';

// Convert HTTP(S) URL to WebSocket URL
const HA_WS_URL = HA_URL.replace(/^http/, 'ws') + '/api/websocket';

interface HAState {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
  last_changed: string;
  last_updated: string;
}

const headers = {
  'Authorization': `Bearer ${HA_TOKEN}`,
  'Content-Type': 'application/json',
};

export const getEntityState = async (entityId: string): Promise<HAState> => {
  const response = await fetch(`${HA_URL}/api/states/${entityId}`, { headers });
  if (!response.ok) {
    throw new Error(`Failed to get state for ${entityId}: ${response.statusText}`);
  }
  return await response.json();
}

export const callService = async (domain: string, service: string, data: any) => {
  const response = await fetch(`${HA_URL}/api/services/${domain}/${service}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`Failed to call service ${domain}.${service}: ${response.statusText}`);
  }
  return await response.json();
}

export const setEntityState = async (entityId: string, state: string, attributes?: Record<string, any>) => {
  const response = await fetch(`${HA_URL}/api/states/${entityId}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ state, attributes }),
  });
  if (!response.ok) {
    throw new Error(`Failed to set state for ${entityId}: ${response.statusText}`);
  }
  return await response.json();
}

export const subscribeToStateChanges = (callback: (event: any) => void) => {
  console.log('Subscribing to Home Assistant state changes via WebSocket...');
  console.log(`WebSocket URL: ${HA_WS_URL}`);
  
  let ws: WebSocket | null = null;
  let messageId = 1;
  let reconnectTimeout: NodeJS.Timeout;
  let isAuthenticated = false;
  
  const connect = () => {
    try {
      ws = new WebSocket(HA_WS_URL);
      
      ws.on('open', () => {
        console.log('🔌 WebSocket connection opened');
      });
      
      ws.on('message', (data: WebSocket.Data) => {
        try {
          const message = JSON.parse(data.toString());
          
          // Handle authentication
          if (message.type === 'auth_required') {
            console.log('🔐 Authentication required, sending token...');
            ws?.send(JSON.stringify({
              type: 'auth',
              access_token: HA_TOKEN
            }));
          }
          
          // Handle authentication success
          else if (message.type === 'auth_ok') {
            console.log('✅ Authenticated successfully');
            isAuthenticated = true;
            
            // Subscribe to state_changed events
            ws?.send(JSON.stringify({
              id: messageId++,
              type: 'subscribe_events',
              event_type: 'state_changed'
            }));
            console.log('📡 Subscribed to state_changed events');
          }
          
          // Handle authentication failure
          else if (message.type === 'auth_invalid') {
            console.error('❌ Authentication failed:', message.message);
            ws?.close();
          }
          
          // Handle events
          else if (message.type === 'event' && message.event?.event_type === 'state_changed') {
            console.log('📡 Received state_changed event from Home Assistant');
            callback(message.event.data);
          }
          
          // Handle subscription result
          else if (message.type === 'result' && message.success) {
            console.log('✅ Subscription confirmed');
          }
          
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });
      
      ws.on('error', (error) => {
        console.error('❌ WebSocket error:', error.message);
      });
      
      ws.on('close', () => {
        console.log('🔌 WebSocket connection closed');
        isAuthenticated = false;
        
        // Reconnect after 5 seconds
        console.log('Reconnecting in 5 seconds...');
        reconnectTimeout = setTimeout(connect, 5000);
      });
      
    } catch (error) {
      console.error('❌ Failed to create WebSocket connection:', error);
      reconnectTimeout = setTimeout(connect, 5000);
    }
  };
  
  connect();
  
  // Return cleanup function
  return {
    close: () => {
      console.log('Closing Home Assistant WebSocket connection');
      clearTimeout(reconnectTimeout);
      if (ws) {
        ws.close();
        ws = null;
      }
    }
  };
}

export const getDeviceProperties = async (entityId: string): Promise<Device['properties']> => {
  const state = await getEntityState(entityId);
  return {
    ...state.attributes,
    state: state.state,
  };
}
