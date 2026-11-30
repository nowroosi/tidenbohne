#!/usr/bin/env bash
# Runs on the server in ~/tidenbohne, called by the deploy job of the CI
# workflow (docs/deployment.md). Reads a short-lived registry token from
# stdin, pins the release to IMAGE_TAG (the commit SHA) in .env, pulls and
# starts the stack and waits until every service is healthy.
set -euo pipefail
cd "$(dirname "$0")"
: "${IMAGE_TAG:?IMAGE_TAG is required}" "${GHCR_USER:?GHCR_USER is required}"
[ -f .env ] || { echo ".env missing next to compose.yml (see docs/deployment.md)" >&2; exit 1; }

if grep -q '^IMAGE_TAG=' .env; then
  sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=${IMAGE_TAG}/" .env
else
  echo "IMAGE_TAG=${IMAGE_TAG}" >> .env
fi

docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null
trap 'docker logout ghcr.io >/dev/null' EXIT

docker compose pull --quiet

# First install: Shopware alone, then bootstrap (writes the access key and
# Admin API credentials into .env) and the catalog seed, then everything.
if ! grep -qE '^SHOPWARE_ACCESS_KEY=.+' .env; then
  echo "First install: Shopware, bootstrap, catalog"
  docker compose up -d --wait --wait-timeout 600 shop-web shop-worker shop-scheduler
  docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -v "$PWD/.env:/env/.env" \
    -e SHOPWARE_ADMIN_PASSWORD="$(sed -n 's/^SHOP_ADMIN_PASSWORD=//p' .env)" \
    tools node --import tsx src/bootstrap.ts --env-file=/env/.env
  docker compose run --rm --no-deps tools node --import tsx src/seed.ts
fi

docker compose up -d --remove-orphans --wait --wait-timeout 600
# Remove superseded images of this project only (other projects stay untouched).
docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/nowroosi/tidenbohne" >/dev/null
docker compose ps --format "table {{.Service}}\t{{.Status}}"
