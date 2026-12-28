# syntax=docker/dockerfile:1.7
# Multi-stage production build for @timmbr/core from monorepo root context:
#   docker build -f services/core/Dockerfile -t timmbr-core:local .

FROM node:24.22.1-slim AS builder
RUN corepack enable
WORKDIR /app

COPY . .

RUN pnpm install --frozen-lockfile

# 1. Generate Prisma Client BEFORE production pruning (prisma CLI is a devDependency)
RUN pnpm --filter @timmbr/core exec prisma generate

# 2. Build @timmbr/core against generated Prisma types
RUN pnpm nx build @timmbr/core

# 3. Produce self-contained production deployment directory
RUN pnpm --filter @timmbr/core --prod deploy ./deploy/core

# 4. Copy generated .prisma client artifacts into the pruned deployment node_modules
RUN PRISMA_DIR=$(node -e "const p=require('path'); console.log(p.resolve(p.dirname(require.resolve('@prisma/client/package.json', { paths: ['/app/services/core'] })), '../../.prisma'))") \
    && TARGET_DIR=$(node -e "const p=require('path'); console.log(p.resolve(p.dirname(require.resolve('@prisma/client/package.json', { paths: ['/app/deploy/core'] })), '../../.prisma'))") \
    && cp -R "$PRISMA_DIR" "$TARGET_DIR"

FROM node:24.22.1-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY --from=builder /app/deploy/core ./

# Install Playwright Chromium and its OS runtime dependencies for invoice PDF rendering
RUN ./node_modules/.bin/playwright install --with-deps chromium \
    && rm -rf /var/lib/apt/lists/*

# Verify generated Prisma Client and Playwright Chromium binary are ready in runtime image
RUN node -e "const { PrismaClient } = require('@prisma/client'); const { chromium } = require('playwright'); const fs = require('node:fs'); if (typeof PrismaClient !== 'function' || !fs.existsSync(chromium.executablePath())) process.exit(1);"

EXPOSE 8000
CMD ["node", "dist/main.js"]
