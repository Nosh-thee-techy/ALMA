# Rieraa web — Node SSR for Fly (not the Cloudflare nitro default).
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
# Lockfile can lag Windows npm; install (not ci) so Fly Linux can resolve.
RUN npm install --no-audit --no-fund

COPY . .
ARG VITE_ALMA_ENGINE_URL=https://rieraa-engine.fly.dev
ENV VITE_ALMA_ENGINE_URL=$VITE_ALMA_ENGINE_URL
ENV ALMA_ENGINE_URL=$VITE_ALMA_ENGINE_URL
ENV NITRO_PRESET=node-server

RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0
ENV NITRO_PRESET=node-server

COPY --from=build /app/.output /app/.output
COPY --from=build /app/package.json /app/package.json

EXPOSE 8080
CMD ["node", ".output/server/index.mjs"]
