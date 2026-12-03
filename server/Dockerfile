# Build from repository root:
#   docker build -f server/Dockerfile -t xinchen-website:latest .
FROM node:22-alpine AS deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

# Copy static website files (excluding server/ and hidden files via .dockerignore)
COPY --chown=node:node *.html favicon.ico apple-touch-icon.png site.webmanifest robots.txt sitemap.xml llms.txt llms-full.txt rss.xml ./
COPY --chown=node:node assets ./assets

# Copy backend code and production node_modules
COPY --chown=node:node server/package.json server/package-lock.json ./server/
COPY --chown=node:node --from=deps /app/server/node_modules ./server/node_modules
COPY --chown=node:node server/src ./server/src
RUN mkdir -p /app/server/data /app/server/uploads && chown -R node:node /app/server/data /app/server/uploads

USER node
WORKDIR /app/server
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1

CMD ["node", "src/index.js"]
