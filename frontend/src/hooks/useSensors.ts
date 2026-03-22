import { useState, useEffect, useCallback } from 'react';
import { getSensors, armSensor, disarmSensor } from '../services/api';
import type { Sensor } from '../types';

/**
 * Return type for the useSensors hook
 */
export interface UseSensorsReturn {
  sensors: Sensor[];
  isLoading: boolean;
  error: string | null;
  toggleSensor: (sensorId: string, armed: boolean) => Promise<void>;
  updateSensor: (sensorId: string, updates: Partial<Sensor>) => void;
  setSensors: (sensors: Sensor[]) => void;
}

/**
 * Custom hook for managing sensor data and operations
 * 
 * Responsibilities:
 * - Fetch initial sensor data on mount
 * - Provide method to toggle sensor state (arm/disarm)
 * - Handle loading and error states
 * - Update individual sensors from WebSocket events
 * 
 * @returns {UseSensorsReturn} Sensor data and control methods
 */
export function useSensors(): UseSensorsReturn {
  const [sensors, setSensorsState] = useState<Sensor[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch initial sensor data from the API
   */
  useEffect(() => {
    let isMounted = true;

    const fetchSensors = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const sensorData = await getSensors();
        if (isMounted) {
          setSensorsState(sensorData);
        }
      } catch (err) {
        if (isMounted) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to fetch sensors';
          setError(errorMessage);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchSensors();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Toggle sensor armed state
   * @param sensorId - The ID of the sensor to toggle
   * @param armed - The desired armed state (true = arm, false = disarm)
   */
  const toggleSensor = useCallback(async (sensorId: string, armed: boolean) => {
    setIsLoading(true);
    setError(null);

    // Store the previous state for rollback on error
    const previousSensors = [...sensors];

    // Optimistically update the UI
    setSensorsState(prevSensors =>
      prevSensors.map(sensor =>
        sensor.id === sensorId
          ? { ...sensor, isArmed: armed }
          : sensor
      )
    );

    try {
      // Call the appropriate API endpoint
      if (armed) {
        await armSensor(sensorId);
      } else {
        await disarmSensor(sensorId);
      }
    } catch (err) {
      // Rollback the optimistic update on error
      setSensorsState(previousSensors);
      
      const errorMessage = err instanceof Error 
        ? err.message 
        : `Failed to ${armed ? 'arm' : 'disarm'} sensor`;
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [sensors]);

  /**
   * Update a specific sensor with partial data
   * This method is called when receiving real-time updates via WebSocket
   * 
   * @param sensorId - The ID of the sensor to update
   * @param updates - Partial sensor data to merge with existing sensor
   */
  const updateSensor = useCallback((sensorId: string, updates: Partial<Sensor>) => {
    setSensorsState(prevSensors =>
      prevSensors.map(sensor =>
        sensor.id === sensorId
          ? { ...sensor, ...updates }
          : sensor
      )
    );
    setError(null);
  }, []);

  /**
   * Replace the entire sensors array
   * This method is useful for WebSocket reconnection scenarios
   * where we need to refresh all sensor data
   * 
   * @param newSensors - The new array of sensors
   */
  const setSensors = useCallback((newSensors: Sensor[]) => {
    setSensorsState(newSensors);
    setError(null);
  }, []);

  return {
    sensors,
    isLoading,
    error,
    toggleSensor,
    updateSensor,
    setSensors,
  };
}
