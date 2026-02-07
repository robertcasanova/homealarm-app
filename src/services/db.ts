import Keyv from "@keyv/sqlite";
import path from "path";
import { AlarmState, Device, Sensor } from "../types";

const dbPath = path.resolve(__dirname, "..", "..", "data", "db.sqlite");
const db = new Keyv(`sqlite://${dbPath}`);

console.log(`Database initialized at ${dbPath}`);

export const updateDeviceProperties = async (
  id: string,
  properties: Device["properties"]
) => {
  const key = getDevicePropertiesKey(id);
  await db.set(key, JSON.stringify(properties));
};

export const updateDeviceConfig = async (
  id: string,
  config: Device["config"]
) => {
  const key = getDeviceConfigKey(id);
  await db.set(key, JSON.stringify(config));
};

export const readDeviceProperties = async (id: string) => {
  const key = getDevicePropertiesKey(id);
  const data = await db.get<string>(key);
  if(!data) {
    return {};
  }
  return JSON.parse(data) as Device["properties"];
};

export const readDeviceConfig = async (id: string) => {
  const key = getDeviceConfigKey(id);
  const data = await db.get<string>(key);
  if(!data) {
    throw Error(`Device config not found for id ${id}`);
  }
  return JSON.parse(data) as Device["config"];
}

export const armSensor = async (id: string) => {
  const key = getDeviceArmedKey(id);
  await db.set(key, "true");
};

export const disarmSensor = async (id: string) => {
  const key = getDeviceArmedKey(id);
  await db.set(key, "false");
};

export const setAlarmState = async (state: AlarmState) => {
  const key = getAlarmStateKey();
  await db.set(key, state);
}

export const getAlarmState = async () => {
  const key = getAlarmStateKey();
  const data = await db.get<AlarmState>(key);
  return data || "INACTIVE";
}

export const isSensorArmed = async (id: string) => {
  const key = getDeviceArmedKey(id);
  const data = await db.get<string>(key);
  return data === "true";
};

function getDeviceConfigKey(id: string) {
  return `device:${id}:config`;
}
function getDevicePropertiesKey(id: string) {
  return `device:${id}:properties`;
}
function getDeviceArmedKey(id: string) {
  return `device:${id}:armed`;
}

function getAlarmStateKey() {
  return `alarmState`; // ALARM / ACTIVE / INACTIVE
}
