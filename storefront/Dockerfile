# syntax=docker/dockerfile:1.10
# Storefront image (Next.js standalone server). Build context: repository root.
#
# Pages are prerendered at build time from the Store API. Its URL and access
# key come in as a build secret (a dotenv file), so they end up in no layer:
#   docker buildx build -f storefront/Dockerfile \
#     --secret id=storefront_env,src=storefront/.env.local \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://example.com -t storefront .

ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

FROM base AS build
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/catalog/package.json packages/catalog/
COPY storefront/package.json storefront/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter storefront...
COPY packages/catalog packages/catalog
COPY storefront storefront
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_OPERATOR_IMPRINT_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_OPERATOR_IMPRINT_URL=$NEXT_PUBLIC_OPERATOR_IMPRINT_URL
RUN --mount=type=secret,id=storefront_env,target=/repo/storefront/.env.local \
    pnpm --filter @tidenbohne/catalog build && pnpm --filter storefront build

FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /repo/storefront/.next/standalone ./
COPY --from=build --chown=node:node /repo/storefront/.next/static ./storefront/.next/static
COPY --from=build --chown=node:node /repo/storefront/public ./storefront/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://localhost:3000/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "storefront/server.js"]
