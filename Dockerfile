# ==============================================================================
# Multi-stage Dockerfile for ALTİNÖRE Restaurant Manager
# Optimized for Google Cloud Run deployment from local source
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build Frontend Assets
# ------------------------------------------------------------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Enable corepack for reproducible pnpm installation
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy package definitions
COPY package.json pnpm-lock.yaml* ./

# Install all dependencies (including devDependencies needed for build)
RUN pnpm install --frozen-lockfile || pnpm install

# Build arguments for Supabase client
# These can be customized during "gcloud run deploy" via --set-build-env-vars
ARG VITE_SUPABASE_URL=https://rzkcmoaasxcqvdyjofry.supabase.co/
ARG VITE_SUPABASE_ANON_KEY=sb_publishable_h7aLiH0UNYsrdIUU-TA9pQ__o4Ihkae

ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Copy project source code
COPY . .

# Build production bundle into /app/dist
RUN pnpm run build

# ------------------------------------------------------------------------------
# Stage 2: Production Web Server
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
# Google Cloud Run injects the PORT environment variable (default: 8080)
ENV PORT=8080

# Enable corepack to install production dependencies
RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml* ./

# Install only production dependencies (express, etc.)
RUN pnpm install --prod --frozen-lockfile || pnpm install --prod

# Copy production Express server
COPY server.js ./

# Copy compiled frontend from builder stage
COPY --from=builder /app/dist ./dist

# Non-root security user
USER node

# Expose default Cloud Run port
EXPOSE 8080

# Launch production server
CMD ["node", "server.js"]
