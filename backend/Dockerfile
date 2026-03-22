FROM node:20-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and config
COPY src/ ./src/
COPY tsconfig.json ./
COPY config.json ./

# Create data directory for SQLite
RUN mkdir -p data

EXPOSE 3000

# Use tsx (without watch) for production
CMD ["npx", "tsx", "src/index.ts"]
