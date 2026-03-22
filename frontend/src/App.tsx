import { useEffect, useState, useCallback } from 'react';
import { useAlarm } from './hooks/useAlarm';
import { useSensors } from './hooks/useSensors';
import { useWebSocket } from './hooks/useWebSocket';
import { useNotifications } from './hooks/useNotifications';
import { useServiceWorker } from './hooks/useServiceWorker';
import { useAuthSetup } from './hooks/useAuthSetup';
import { AlarmControl } from './components/AlarmControl';
import { SensorList } from './components/SensorList';
import { ErrorNotificationContainer } from './components/ErrorNotification';
import { NotificationPermissionPrompt } from './components/NotificationPermissionPrompt';
import { ConnectionStatus } from './components/ConnectionStatus';
import { getSensors, getAlarmState } from './services/api';
import type { AlarmState, AlarmUpdateEvent, SensorUpdateEvent, Sensor } from './types';
import styles from './App.module.css';

function App() {
  // Set up authentication integration with API service
  useAuthSetup();

  // Initialize custom hooks
  const alarm = useAlarm();
  const sensors = useSensors();
  const websocket = useWebSocket();
  const notifications = useNotifications();
  // Service worker is registered in main.tsx
  useServiceWorker();

  // Error state management
  const [errors, setErrors] = useState<string[]>([]);
  const [isReconnecting, setIsReconnecting] = useState(false);

  /**
   * Add an error to the error list
   */
  const addError = useCallback((error: string) => {
    setErrors(prev => [...prev, error]);
  }, []);

  /**
   * Remove an error from the error list by index
   */
  const removeError = useCallback((index: number) => {
    setErrors(prev => prev.filter((_, i) => i !== index));
  }, []);

  /**
   * Auto-subscribe to push notifications if permission was already granted
   * This ensures the backend always has a valid push subscription
   */
  useEffect(() => {
    if (notifications.permission === 'granted' && notifications.isSupported) {
      notifications.subscribe().catch(() => {});
    }
  }, [notifications.permission, notifications.isSupported, notifications.subscribe]);

  /**
   * Handle WebSocket reconnection
   * Fetch fresh state from API to ensure consistency
   */
  const handleReconnect = useCallback(async () => {
    setIsReconnecting(true);
    try {
      // Fetch fresh alarm state
      const alarmResponse = await getAlarmState();
      alarm.updateState(alarmResponse.state);

      // Fetch fresh sensor data
      const sensorData = await getSensors(true);
      sensors.setSensors(sensorData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to refresh state after reconnection';
      addError(errorMessage);
    } finally {
      setIsReconnecting(false);
    }
  }, [alarm, sensors, addError]);

  /**
   * Subscribe to WebSocket events
   */
  useEffect(() => {
    // Handle alarm state updates
    const handleAlarmUpdate = (data: unknown) => {
      const event = data as AlarmUpdateEvent;
      if (event.state) {
        alarm.updateState(event.state as AlarmState);

        // Send push notification for ALARM state
        if (event.state === 'ALARM' && notifications.permission === 'granted') {
          notifications.sendNotification('🚨 Alarm Triggered!', {
            body: 'Your alarm system has been triggered. Check the app immediately.',
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            requireInteraction: true,
            tag: 'alarm-triggered'
          });
        }
      }
    };

    // Handle sensor state updates
    const handleSensorUpdate = (data: unknown) => {
      const event = data as SensorUpdateEvent;
      if (event.sensorId) {
        // Map 'armed' from backend to 'isArmed' for frontend
        const updates: Partial<Sensor> = {};
        if (event.armed !== undefined) {
          updates.isArmed = event.armed;
        }
        if (event.state !== undefined) {
          updates.properties = event.state;
        }
        if ((event as any).isInAlarm !== undefined) {
          updates.isInAlarm = (event as any).isInAlarm;
        }
        sensors.updateSensor(event.sensorId, updates);
      }
    };

    // Subscribe to events (buffered if socket not ready yet)
    websocket.subscribe('alarm:update', handleAlarmUpdate);
    websocket.subscribe('sensor:update', handleSensorUpdate);

    // Cleanup
    return () => {
      websocket.unsubscribe('alarm:update', handleAlarmUpdate);
      websocket.unsubscribe('sensor:update', handleSensorUpdate);
    };
  }, [websocket.subscribe, websocket.unsubscribe, alarm.updateState, sensors.updateSensor, notifications.permission, notifications.sendNotification]);

  /**
   * Handle WebSocket connection state changes
   */
  useEffect(() => {
    // Track previous connection state
    let wasConnected = websocket.isConnected;

    // If we just reconnected, refresh state
    if (websocket.isConnected && !wasConnected) {
      handleReconnect();
    }

    wasConnected = websocket.isConnected;
  }, [websocket.isConnected, handleReconnect]);

  /**
   * Display errors from hooks
   */
  useEffect(() => {
    if (alarm.error) {
      addError(alarm.error);
    }
  }, [alarm.error, addError]);

  useEffect(() => {
    if (sensors.error) {
      addError(sensors.error);
    }
  }, [sensors.error, addError]);

  useEffect(() => {
    if (websocket.error) {
      addError(websocket.error);
    }
  }, [websocket.error, addError]);

  /**
   * Handle notification permission granted
   */
  const handleNotificationPermissionGranted = useCallback(async () => {
    try {
      await notifications.subscribe();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to subscribe to push notifications';
      addError(errorMessage);
    }
  }, [notifications, addError]);

  /**
   * Handle notification permission denied
   */
  const handleNotificationPermissionDenied = useCallback(() => {
    // User denied permission, nothing to do
    console.log('User denied notification permission');
  }, []);

  /**
   * Handle notification prompt dismissed
   */
  const handleNotificationPromptDismiss = useCallback(() => {
    // User dismissed the prompt, nothing to do
    console.log('User dismissed notification prompt');
  }, []);

  /**
   * Handle sensor toggle
   */
  const handleToggleSensor = useCallback(async (sensorId: string, armed: boolean) => {
    try {
      await sensors.toggleSensor(sensorId, armed);
    } catch (error) {
      // Error is already handled by useSensors hook
      console.error('Failed to toggle sensor:', error);
    }
  }, [sensors]);

  /**
   * Handle alarm actions with error handling
   */
  const handleAlarmActivate = useCallback(async () => {
    try {
      await alarm.activate();
    } catch (error) {
      // Error is already handled by useAlarm hook
      console.error('Failed to activate alarm:', error);
    }
  }, [alarm]);

  const handleAlarmDisable = useCallback(async () => {
    try {
      await alarm.disable();
    } catch (error) {
      // Error is already handled by useAlarm hook
      console.error('Failed to disable alarm:', error);
    }
  }, [alarm]);

  const handleAlarmStop = useCallback(async () => {
    try {
      await alarm.stop();
    } catch (error) {
      // Error is already handled by useAlarm hook
      console.error('Failed to stop alarm:', error);
    }
  }, [alarm]);

  return (
    <div className={styles.app}>
      {/* Connection Status */}
      <ConnectionStatus 
        isConnected={websocket.isConnected} 
        isReconnecting={isReconnecting}
      />

      {/* Error Notifications */}
      <ErrorNotificationContainer 
        errors={errors}
        onDismiss={removeError}
      />

      {/* Notification Permission Prompt */}
      {notifications.isSupported && (
        <NotificationPermissionPrompt
          onPermissionGranted={handleNotificationPermissionGranted}
          onPermissionDenied={handleNotificationPermissionDenied}
          onDismiss={handleNotificationPromptDismiss}
        />
      )}

      {/* Main Content */}
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>Alarm System</h1>
        </header>

        {/* Alarm Control */}
        <AlarmControl
          alarmState={alarm.alarmState}
          onActivate={handleAlarmActivate}
          onDisable={handleAlarmDisable}
          onStop={handleAlarmStop}
          isLoading={alarm.isLoading}
        />

        {/* Sensor List */}
        <SensorList
          sensors={sensors.sensors}
          onToggleSensor={handleToggleSensor}
        />
      </div>
    </div>
  );
}

export default App;
