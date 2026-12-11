FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# O Cloud Run injeta PORT (8080 por padrão)
EXPOSE 8080
USER node
CMD ["node", "src/server.js"]
