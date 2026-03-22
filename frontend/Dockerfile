# --- Build stage ---
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build with placeholder values that will be replaced at runtime
ENV VITE_AWS_REGION=__VITE_AWS_REGION__
ENV VITE_COGNITO_USER_POOL_ID=__VITE_COGNITO_USER_POOL_ID__
ENV VITE_COGNITO_USER_POOL_CLIENT_ID=__VITE_COGNITO_USER_POOL_CLIENT_ID__
ENV VITE_API_BASE_URL=__VITE_API_BASE_URL__

RUN npm run build

# --- Production stage ---
FROM alpine:3.20

RUN apk add --no-cache findutils sed

# Store built assets in a staging dir (not /dist, which gets overlaid by volume)
COPY --from=builder /app/dist /app/dist
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

VOLUME ["/dist"]

ENTRYPOINT ["/docker-entrypoint.sh"]
# Container exits after env injection — volume retains the files
CMD ["echo", "Frontend assets ready in /dist"]
