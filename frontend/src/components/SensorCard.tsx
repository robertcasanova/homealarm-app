import clsx from 'clsx';
import type { Sensor } from '../types';
import { ToggleSwitch } from './ToggleSwitch';
import styles from './SensorCard.module.css';

interface SensorCardProps {
  sensor: Sensor;
  onToggle: (armed: boolean) => Promise<void>;
  isLoading?: boolean;
}

export function SensorCard({ sensor, onToggle, isLoading = false }: SensorCardProps) {
  const handleToggle = async (checked: boolean) => {
    await onToggle(checked);
  };

  // Format sensor type for display
  const formatType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  // Get icon for sensor type
  const getSensorIcon = (type: string) => {
    const icons: Record<string, string> = {
      presence: '👤',
      temperature: '🌡️',
      contact: '📱',
      siren: '🚨',
      opening: '🚪',
      light: '💡',
      switch: '🔌'
    };
    return icons[type] || '📡';
  };

  // Support both new and legacy sensor structures
  const sensorType = sensor.config?.type || sensor.type;
  const sensorId = sensor.config?.id || sensor.id;

  // Format state value for display
  const formatStateValue = (key: string, value: any): string => {
    // For contact/opening sensors, convert on/off to Open/Closed
    if (key === 'state' && (sensorType === 'contact' || sensorType === 'opening')) {
      if (value === 'on') return 'Open';
      if (value === 'off') return 'Closed';
    }
    return String(value);
  };

  return (
    <div className={clsx(
      styles.card,
      isLoading && styles.loading,
      sensor.isArmed && styles.armed
    )}>
      <div className={styles.header}>
        <div className={styles.icon}>
          {getSensorIcon(sensorType)}
        </div>
        <div className={styles.info}>
          <h3 className={styles.type}>{formatType(sensorType)}</h3>
          <p className={styles.id}>{sensorId}</p>
        </div>
      </div>
      
      <div className={styles.state}>
        {Object.entries(sensor.properties).map(([key, value]) => (
          <div key={key} className={styles.stateItem}>
            <span className={styles.stateKey}>{key}:</span>
            <span className={styles.stateValue}>{formatStateValue(key, value)}</span>
          </div>
        ))}
      </div>

      <div className={styles.controls}>
        <ToggleSwitch
          checked={sensor.isArmed}
          onChange={handleToggle}
          disabled={isLoading}
          label={sensor.isArmed ? 'Armed' : 'Disarmed'}
        />
      </div>
    </div>
  );
}
