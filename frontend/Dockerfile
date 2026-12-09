FROM node:20-alpine

RUN apk add --no-cache curl

WORKDIR /app

# Copy node_modules from host (bypasses Docker network timeout)
COPY node_modules ./node_modules

# Copy pre-built Next.js artifacts
COPY .next ./.next
COPY next.config.js ./
COPY package.json ./

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:8080/ || exit 1

CMD ["npm", "start"]
