import { SensorType, Device } from "../types";
import * as store from "./store";
import * as haService from "./homeassistant";
import { getIO } from "./http";

const alarmTriggers: Record<SensorType, [string, any] | null> = {
  'presence': ["state", "on"],
  'contact': ["state", "on"],  // Contact sensor: on = open (alarm trigger)
  'opening': ["state", "on"],  // Opening sensor: on = open (alarm trigger)
  'siren': ["tamper", true],
  'temperature': null,
  'light': null,
  'switch': null,
}

export const getProperties = (deviceId: string) => {
  return store.getDeviceProperties(deviceId);
}

export const updateProperties = (deviceId: string, newProperties: Device['properties']) => {
  const oldProperties = store.getDeviceProperties(deviceId);
  store.setDeviceProperties(deviceId, newProperties);
  
  // Log property changes
  const changedKeys = Object.keys(newProperties).filter(
    key => oldProperties[key] !== newProperties[key]
  );
  
  if (changedKeys.length > 0) {
    console.log(`  Changed properties for ${deviceId}:`);
    changedKeys.forEach(key => {
      console.log(`    ${key}: ${oldProperties[key]} → ${newProperties[key]}`);
    });
    
    // Emit WebSocket event for sensor update
    const io = getIO();
    if (io) {
      const sockets = io.sockets?.sockets;
      const connectedCount = sockets ? sockets.size : 'unknown';
      console.log(`  📤 Emitting sensor:update to ${connectedCount} connected client(s)`);
      io.emit('sensor:update', {
        sensorId: deviceId,
        state: newProperties,
        isInAlarm: isInAlarm(deviceId, newProperties),
      });
    } else {
      console.log(`  ⚠️  Socket.IO not initialized, cannot emit sensor:update`);
    }
  }
}

export const isArmed = (deviceId: string) => {
  return store.isSensorArmed(deviceId);
}

export const arm = (deviceId: string) => {
  store.armSensor(deviceId);
  
  // Emit WebSocket event
  const io = getIO();
  if (io) {
    io.emit('sensor:update', {
      sensorId: deviceId,
      armed: true
    });
  }
}

export const disarm = (deviceId: string) => {
  store.disarmSensor(deviceId);
  
  // Emit WebSocket event
  const io = getIO();
  if (io) {
    io.emit('sensor:update', {
      sensorId: deviceId,
      armed: false
    });
  }
}


export const isInAlarm = (deviceId: string, newProperties: Device['properties']) => {
  const { type } = store.getDeviceConfig(deviceId);
  const alarmTrigger = alarmTriggers[type];
  if(!alarmTrigger || Object.keys(newProperties).length === 0) {
    return false;
  }
  return newProperties[alarmTrigger[0]] === alarmTrigger[1];
}

export const set = async (deviceId: string, properties: Device['properties']) => {
  // Call Home Assistant service to control the device
  const { type } = store.getDeviceConfig(deviceId);
  
  // Map device type to Home Assistant domain
  const domainMap: Record<string, string> = {
    'siren': 'siren',
    'light': 'light',
    'switch': 'switch',
    'presence': 'binary_sensor',
    'contact': 'binary_sensor',
    'opening': 'binary_sensor',
    'temperature': 'sensor',
  };
  
  const domain = domainMap[type] || 'homeassistant';
  
  // Determine service based on properties
  if (properties.state === 'ON' || properties.state === true) {
    await haService.callService(domain, 'turn_on', { entity_id: deviceId });
  } else if (properties.state === 'OFF' || properties.state === false) {
    await haService.callService(domain, 'turn_off', { entity_id: deviceId });
  } else {
    // For other properties, use generic set service
    await haService.setEntityState(deviceId, properties.state as string, properties);
  }
}


// type === presence
// "alarmTrigger": "{\"occupancy\": { \"const\": true }}" 

// "type": "contact",
// "alarmTrigger": "{\"contact\": { \"const\": true }}"


