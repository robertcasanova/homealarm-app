import 'dotenv/config'
import * as mqttService from './services/mqtt';
import * as dbService from './services/db';
import * as httpService from './services/http';
import * as deviceService from './services/device';
import * as alarmService from './services/alarm';
import * as utils from './utils';
import jsonConfig from '../config.json';


// TODO: express server to expose SET ARM/DISARM device
// GET device 

async function evaluateAlarmState() {
  // Read from DB all device properties and rules that must match to know if a 
  // a device type is in alarm state
}

// Init DB with device config and properties
async function initDevices() {
  for(const device of [...jsonConfig.sensors, ...jsonConfig.actuators]) {
    // const properties = await deviceService.getProperties(device.id);
    await dbService.updateDeviceConfig(device.id, device as Device['config']);
    // await dbService.updateDeviceProperties(device.id, properties);
  }
}

async function initAlarm() {
  await alarmService.disable();
}

(async () => {
  await httpService.startServer();
  await mqttService.connect();
  await mqttService.subscribeToDevicesChanges(jsonConfig.sensors.map(s => s.id));
  
  await initDevices();
  await initAlarm();
  
  
  mqttService.getClient().on('message', async (topic, message) => {
    const deviceId = utils.getDeviceFromTopic(topic);
    const properties = JSON.parse(message.toString());

    await deviceService.updateProperties(deviceId,properties);

    // TODO: should I consider if the Alarm is ringing???
    if(await deviceService.isArmed(deviceId)) {
      if(await deviceService.isInAlarm(deviceId, properties)) {
        if(await alarmService.getState() == 'ACTIVE') {
          await alarmService.ring();
        }
      }
    }
  })
})();


