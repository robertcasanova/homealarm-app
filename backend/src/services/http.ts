import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import * as store from './store';
import * as deviceService from './device';
import * as alarmService from './alarm';
import * as haService from './homeassistant';
import * as pushService from './push';
import { requireAuth, verifyToken } from './auth';
import config from '../../config.json';

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

// CORS configuration - allow all origins in development
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Initialize Socket.IO - allow all origins in development
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST']
  },
  allowEIO3: true, // Allow Engine.IO v3 clients
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Socket.IO connection handling
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
  if (!token) {
    return next(new Error('Authentication required'));
  }
  try {
    const decoded = await verifyToken(token);
    (socket as any).user = decoded;
    next();
  } catch (err: any) {
    console.warn('Socket.IO auth failed:', err.message);
    next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  console.log(`✅ Socket.IO client connected: ${socket.id}`);
  
  socket.on('disconnect', (reason) => {
    console.log(`❌ Socket.IO client disconnected: ${socket.id} (${reason})`);
  });
});

// Log Socket.IO engine errors
io.engine.on('connection_error', (err: any) => {
  console.error('Socket.IO engine error:', err.message || err);
});

// Export io for use in other modules
export { io };

// Getter function for io — avoids circular dependency issues with require()
export function getIO(): SocketIOServer {
  return io;
}

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Debug endpoint to verify Socket.IO state
app.get('/api/debug/sockets', (req, res) => {
  const sockets = io.sockets?.sockets;
  const connectedCount = sockets ? sockets.size : 'unknown';
  const socketIds = sockets ? Array.from(sockets.keys()) : [];
  res.json({ connectedCount, socketIds });
});

// Debug endpoint to test emit
app.post('/api/debug/emit', (req, res) => {
  const connectedCount = io.sockets?.sockets?.size ?? 0;
  console.log(`🧪 Debug emit to ${connectedCount} client(s)`);
  io.emit('sensor:update', {
    sensorId: 'debug-test',
    state: { state: 'on', test: true },
    isInAlarm: false,
  });
  res.json({ emitted: true, connectedCount });
});

// Debug endpoint to check push subscriptions and send test push
app.get('/api/debug/push', (req, res) => {
  const subs = store.getPushSubscriptions();
  res.json({ subscriptionCount: subs.length, subscriptions: subs.map(s => ({ endpoint: s.endpoint.slice(0, 80) + '...' })) });
});

app.post('/api/debug/push', async (req, res) => {
  try {
    const subs = store.getPushSubscriptions();
    console.log(`🧪 Debug push to ${subs.length} subscription(s)`);
    await pushService.sendToAll({
      title: '🧪 Test Push Notification',
      body: 'If you see this, push notifications are working!',
      icon: '/icon-192.png',
      tag: 'test-push',
    });
    res.json({ sent: true, subscriptionCount: subs.length });
  } catch (err: any) {
    console.error('Debug push error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Debug endpoint to receive frontend logs
app.post('/api/debug/log', (req, res) => {
  const { message, data } = req.body || {};
  console.log(`📱 [Frontend] ${message}`, data ? JSON.stringify(data) : '');
  res.sendStatus(204);
});

// All /api routes below require a valid Cognito JWT (except health and webhooks)
app.use('/api/sensors', requireAuth);
app.use('/api/alarm', requireAuth);

app.get('/api/sensors', async (req, res) => {
  console.log('GET /api/sensors - Starting...');
  try {
    const sensors = [];
    
    for(const sensor of config.sensors) {
      console.log(`  Processing sensor: ${sensor.id}`);
      const isArmed = deviceService.isArmed(sensor.id);
      const properties = deviceService.getProperties(sensor.id);
      const isInAlarm = deviceService.isInAlarm(sensor.id, properties);
      
      let freshProperties = properties;
      if (req.query.refresh === 'true') {
        try {
          freshProperties = await haService.getDeviceProperties(sensor.id);
          deviceService.updateProperties(sensor.id, freshProperties);
        } catch (error) {
          console.error(`Failed to refresh state for ${sensor.id}:`, error);
        }
      }
      
      sensors.push({
        id: sensor.id,
        type: sensor.type,
        isArmed,
        isInAlarm,
        properties: freshProperties
      });
    }
    
    console.log('GET /api/sensors - Sending response');
    return res.json(sensors);
  } catch (error) {
    console.error('Error in /api/sensors endpoint:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/alarm', (req, res) => {
  try {
    const alarmState = store.getAlarmState();
    return res.json({ state: alarmState });
  } catch (error) {
    console.error('Error in /api/alarm endpoint:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
})

app.put('/api/sensors/:id/arm', (req, res) => {
  try {
    const { id } = req.params;
    const sensorExists = config.sensors.some(s => s.id === id);
    if (!sensorExists) {
      return res.status(404).json({ error: `Sensor ${id} not found in config` });
    }
    deviceService.arm(id);
    console.log(`✅ Armed sensor: ${id}`);
    return res.sendStatus(204);
  } catch (error) {
    console.error('Error arming sensor:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
})

app.put('/api/sensors/:id/disarm', (req, res) => {
  try {
    const { id } = req.params;
    const sensorExists = config.sensors.some(s => s.id === id);
    if (!sensorExists) {
      return res.status(404).json({ error: `Sensor ${id} not found in config` });
    }
    deviceService.disarm(id);
    console.log(`🔓 Disarmed sensor: ${id}`);
    return res.sendStatus(204);
  } catch (error) {
    console.error('Error disarming sensor:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
})

app.put('/api/alarm/:action', async (req, res) => {
  try {
    const { action } = req.params;
    if(action === 'activate') {
      alarmService.activate();
      return res.sendStatus(204);
    }
    if(action === 'disable') {
      alarmService.disable();
      return res.sendStatus(204);
    }
    if(action === 'stop') {
      await alarmService.stop();
      return res.sendStatus(204);
    }
    return res.status(400).json({ error: 'Invalid action. Use: activate, disable, or stop' });
  } catch (error) {
    console.error('Error in /api/alarm/:action endpoint:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
})

// --- Push notification endpoints ---
app.use('/api/push', requireAuth);

// Get VAPID public key (frontend needs this to subscribe)
app.get('/api/push/vapid-public-key', (req, res) => {
  res.json({ publicKey: pushService.getPublicKey() });
});

// Subscribe to push notifications
app.post('/api/push/subscribe', (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ error: 'Invalid subscription data' });
    }
    pushService.addSubscription({ endpoint, keys });
    console.log(`🔔 Push subscription added: ${endpoint.slice(0, 60)}...`);
    return res.sendStatus(201);
  } catch (error) {
    console.error('Error adding push subscription:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Unsubscribe from push notifications
app.delete('/api/push/unsubscribe', (req, res) => {
  try {
    const endpoint = req.query.endpoint as string;
    if (!endpoint) {
      return res.status(400).json({ error: 'Missing endpoint parameter' });
    }
    pushService.removeSubscription(endpoint);
    console.log(`🔕 Push subscription removed`);
    return res.sendStatus(204);
  } catch (error) {
    console.error('Error removing push subscription:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Webhook endpoints for Home Assistant automation
// These use simple token authentication for security
const WEBHOOK_TOKEN = process.env.WEBHOOK_TOKEN || 'change-me-in-production';

// Middleware to verify webhook token
const verifyWebhookToken = (req: any, res: any, next: any) => {
  const token = req.headers['authorization']?.replace('Bearer ', '') || req.query.token;
  
  if (!token || token !== WEBHOOK_TOKEN) {
    console.warn('Unauthorized webhook attempt');
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

// Webhook: Arm alarm when leaving home
app.post('/api/webhooks/arm', verifyWebhookToken, async (req, res) => {
  try {
    console.log('🏠 Webhook: Arming alarm (leaving home)');
    alarmService.activate();
    
    // Optionally arm all sensors
    const armAllSensors = req.body?.armAllSensors !== false;
    if (armAllSensors) {
      for (const sensor of config.sensors) {
        deviceService.arm(sensor.id);
        console.log(`  ✅ Armed sensor: ${sensor.id}`);
      }
    }
    
    return res.json({ 
      success: true, 
      message: 'Alarm activated',
      state: 'ACTIVE',
      sensorsArmed: armAllSensors ? config.sensors.length : 0
    });
  } catch (error) {
    console.error('Error in webhook /arm:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Webhook: Disarm alarm when arriving home
app.post('/api/webhooks/disarm', verifyWebhookToken, async (req, res) => {
  try {
    console.log('🏠 Webhook: Disarming alarm (arriving home)');
    await alarmService.disable();
    
    // Optionally disarm all sensors
    const disarmAllSensors = req.body?.disarmAllSensors !== false;
    if (disarmAllSensors) {
      for (const sensor of config.sensors) {
        deviceService.disarm(sensor.id);
        console.log(`  🔓 Disarmed sensor: ${sensor.id}`);
      }
    }
    
    return res.json({ 
      success: true, 
      message: 'Alarm disabled',
      state: 'INACTIVE',
      sensorsDisarmed: disarmAllSensors ? config.sensors.length : 0
    });
  } catch (error) {
    console.error('Error in webhook /disarm:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export const startServer = () => {
  httpServer.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`HTTP + Socket.IO server listening on 0.0.0.0:${PORT}`)
  });
  
  return httpServer;
}
