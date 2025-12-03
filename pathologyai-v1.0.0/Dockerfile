# PathologyAI - Digital Pathology Platform
# Multi-stage build for optimized production image

# Stage 1: Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the application (compiles both client and server)
# This runs tsx script/build.ts which:
# - Builds Vite frontend to dist/public
# - Bundles server with esbuild to dist/index.cjs
RUN npm run build

# Stage 2: Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init wget

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S pathologyai -u 1001

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built assets from builder stage
# dist/index.cjs - bundled server
# dist/public - built frontend assets
COPY --from=builder /app/dist ./dist

# Copy shared schema (may be needed at runtime for types)
COPY --from=builder /app/shared ./shared

# Copy drizzle config for migrations
COPY --from=builder /app/drizzle.config.ts ./

# Set ownership
RUN chown -R pathologyai:nodejs /app

# Switch to non-root user
USER pathologyai

# Expose the application port
EXPOSE 5000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start the application with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.cjs"]
