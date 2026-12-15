# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production
ENV STATIC_DIR=/app/dist
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY server ./server
COPY public/admin.html ./dist/admin.html
RUN mkdir -p /data/media /data/apk && chown -R node:node /app /data
USER node
EXPOSE 8080
CMD ["node", "server/index.mjs"]
