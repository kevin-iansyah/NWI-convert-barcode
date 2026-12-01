# ==========================================
# Stage 1: Build aplikasi NestJS
# ==========================================
FROM node:22-slim AS builder

WORKDIR /app

# Salin manifest dependensi
COPY package*.json ./

# Install seluruh dependensi (termasuk devDependencies untuk kompilasi NestJS)
# Dilengkapi retry & timeout jaringan agar tidak putus saat download package besar
RUN npm install \
    --fetch-retries=5 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000

# Salin seluruh source code backend
COPY . .

# Kompilasi TypeScript ke JavaScript (dist)
RUN npm run build

# Buang modul development (devDependencies) untuk memangkas ukuran
RUN npm prune --omit=dev

# ==========================================
# Stage 2: Runtime Production
# ==========================================
FROM node:22-slim

WORKDIR /app

# Set environment production & zona waktu
ENV NODE_ENV=production
ENV TZ=Asia/Jakarta
ENV PORT=3000

# Salin hanya file yang dibutuhkan untuk menjalankan aplikasi
COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Folder uploads lokal (jika ada file storage internal)
RUN mkdir -p uploads

EXPOSE 3000

CMD ["node", "dist/main"]