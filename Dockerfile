# =========================
# BUILDER
# =========================
FROM node:20-alpine AS builder

WORKDIR /app

RUN apk add --no-cache openssl

# copiar manifests
COPY package*.json ./

# prisma antes de npm ci
COPY prisma ./prisma

# instalar deps
RUN npm ci

# copiar código
COPY tsconfig.json nest-cli.json ./
COPY src ./src

# generar prisma
RUN npx prisma generate

# build nest
RUN npm run build

# Prune only after compilation/generation; keep Prisma and native Sharp artifacts.
RUN npm prune --omit=dev --ignore-scripts
RUN node -e "const fs = require('node:fs'); require('@prisma/client'); require('sharp'); if (!fs.existsSync('dist/src/main.js') || fs.existsSync('node_modules/typescript') || fs.existsSync('node_modules/jest')) process.exit(1)"
RUN node -e "require('sharp')({create:{width:1,height:1,channels:3,background:'white'}}).png().toBuffer().catch(() => process.exit(1))"

# =========================
# RUNTIME
# =========================
FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production

# copiar package
COPY package*.json ./

# copiar prisma
COPY prisma ./prisma

# Production-only dependencies, including generated Prisma and native Sharp.
COPY --from=builder /app/node_modules ./node_modules

# copiar dist compilado
COPY --from=builder /app/dist ./dist

CMD ["node", "dist/src/main.js"]
