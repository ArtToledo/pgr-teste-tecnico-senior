FROM node:24.21.0-alpine3.24 AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
RUN NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000 \
    node node_modules/@prisma/engines/scripts/postinstall.js \
 && ls node_modules/@prisma/engines/schema-engine-*

FROM deps AS build
WORKDIR /app
COPY prisma.config.ts tsconfig.json tsconfig.build.json nest-cli.json ./
COPY prisma ./prisma
COPY src ./src
RUN npx prisma generate && npm run build

FROM deps AS prod-deps
WORKDIR /app
RUN npm prune --omit=dev --omit=optional --ignore-scripts && npm cache clean --force

FROM deps AS migrator-deps
WORKDIR /app
RUN npm prune --omit=dev --ignore-scripts && npm cache clean --force

FROM node:24.21.0-alpine3.24 AS migrator
WORKDIR /app
ENV NODE_ENV=production \
    CHECKPOINT_DISABLE=1 \
    PRISMA_HIDE_UPDATE_MESSAGE=1
COPY --chown=node:node --from=migrator-deps /app/node_modules ./node_modules
COPY --chown=node:node package.json package-lock.json prisma.config.ts ./
COPY --chown=node:node prisma ./prisma
COPY --chown=node:node --from=build /app/dist ./dist
USER node
CMD ["node", "dist/scripts/migrar.js"]

FROM node:24.21.0-alpine3.24 AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
