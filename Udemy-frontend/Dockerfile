# The Next.js app (production build). Used by docker-compose.yml in Udemy-Backend, profile "full".
# Build context: this folder (Udemy-frontend).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# NEXT_PUBLIC_* values are written into the browser code when the app is built, so they are build arguments.
ARG NEXT_PUBLIC_KNOCK_PUBLIC_API_KEY=""
ARG NEXT_PUBLIC_KNOCK_FEED_CHANNEL_ID=""
ENV NEXT_PUBLIC_KNOCK_PUBLIC_API_KEY=$NEXT_PUBLIC_KNOCK_PUBLIC_API_KEY \
    NEXT_PUBLIC_KNOCK_FEED_CHANNEL_ID=$NEXT_PUBLIC_KNOCK_FEED_CHANNEL_ID
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
RUN addgroup -S app && adduser -S app -G app
# "standalone" output: the server and only the files it needs.
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 3000
CMD ["node", "server.js"]
