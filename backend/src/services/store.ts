import Database from 'better-sqlite3';
import { AlarmState, Device } from "../types";
import path from 'path';

interface DeviceState {
  config: Device['config'];
  properties: Device['properties'];
  isArmed: boolean;
}

// Initialize SQLite database
const dbPath = path.join(process.cwd(), 'data', 'db.sqlite');
const db = new Database(dbPath);

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    properties TEXT NOT NULL,
    is_armed INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS alarm_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    state TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Initialize alarm state if not exists
  INSERT OR IGNORE INTO alarm_state (id, state) VALUES (1, 'INACTIVE');
`);

// Prepared statements for better performance
const stmts = {
  getDevice: db.prepare('SELECT * FROM devices WHERE id = ?'),
  upsertDevice: db.prepare(`
    INSERT INTO devices (id, type, properties, is_armed, updated_at)
    VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      type = excluded.type,
      properties = excluded.properties,
      is_armed = excluded.is_armed,
      updated_at = CURRENT_TIMESTAMP
  `),
  updateProperties: db.prepare(`
    UPDATE devices SET properties = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `),
  updateArmed: db.prepare(`
    UPDATE devices SET is_armed = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
  `),
  getAllDevices: db.prepare('SELECT * FROM devices'),
  getAlarmState: db.prepare('SELECT state FROM alarm_state WHERE id = 1'),
  setAlarmState: db.prepare('UPDATE alarm_state SET state = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1'),
  addPushSub: db.prepare('INSERT OR REPLACE INTO push_subscriptions (endpoint, p256dh, auth) VALUES (?, ?, ?)'),
  removePushSub: db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?'),
  getAllPushSubs: db.prepare('SELECT * FROM push_subscriptions'),
};

// In-memory cache for fast access
const devices = new Map<string, DeviceState>();
let alarmState: AlarmState = 'INACTIVE';

// Load initial state from database
const loadFromDatabase = () => {
  const rows = stmts.getAllDevices.all() as any[];
  rows.forEach(row => {
    devices.set(row.id, {
      config: { id: row.id, type: row.type },
      properties: JSON.parse(row.properties),
      isArmed: row.is_armed === 1,
    });
  });

  const alarmRow = stmts.getAlarmState.get() as any;
  if (alarmRow) {
    alarmState = alarmRow.state as AlarmState;
  }
};

// Initialize from database
loadFromDatabase();

// Device operations
export const setDeviceConfig = (id: string, config: Device['config']) => {
  const existing = devices.get(id) || { config, properties: {}, isArmed: false };
  const updated = { ...existing, config };
  devices.set(id, updated);
  
  // Persist to database
  stmts.upsertDevice.run(
    id,
    config.type,
    JSON.stringify(updated.properties),
    updated.isArmed ? 1 : 0
  );
};

export const getDeviceConfig = (id: string): Device['config'] => {
  const device = devices.get(id);
  if (!device) {
    throw new Error(`Device config not found for id ${id}`);
  }
  return device.config;
};

export const setDeviceProperties = (id: string, properties: Device['properties']) => {
  const existing = devices.get(id);
  if (!existing) {
    throw new Error(`Device not found: ${id}`);
  }
  const updated = { ...existing, properties };
  devices.set(id, updated);
  
  // Persist to database
  stmts.updateProperties.run(JSON.stringify(properties), id);
};

export const getDeviceProperties = (id: string): Device['properties'] => {
  const device = devices.get(id);
  return device?.properties || {};
};

export const armSensor = (id: string) => {
  const existing = devices.get(id);
  if (!existing) {
    throw new Error(`Device not found: ${id}`);
  }
  const updated = { ...existing, isArmed: true };
  devices.set(id, updated);
  
  // Persist to database
  stmts.updateArmed.run(1, id);
};

export const disarmSensor = (id: string) => {
  const existing = devices.get(id);
  if (!existing) {
    throw new Error(`Device not found: ${id}`);
  }
  const updated = { ...existing, isArmed: false };
  devices.set(id, updated);
  
  // Persist to database
  stmts.updateArmed.run(0, id);
};

export const isSensorArmed = (id: string): boolean => {
  const device = devices.get(id);
  return device?.isArmed || false;
};

// Alarm operations
export const setAlarmState = (state: AlarmState) => {
  alarmState = state;
  
  // Persist to database
  stmts.setAlarmState.run(state);
};

export const getAlarmState = (): AlarmState => {
  return alarmState;
};

// Utility
export const getAllDevices = () => {
  return Array.from(devices.entries()).map(([id, state]) => ({ id, ...state }));
};

// Push subscription operations
export const addPushSubscription = (sub: { endpoint: string; keys: { p256dh: string; auth: string } }) => {
  stmts.addPushSub.run(sub.endpoint, sub.keys.p256dh, sub.keys.auth);
};

export const removePushSubscription = (endpoint: string) => {
  stmts.removePushSub.run(endpoint);
};

export const getPushSubscriptions = (): Array<{ endpoint: string; keys: { p256dh: string; auth: string } }> => {
  const rows = stmts.getAllPushSubs.all() as any[];
  return rows.map(r => ({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }));
};

// Graceful shutdown
export const close = () => {
  db.close();
};
