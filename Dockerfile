FROM oven/bun:1 AS base

FROM base AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Not a secret: the site's own address. .env stays out of the image, see .dockerignore.
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
RUN bunx prisma generate
RUN bun run build

# Prune to production-only dependencies for smaller image.
# Alpine, like the runner: image optimization needs the musl build of sharp.
FROM oven/bun:1-alpine AS prod-deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache curl
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

# Next.js standalone output
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Prisma schema + migrations
COPY --from=builder /app/prisma ./prisma

# Production node_modules (includes prisma CLI + all its deps)
COPY --from=prod-deps /app/node_modules ./node_modules

# Generated Prisma client (overwrite the one from prod-deps)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

USER nextjs
EXPOSE 3847
ENV PORT=3847
ENV HOSTNAME=0.0.0.0

CMD ["node", "server.js"]
