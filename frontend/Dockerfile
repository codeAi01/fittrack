FROM node:20-slim

WORKDIR /app

COPY package*.json ./

# Clean npm install
RUN npm install

COPY . .

# Expose Vite Port
EXPOSE 3000

# Run in Dev mode exposing all interfaces (host: true is handled in vite.config.ts)
CMD ["npm", "run", "dev"]
