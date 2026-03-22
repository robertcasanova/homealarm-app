import clsx from 'clsx';
import type { AlarmState } from '../types';
import styles from './AlarmControl.module.css';

interface AlarmControlProps {
  alarmState: AlarmState | null;
  onActivate: () => Promise<void>;
  onDisable: () => Promise<void>;
  onStop: () => Promise<void>;
  isLoading?: boolean;
}

export function AlarmControl({
  alarmState,
  onActivate,
  onDisable,
  onStop,
  isLoading = false
}: AlarmControlProps) {
  const getStateDisplay = () => {
    if (!alarmState) return 'Loading...';
    
    const displays: Record<AlarmState, string> = {
      ALARM: '🚨 ALARM',
      ACTIVE: '✓ Armed',
      INACTIVE: '○ Disarmed'
    };
    return displays[alarmState];
  };

  const getStateDescription = () => {
    if (!alarmState) return 'Connecting to alarm system...';
    
    const descriptions: Record<AlarmState, string> = {
      ALARM: 'Alarm is ringing! Take action immediately.',
      ACTIVE: 'System is armed and monitoring.',
      INACTIVE: 'System is disarmed.'
    };
    return descriptions[alarmState];
  };

  return (
    <div className={styles.container}>
      <div className={clsx(
        styles.stateDisplay,
        alarmState && styles[`state${alarmState}`]
      )}>
        <h1 className={styles.stateText}>{getStateDisplay()}</h1>
        <p className={styles.stateDescription}>{getStateDescription()}</p>
      </div>

      <div className={styles.controls}>
        <button
          className={clsx(styles.button, styles.activateButton)}
          onClick={onActivate}
          disabled={isLoading || alarmState === 'ACTIVE'}
          aria-label="Activate alarm system"
        >
          Activate
        </button>
        
        <button
          className={clsx(styles.button, styles.disableButton)}
          onClick={onDisable}
          disabled={isLoading || alarmState === 'INACTIVE'}
          aria-label="Disable alarm system"
        >
          Disable
        </button>
        
        <button
          className={clsx(styles.button, styles.stopButton)}
          onClick={onStop}
          disabled={isLoading || alarmState !== 'ALARM'}
          aria-label="Stop alarm"
        >
          Stop Alarm
        </button>
      </div>
    </div>
  );
}
