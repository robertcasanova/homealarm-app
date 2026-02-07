import express from 'express';
import * as db from './db';
import * as deviceService from './device';
import * as alarmService from './alarm';
import config from '../../config.json';
import { AlarmState } from '../types';


const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());

app.get('/sensors', async (req, res) => {
  // return all sensors from config
  const sensors = [];
  for(const sensor of config.sensors) {
    const isArmed = await deviceService.isArmed(sensor.id);
    const properties = await deviceService.getProperties(sensor.id);
    const isInAlarm = await deviceService.isInAlarm(sensor.id, properties);
    sensors.push({
      id: sensor.id,
      isArmed,
      isInAlarm,
      properties
    });
  }
  return res.json(sensors);
});


app.get('/alarm', async (req, res) => {
  // return alarm state (ALARM/ACTIVE/INACTIVE)
  const alarmState = await db.getAlarmState();
  return res.json({ state: alarmState });
})

app.put('/sensors/:id/arm', async (req, res) => {
  const { id } = req.params;
  // arm the sensor with id
  await deviceService.arm(id);
  return res.sendStatus(204);
})
app.put('/sensors/:id/disarm', async (req, res) => {
  const { id } = req.params;
  // arm the sensor with id
  await deviceService.disarm(id);
  return res.sendStatus(204);
})

app.put('/alarm/:action', async (req, res) => {
  const { action } = req.params;

  if(action === 'activate') {
    await alarmService.activate();
    return res.sendStatus(204);
  }
  if(action === 'disable') {
    await alarmService.disable();
    return res.sendStatus(204);
  }
  return res.status(400).json({ error: 'Invalid action' });
})

export const startServer = () =>
  app.listen(PORT, () => {
    console.log(`Example app listening on port ${PORT}`)
  })