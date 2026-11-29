# infra

Local infrastructure via Docker Compose. Configuration is read from the root `.env` (see `.env.example`).

| Service    | Image                        | URL                              |
| ---------- | ---------------------------- | -------------------------------- |
| `shopware` | `dockware/shopware:6.7.16.2` | http://localhost:8090 (`/admin`) |

| `postgres` | `pgvector/pgvector:0.8.7-pg17` | `127.0.0.1:5434` (advisor database, local only) |

```bash
pnpm infra:up     # start (first start takes a minute: Shopware is unpacked into the volume)
pnpm infra:ps     # status / health
pnpm infra:logs   # follow logs
pnpm infra:down   # stop (data is kept in named volumes)
```

Reset everything (deletes the database!): `docker compose -f infra/docker-compose.yml --env-file .env down -v`

Setup of sales channel and API credentials: see [docs/shopware-setup.md](../docs/shopware-setup.md).
