import { renderMissingResponseError } from './../../node_modules/worker-factory/src/helpers/error-renderers';
import * as db from "./db";
import jsonConfig from '../../config.json';

async function getAlarmActuators() {
  return jsonConfig.actuators.filter(a => a.type === 'siren').map(a => a.id);
}

export const activate = async () => {
  // set alarm state to ACTIVE in db
  await db.setAlarmState('ACTIVE');
  const ids = await getAlarmActuators();
  console.log("Alarm Stopped!!!");
  // disable ringing!!!

}

export const disable = async () => {
  // set alarm state to INACTIVE in db
  await db.setAlarmState('INACTIVE');
  const ids = await getAlarmActuators();
  console.log("Alarm Stopped!!!");
  // disable ringing!!!
}

export const ring = async () => {
  // set alarm state to ALARM in db
  await db.setAlarmState('ALARM');
  const ids = await getAlarmActuators();

  console.log("Alarm ringing!!!");
//   Can be set by publishing to zigbee2mqtt/FRIENDLY_NAME/set with payload {"warning": {"mode": VALUE, "level": VALUE, "strobe_level": VALUE, "strobe": VALUE, "strobe_duty_cycle": VALUE, "duration": VALUE}}

// mode (enum): Mode of the warning (sound effect) allowed values: stop, burglar, fire, emergency, police_panic, fire_panic, emergency_panic
// level (enum): Sound level allowed values: low, medium, high, very_high
// strobe_level (enum): Intensity of the strobe allowed values: low, medium, high, very_high
// strobe (binary): Turn on/off the strobe (light) during warning allowed values: true or false
// strobe_duty_cycle (numeric): Length of the flash cycle max value is 10
// duration (numeric): Duration in seconds of the alarm unit is s

// Can be set by publishing to zigbee2mqtt/FRIENDLY_NAME/set with payload {"warning": {"mode": VALUE, "level": VALUE, "strobe_level": VALUE, "strobe": VALUE, "strobe_duty_cycle": VALUE, "duration": VALUE}}

// mode (enum): Mode of the warning (sound effect) allowed values: stop, burglar, fire, emergency, police_panic, fire_panic, emergency_panic
// level (enum): Sound level allowed values: low, medium, high, very_high
// strobe_level (enum): Intensity of the strobe allowed values: low, medium, high, very_high
// strobe (binary): Turn on/off the strobe (light) during warning allowed values: true or false
// strobe_duty_cycle (numeric): Length of the flash cycle max value is 10
// duration (numeric): Duration in seconds of the alarm unit is s


}

export const getState = async () => {
  // get alarm state from db
  return await db.getAlarmState();
}