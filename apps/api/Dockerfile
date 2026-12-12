# Build desde la raíz del monorepo:  docker build -f apps/api/Dockerfile .
FROM node:20-alpine AS build
WORKDIR /repo

# Manifiestos primero (mejor cache de capas).
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm ci

# Fuentes.
COPY packages/shared packages/shared
COPY apps/api apps/api

RUN npm run build --workspace packages/shared
RUN npm --workspace @visitapp/api run prisma:generate
RUN npm run build --workspace apps/api

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Artefactos de producción.
COPY --from=build /repo/node_modules /app/node_modules
COPY --from=build /repo/packages/shared/dist /app/packages/shared/dist
COPY --from=build /repo/packages/shared/package.json /app/packages/shared/package.json
COPY --from=build /repo/apps/api/dist /app/apps/api/dist
COPY --from=build /repo/apps/api/package.json /app/apps/api/package.json
COPY --from=build /repo/apps/api/prisma /app/apps/api/prisma

WORKDIR /app/apps/api
EXPOSE 4000
# Aplica migraciones pendientes y arranca.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
