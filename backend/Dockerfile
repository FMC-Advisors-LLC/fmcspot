FROM node:20.19-alpine

RUN apk add --no-cache curl postgresql-client

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json ./

# Generate Prisma client with Node.js engine (no native libssl dependency)
ENV PRISMA_ENGINE_TYPE=node
RUN npx prisma generate && \
    rm -rf node_modules/.prisma/client/libquery_engine-linux* node_modules/.prisma/client/libquery_engine-darwin* node_modules/.prisma/client/libquery_engine-windows*

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

CMD ["npx", "tsx", "src/server.ts"]
