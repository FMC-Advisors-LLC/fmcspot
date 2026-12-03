FROM node:20.19-alpine

# Install OpenSSL 1.1 compatibility libraries for Prisma's native engine
RUN apk add --no-cache curl postgresql-client && \
    curl -fsSL "https://github.com/nicknisi/alpine-openssl1.1-compat/releases/download/v1.0/libssl.so.1.1" -o /usr/lib/libssl.so.1.1 && \
    curl -fsSL "https://github.com/nicknisi/alpine-openssl1.1-compat/releases/download/v1.0/libcrypto.so.1.1" -o /usr/lib/libcrypto.so.1.1

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json ./

# Generate Prisma client (needs libssl.so.1.1)
RUN npx prisma generate

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["npx", "tsx", "src/server.ts"]
