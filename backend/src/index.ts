import 'dotenv/config'
import * as haService from './services/homeassistant';
import * as store from './services/store';
import * as httpService from './services/http';
import * as deviceService from './services/device';
import * as alarmService from './services/alarm';
import jsonConfig from '../config.json';
import { Device } from './types';

// Initialize devices from config and fetch initial state from Home Assistant
async function initDevices() {
  console.log('Initializing devices...');
  
  for(const device of [...jsonConfig.sensors, ...jsonConfig.actuators]) {
    // Store device config in memory
    store.setDeviceConfig(device.id, device as Device['config']);
    
    // Fetch current state from Home Assistant
    try {
      const properties = await haService.getDeviceProperties(device.id);
      store.setDeviceProperties(device.id, properties);
      console.log(`Loaded state for ${device.id}:`, properties);
    } catch (error) {
      console.error(`Failed to fetch state for ${device.id}:`, error);
      // Initialize with empty properties if fetch fails
      store.setDeviceProperties(device.id, {});
    }
  }
  
  console.log('Devices initialized');
}

async function initAlarm() {
  alarmService.disable();
}

(async () => {
  const server = httpService.startServer();
  
  await initDevices();
  await initAlarm();
  
  // Subscribe to Home Assistant state changes
  haService.subscribeToStateChanges(async (data) => {
    const { entity_id, new_state, old_state } = data;
    
    console.log(`📡 State change received for: ${entity_id}`);
    
    // Check if this entity is one of our monitored sensors
    const isSensor = jsonConfig.sensors.some(s => s.id === entity_id);
    if (!isSensor) {
      console.log(`  ℹ️  Skipping ${entity_id} - not in monitored sensors`);
      return;
    }
    if (!new_state) {
      console.log(`  ⚠️  No new_state for ${entity_id}`);
      return;
    }
    
    const properties = {
      ...new_state.attributes,
      state: new_state.state,
    };

    // Log state change
    console.log(`[${new Date().toISOString()}] State change for ${entity_id}:`);
    console.log(`  Old state: ${old_state?.state || 'unknown'}`);
    console.log(`  New state: ${new_state.state}`);
    console.log(`  Properties:`, JSON.stringify(properties, null, 2));

    deviceService.updateProperties(entity_id, properties);

    if(deviceService.isArmed(entity_id)) {
      console.log(`  ⚠️  Sensor ${entity_id} is ARMED - checking alarm conditions...`);
      if(deviceService.isInAlarm(entity_id, properties)) {
        console.log(`  🚨 ALARM TRIGGERED by ${entity_id}!`);
        if(alarmService.getState() == 'ACTIVE') {
          await alarmService.ring();
        } else {
          console.log(`  ℹ️  Alarm system not ACTIVE (current state: ${alarmService.getState()}), not ringing`);
        }
      }
    }
  });
  
  console.log('Home alarm system started');
})();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  store.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');
  store.close();
  process.exit(0);
});


