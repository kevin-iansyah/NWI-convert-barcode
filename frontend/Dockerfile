# ==========================================
# Stage 1: Build aplikasi Nuxt
# ==========================================
FROM node:22-slim AS builder

WORKDIR /app

# Salin manifest dependensi
COPY package*.json ./

# Install dependensi dengan mekanisme anti-network timeout
RUN npm install \
    --fetch-retries=5 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

# Salin source code Nuxt
COPY . .

# Build output Nitro standalone (.output)
RUN npm run build

# ==========================================
# Stage 2: Runtime Production
# ==========================================
FROM node:22-slim

WORKDIR /app

# Set runtime environment
ENV NODE_ENV=production
ENV TZ=Asia/Jakarta
ENV HOST=0.0.0.0
ENV PORT=3000

# Hanya bawa folder bundle Nitro (.output) yang sudah siap saji tanpa node_modules raksasa
COPY --from=builder /app/.output ./.output

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]