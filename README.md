# Home Alarm System

A home alarm system that integrates with Home Assistant for real-time sensor monitoring and siren control, with a React PWA frontend and push notifications.

## Architecture

```
├── backend/          # Node.js + Express + Socket.IO + SQLite
│   ├── src/
│   │   ├── services/
│   │   │   ├── alarm.ts          # Alarm state machine + siren control
│   │   │   ├── auth.ts           # Cognito JWT verification middleware
│   │   │   ├── device.ts         # Sensor state + arm/disarm logic
│   │   │   ├── homeassistant.ts  # HA WebSocket API integration
│   │   │   ├── http.ts           # Express routes + Socket.IO server
│   │   │   ├── push.ts           # Web Push (VAPID) notifications
│   │   │   └── store.ts          # SQLite persistence + in-memory cache
│   │   ├── index.ts
│   │   └── types.ts
│   ├── config.json   # Sensor/actuator HA entity IDs
│   └── Dockerfile
├── frontend/         # React 19 + Vite + TypeScript PWA
│   ├── src/
│   │   ├── components/   # UI components (AlarmControl, SensorList, Login, etc.)
│   │   ├── hooks/        # useAlarm, useSensors, useWebSocket, useNotifications
│   │   ├── services/     # API client, WebSocket service
│   │   ├── contexts/     # AuthContext (Cognito)
│   │   └── config/       # Amplify configuration
│   ├── public/           # PWA manifest, service worker, icons
│   └── Dockerfile
├── docker-compose.yml
└── openapi.yaml
```

## Features

- Real-time sensor monitoring via Home Assistant WebSocket API
- Arm/disarm individual sensors
- Alarm system with activate/disable/stop controls
- Siren triggering on alarm conditions
- AWS Cognito authentication (frontend login + backend JWT verification)
- Socket.IO for real-time UI updates with auto-reconnect on app resume
- Web Push notifications (works on iOS PWA when app is closed)
- SQLite persistence with in-memory caching
- PWA: installable, offline-capable, iOS home screen support
- Webhook endpoints for Home Assistant automations (arm/disarm on geofence)
- Docker: separate frontend/backend images, no secrets baked in

## Quick Start

### Docker Compose

1. Copy environment files:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Fill in `backend/.env` with your HA token, Cognito pool, VAPID keys, etc.

3. Fill in `frontend/.env` with your Cognito client config and API URL.

4. Edit `backend/config.json` with your Home Assistant entity IDs.

5. Run:
```bash
docker compose up -d
```

### Local Development

```bash
# Backend (port 3000)
cd backend && npm install && npm start

# Frontend (port 5173)
cd frontend && npm install && npm run dev
```

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `HA_URL` | Home Assistant URL |
| `HA_TOKEN` | HA long-lived access token |
| `WEBHOOK_TOKEN` | Token for HA automation webhooks |
| `COGNITO_REGION` | AWS region for Cognito |
| `COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VAPID_PUBLIC_KEY` | Web Push VAPID public key |
| `VAPID_PRIVATE_KEY` | Web Push VAPID private key |
| `VAPID_SUBJECT` | VAPID subject (mailto: URL) |

Generate VAPID keys: `npx web-push generate-vapid-keys`

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_AWS_REGION` | AWS region |
| `VITE_COGNITO_USER_POOL_ID` | Cognito User Pool ID |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Cognito App Client ID |
| `VITE_API_BASE_URL` | Backend API URL |

## Docker Images

Frontend uses a multi-stage build: builds the Vite app with placeholders, then an Alpine entrypoint replaces them with actual env vars at container startup and copies dist to a mounted volume. No nginx — bring your own reverse proxy.

```bash
# Build for ARM (Raspberry Pi)
docker build --platform linux/arm64 -t home-alarm-backend ./backend
docker build --platform linux/arm64 -t home-alarm-frontend ./frontend
```

## API

See `openapi.yaml` for the full API spec. Key endpoints:

- `GET /api/sensors` — list all sensors with state
- `PUT /api/sensors/:id/arm` / `PUT /api/sensors/:id/disarm`
- `GET /api/alarm` — current alarm state
- `PUT /api/alarm/:action` — activate, disable, or stop
- `POST /api/webhooks/arm` / `POST /api/webhooks/disarm` — HA automation hooks
- `POST /api/push/subscribe` / `DELETE /api/push/unsubscribe` — push notification management
