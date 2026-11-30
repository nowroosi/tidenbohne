# syntax=docker/dockerfile:1.10
# Advisor image (RAG service). Build context: repository root.
# Debian instead of Alpine: onnxruntime (local embeddings) ships glibc binaries.

ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable

FROM base AS build
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/catalog/package.json packages/catalog/
COPY advisor/package.json advisor/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter advisor...
COPY packages/catalog packages/catalog
COPY advisor advisor
RUN pnpm --filter @tidenbohne/catalog build && pnpm --filter advisor build \
    && pnpm --filter advisor deploy --prod /out \
    # onnxruntime ships binaries for every OS; only Linux is ever loaded here (~220 MB less).
    && rm -rf /out/node_modules/.pnpm/onnxruntime-node@*/node_modules/onnxruntime-node/bin/napi-v*/darwin \
              /out/node_modules/.pnpm/onnxruntime-node@*/node_modules/onnxruntime-node/bin/napi-v*/win32

FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app
# The embedding model (~145 MB) is downloaded on first start into a volume.
ENV NODE_ENV=production EMBEDDING_CACHE_DIR=/models
COPY --from=build --chown=node:node /out ./
RUN mkdir /models && chown node:node /models
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s \
  CMD node -e "fetch('http://localhost:4000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/index.js"]
