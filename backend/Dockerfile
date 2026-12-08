FROM node:20-slim AS base

# Install dependencies for Prisma's native engine
RUN apt-get update -y && apt-get install -y openssl ca-certificates curl postgresql-client && rm -rf /var/lib/apt/lists/*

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
