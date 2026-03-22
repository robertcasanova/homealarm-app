import type { Sensor, SensorType } from '../types';
import { SensorCard } from './SensorCard';
import styles from './SensorList.module.css';

interface SensorListProps {
  sensors: Sensor[];
  onToggleSensor: (sensorId: string, armed: boolean) => Promise<void>;
}

export function SensorList({ sensors, onToggleSensor }: SensorListProps) {
  // Group sensors by type
  const groupedSensors = sensors.reduce((groups, sensor) => {
    const type = sensor.config?.type || sensor.type;
    if (!groups[type]) {
      groups[type] = [];
    }
    groups[type].push(sensor);
    return groups;
  }, {} as Record<SensorType, Sensor[]>);

  // Sort groups by type name
  const sortedTypes = Object.keys(groupedSensors).sort() as SensorType[];

  // Handle empty state
  if (sensors.length === 0) {
    return (
      <div className={styles.empty}>
        <p className={styles.emptyText}>No sensors available</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {sortedTypes.map((type) => (
        <div key={type} className={styles.group}>
          <h2 className={styles.groupTitle}>
            {type.charAt(0).toUpperCase() + type.slice(1)} Sensors
          </h2>
          <div className={styles.grid}>
            {groupedSensors[type].map((sensor) => {
              const sensorId = sensor.config?.id || sensor.id;
              return (
                <SensorCard
                  key={sensorId}
                  sensor={sensor}
                  onToggle={(armed) => onToggleSensor(sensorId, armed)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
