# syntax=docker/dockerfile:1.10
# Shopware tools image: bootstrap, catalog seed and the hourly demo order
# cleanup (default command). Build context: repository root.
#   docker compose run --rm tools node --import tsx src/seed.ts

ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-alpine
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tools/shopware/package.json tools/shopware/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter shopware-tools
COPY tools/shopware tools/shopware
WORKDIR /repo/tools/shopware
USER node
CMD ["node", "--import", "tsx", "src/scheduler.ts"]
