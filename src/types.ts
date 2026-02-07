export type SensorType = 'presence' | 'temperature' | 'contact' | 'siren';

export interface Sensor {
  config: {
    "id": string,
    "type": SensorType,
  },
  properties: Record<string, unknown>;
  isArmed: boolean;
}

export interface Actuator {
  config: {
    "id": string,
    "type": SensorType,
  },
  properties: Record<string, unknown>;
}

export type Device = Sensor | Actuator;

export type AlarmState = 'ALARM' | 'ACTIVE' | 'INACTIVE';