import { useState, useEffect, useCallback } from 'react';
import { getAlarmState, controlAlarm } from '../services/api';
import type { AlarmState } from '../types';

/**
 * Return type for the useAlarm hook
 */
export interface UseAlarmReturn {
  alarmState: AlarmState | null;
  isLoading: boolean;
  error: string | null;
  activate: () => Promise<void>;
  disable: () => Promise<void>;
  stop: () => Promise<void>;
  updateState: (newState: AlarmState) => void;
}

/**
 * Custom hook for managing alarm state and operations
 * 
 * Responsibilities:
 * - Fetch initial alarm state on mount
 * - Provide methods for alarm actions (activate, disable, stop)
 * - Handle loading and error states
 * - Update state from WebSocket events
 * 
 * @returns {UseAlarmReturn} Alarm state and control methods
 */
export function useAlarm(): UseAlarmReturn {
  const [alarmState, setAlarmState] = useState<AlarmState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch initial alarm state from the API
   */
  useEffect(() => {
    let isMounted = true;

    const fetchAlarmState = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await getAlarmState();
        if (isMounted) {
          setAlarmState(response.state);
        }
      } catch (err) {
        if (isMounted) {
          const errorMessage = err instanceof Error ? err.message : 'Failed to fetch alarm state';
          setError(errorMessage);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchAlarmState();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Activate the alarm system
   */
  const activate = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await controlAlarm('activate');
      setAlarmState('ACTIVE');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to activate alarm';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Disable the alarm system
   */
  const disable = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await controlAlarm('disable');
      setAlarmState('INACTIVE');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to disable alarm';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Stop the alarm (when it's ringing)
   */
  const stop = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await controlAlarm('stop');
      setAlarmState('INACTIVE');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to stop alarm';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Update alarm state from WebSocket events
   * This method is called when receiving real-time updates
   * 
   * @param newState - The new alarm state from WebSocket
   */
  const updateState = useCallback((newState: AlarmState) => {
    setAlarmState(newState);
    setError(null);
  }, []);

  return {
    alarmState,
    isLoading,
    error,
    activate,
    disable,
    stop,
    updateState,
  };
}
