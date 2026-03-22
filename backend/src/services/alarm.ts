import * as store from "./store";
import * as haService from "./homeassistant";
import * as pushService from "./push";
import { getIO } from "./http";
import jsonConfig from '../../config.json';

function getAlarmActuators() {
  return jsonConfig.actuators.filter(a => a.type === 'siren').map(a => a.id);
}

export const activate = () => {
  store.setAlarmState('ACTIVE');
  console.log("✅ Alarm Activated!");
  
  const io = getIO();
  if (io) {
    io.emit('alarm:update', { state: 'ACTIVE' });
  }
}

export const disable = async () => {
  store.setAlarmState('INACTIVE');
  console.log("🔕 Alarm Disabled!");
  
  const sirenIds = getAlarmActuators();
  for (const sirenId of sirenIds) {
    try {
      await haService.callService('siren', 'turn_off', { entity_id: sirenId });
      console.log(`  Stopped siren: ${sirenId}`);
    } catch (error) {
      console.error(`  Failed to stop siren ${sirenId}:`, error);
    }
  }
  
  const io = getIO();
  if (io) {
    io.emit('alarm:update', { state: 'INACTIVE' });
  }
}

export const ring = async () => {
  store.setAlarmState('ALARM');
  
  console.log("🚨🚨🚨 ALARM RINGING! 🚨🚨🚨");
  
  const io = getIO();
  if (io) {
    io.emit('alarm:update', { state: 'ALARM' });
  }

  // Send push notification to all subscribers
  pushService.sendToAll({
    title: '🚨 Alarm Triggered!',
    body: 'Your alarm system has been triggered. Check the app immediately.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'alarm-triggered',
    requireInteraction: true,
  }).catch(err => console.error('Push notification error:', err));
  
  const sirenIds = getAlarmActuators();
  
  if (sirenIds.length === 0) {
    console.warn("⚠️  No sirens configured in actuators!");
    return;
  }
  
  for (const sirenId of sirenIds) {
    try {
      console.log(`  Triggering siren: ${sirenId}`);
      
      // Call siren.turn_on with proper parameters
      await haService.callService('siren', 'turn_on', {
        entity_id: sirenId,
        tone: '1',  // Burglar tone
        volume_level: 1.0,  // Max volume
        duration: 300  // 5 minutes
      });
      
      console.log(`  ✅ Siren ${sirenId} activated with burglar tone`);
    } catch (error) {
      console.error(`  ❌ Failed to trigger siren ${sirenId}:`, error);
    }
  }
}

export const stop = async () => {
  const previousState = store.getAlarmState();
  
  if (previousState === 'ALARM') {
    console.log("🔕 Stopping alarm...");
    
    // Stop all sirens
    const sirenIds = getAlarmActuators();
    for (const sirenId of sirenIds) {
      try {
        await haService.callService('siren', 'turn_off', { entity_id: sirenId });
        console.log(`  Stopped siren: ${sirenId}`);
      } catch (error) {
        console.error(`  Failed to stop siren ${sirenId}:`, error);
      }
    }
  }
  
  // Return to ACTIVE state (still armed, but not ringing)
  store.setAlarmState('ACTIVE');
  console.log("✅ Alarm stopped (still ACTIVE)");
  
  const io = getIO();
  if (io) {
    io.emit('alarm:update', { state: 'ACTIVE' });
  }
}

export const getState = () => {
  return store.getAlarmState();
}