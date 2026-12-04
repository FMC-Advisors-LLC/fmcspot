FROM node:20-alpine AS base

# Install libssl1.1 compatibility layer for Prisma's native engine
RUN apk add --no-cache curl postgresql-client openssl1.1-compat

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json ./

# Generate Prisma client (uses libssl.so.1.1)
RUN npx prisma generate

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["npx", "tsx", "src/server.ts"]
