# Self-hosted storefront template. Built on the server itself; NEXT_PUBLIC_*
# values are baked into the browser bundle at build time, so they are build
# args rather than runtime env (changing one means rebuilding the image).
# Several stores share this one container: the Host header picks the store, and
# the storefront router (deploy/aws/storefront-router in the backend repo)
# picks which template's container gets the request.
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# `npm install`, not `npm ci`: the lock file can lag package.json by a few
# entries (npm ci refuses that); install keeps every pinned version.
RUN npm install --no-audit --no-fund

FROM node:22-slim AS build
WORKDIR /app
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY
ARG NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_RECAPTCHA_SITE_KEY=$NEXT_PUBLIC_RECAPTCHA_SITE_KEY \
    NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY=$NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--max-old-space-size=2048
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# next/font/google downloads fonts during the build and that step fails now and
# then (a Google hiccup), then passes on the next try; retrying keeps one bad
# moment from blocking a deploy.
RUN npm run build || npm run build || npm run build

FROM node:22-slim AS run
WORKDIR /app
# PORT is set per template in docker-compose.yml.
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# next/image keeps optimised images in .next/cache; the server runs as the
# unprivileged `node` user, so that folder must exist and be writable by it.
RUN mkdir -p .next/cache && chown -R node:node .next/cache
USER node
CMD ["node", "server.js"]
