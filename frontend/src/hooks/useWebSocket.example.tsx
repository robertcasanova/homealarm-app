/**
 * Example usage of the useWebSocket hook
 * This file demonstrates how to use the hook in a component
 * 
 * NOTE: This is an example file and not part of the actual application
 */

import { useEffect } from 'react';
import { useWebSocket } from './useWebSocket';
import { useAlarm } from './useAlarm';
import { useSensors } from './useSensors';

export function ExampleComponent() {
  const { isConnected, error, subscribe, unsubscribe } = useWebSocket();
  const { updateState: updateAlarmState } = useAlarm();
  const { updateSensor } = useSensors();

  useEffect(() => {
    // Handler for alarm state updates
    const handleAlarmUpdate = (data: unknown) => {
      const alarmData = data as { state: 'ALARM' | 'ACTIVE' | 'INACTIVE' };
      updateAlarmState(alarmData.state);
    };

    // Handler for sensor updates
    const handleSensorUpdate = (data: unknown) => {
      const sensorData = data as { sensorId: string; armed?: boolean; state?: unknown };
      updateSensor(sensorData.sensorId, {
        isArmed: sensorData.armed,
        properties: sensorData.state,
      });
    };

    // Subscribe to WebSocket events
    subscribe('alarm:update', handleAlarmUpdate);
    subscribe('sensor:update', handleSensorUpdate);

    // Cleanup: unsubscribe when component unmounts
    return () => {
      unsubscribe('alarm:update', handleAlarmUpdate);
      unsubscribe('sensor:update', handleSensorUpdate);
    };
  }, [subscribe, unsubscribe, updateAlarmState, updateSensor]);

  return (
    <div>
      <div>
        Connection Status: {isConnected ? 'Connected' : 'Disconnected'}
      </div>
      {error && (
        <div style={{ color: 'red' }}>
          Error: {error}
        </div>
      )}
      {/* Rest of your component */}
    </div>
  );
}
