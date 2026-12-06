FROM node:22-alpine

WORKDIR /app


# Copy dependency definitions
COPY package*.json ./


# Install production dependencies
RUN npm ci --omit=dev


# Copy application source
COPY . .


# Run as non-root
USER node


EXPOSE 3000


CMD ["node", "server.js"]