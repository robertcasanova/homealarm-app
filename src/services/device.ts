import { SensorType, Device } from "../types";
import * as db from "./db";
import * as mqttService from "./mqtt";

const alarmTriggers:Record<SensorType, [string, boolean] | null> = {
  'presence': ["occupancy", true],
  'contact': ["contact", false],
  'siren' : ["tamper", true],
  'temperature': null,
}

export const getProperties = async (deviceId: string) => {
  return await db.readDeviceProperties(deviceId);
}

export const updateProperties = async (deviceId: string, newProperties: Device['properties']) => {
  // update device properties in db
  await db.updateDeviceProperties(deviceId, newProperties);
}

export const isArmed = async (deviceId: string) => {
  return await db.isSensorArmed(deviceId);
}

export const arm = async (deviceId: string) => {
  await db.armSensor(deviceId);
}

export const disarm = async (deviceId: string) => {
  await db.disarmSensor(deviceId);
}


export const isInAlarm = async (deviceId: string, newProperties: Device['properties']) => {
  const { type } = await db.readDeviceConfig(deviceId);
  const alarmTrigger = alarmTriggers[type];
  if(!alarmTrigger || Object.keys(newProperties).length === 0) {
    return false;
  }
  return newProperties[alarmTrigger[0]] === alarmTrigger[1];
}

export const set = async (deviceId: string, properties: Device['properties']) => {
  // send SET command to device via MQTT 
  await mqttService.getClient().publish(`zigbee2mqtt/${deviceId}/set`, JSON.stringify(properties));
}


// type === presence
// "alarmTrigger": "{\"occupancy\": { \"const\": true }}" 

// "type": "contact",
// "alarmTrigger": "{\"contact\": { \"const\": true }}"


