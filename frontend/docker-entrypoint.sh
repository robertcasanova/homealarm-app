#!/bin/sh
set -e

# Copy built assets from staging dir into the mounted volume
cp -r /app/dist/* /dist/

# Ensure files are world-readable so nginx/reverse proxy can serve them
chmod -R o+rX /dist/

# Replace placeholder values with actual environment variables
find /dist/assets -name '*.js' -exec sed -i \
  -e "s|__VITE_AWS_REGION__|${VITE_AWS_REGION:-eu-west-1}|g" \
  -e "s|__VITE_COGNITO_USER_POOL_ID__|${VITE_COGNITO_USER_POOL_ID:-}|g" \
  -e "s|__VITE_COGNITO_USER_POOL_CLIENT_ID__|${VITE_COGNITO_USER_POOL_CLIENT_ID:-}|g" \
  -e "s|__VITE_API_BASE_URL__|${VITE_API_BASE_URL:-http://localhost:3000}|g" \
  {} +

echo "Frontend assets ready in /dist"

exec "$@"
