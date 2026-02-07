import mqtt from 'mqtt';
import { Device } from '../types';

const MQTT_HOST = process.env.MQTT_HOST || 'localhost';
const MQTT_PORT = process.env.MQTT_PORT || '1883';

let client: mqtt.MqttClient | null = null;

export const connect = async () => {
  client = await mqtt.connectAsync(`mqtt://${MQTT_HOST}:${MQTT_PORT}`);
}

export const getClient = () => {
  if (!client) {
    throw new Error('MQTT client not connected');
  }
  return client;
}

export const subscribeToDevicesChanges = async (ids: string[]) => {
  const client = getClient();
  for(const id of ids) {
    await client.subscribeAsync(`zigbee2mqtt/${id}/#`);
  }
}

