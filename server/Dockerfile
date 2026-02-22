# Moonside Server Docker Image
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package.json ./
RUN npm install --production

# Copy source code
COPY src/ ./src/
COPY .env.example ./.env.example

# Create data directory
RUN mkdir -p /app/data /app/uploads

# Expose port
EXPOSE 1111

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:1111/health || exit 1

# Start server
CMD ["node", "src/index.js"]
