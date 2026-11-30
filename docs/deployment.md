# Deployment

Der Shop läuft als Docker-Compose-Stack auf einem eigenen Server, neben anderen Projekten. Erreichbar ist er nur über einen Cloudflare Tunnel: Der Stack veröffentlicht keinen einzigen Port, die Ports 80/443 und alle anderen Dienste auf dem Server bleiben unberührt.

| Adresse                                 | Dienst                                       |
| --------------------------------------- | -------------------------------------------- |
| `https://tidenbohne.nowroosi.com`       | Storefront (Next.js)                         |
| `https://tidenbohne-admin.nowroosi.com` | Shopware: Administration (`/admin`) und APIs |

Eine Subdomain-Ebene (`tidenbohne-admin` statt `admin.tidenbohne`), weil das kostenlose Cloudflare-Zertifikat nur `*.nowroosi.com` abdeckt.

## Aufbau

```
Internet ──▶ Cloudflare ──tunnel──▶ cloudflared ─┬─▶ storefront:3000 ──▶ shop-web:8000 (Store API)
                                                 │                    └─▶ advisor:4000 ──▶ Anthropic API
                                                 └─▶ shop-web:8000 (Administration)
```

`infra/prod/compose.yml`:

| Dienst                                      | Aufgabe                                                                                      | Speicher       |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------- |
| `shop-db`                                   | MariaDB 11.4                                                                                 | 512 MB         |
| `shop-init-perm`, `shop-init`               | Rechte der Volumes; Shopware installieren bzw. Migrationen (Deployment Helper), dann beendet | 512 MB         |
| `shop-web`, `shop-worker`, `shop-scheduler` | Shopware (offizielles FrankenPHP-Image), Message-Queue, geplante Aufgaben                    | 512/384/256 MB |
| `advisor-db`, `advisor`                     | PostgreSQL mit pgvector, Kaufberater (Embedding-Modell im Volume)                            | 256 MB / 1 GB  |
| `storefront`                                | Next.js standalone                                                                           | 384 MB         |
| `tools`                                     | löscht stündlich Demo-Bestellungen älter als 24 h; Bootstrap und Seed bei Bedarf             | 192 MB         |
| `cloudflared`                               | Tunnel zu Cloudflare                                                                         | 128 MB         |

Gemessen im lokalen Probelauf: ca. 1,2 GB RAM im Betrieb.

## Pipeline

`.github/workflows/ci.yml` bei jedem Push auf `main`:

1. **check**: Prettier, ESLint, TypeScript, Unit-Tests.
2. **e2e**: Shopware (dockware) als Service, eingerichtet wie in Produktion (`shopware:bootstrap`, Seed), Produktions-Build der Storefront, Playwright-Tests. Danach baut derselbe Job das Storefront-Image, weil Next die Seiten beim Build aus der Store API vorrendert (die Produkt- und Kategorie-IDs sind dank Seed überall gleich).
3. **images**: Shopware-, Advisor- und Tools-Image (`linux/amd64`) nach GHCR.
4. **deploy**: kopiert `compose.yml` und `deploy.sh` auf den Server und startet `deploy.sh` mit dem Commit-SHA als Image-Tag. Der Server meldet sich nur für diesen Lauf mit dem kurzlebigen `GITHUB_TOKEN` bei GHCR an. `deploy.sh` wartet, bis alle Dienste gesund sind; danach prüft der Job, ob die Storefront antwortet.

Von Hand (z. B. nach einer Änderung an der Server-`.env`): `gh workflow run ci.yml --ref main` baut und deployt den aktuellen Stand von `main`.

Beim ersten Deploy (noch kein `SHOPWARE_ACCESS_KEY` in der `.env`) startet `deploy.sh` zuerst nur Shopware, legt mit `bootstrap` Verkaufskanal und Integration an (die Schlüssel landen direkt in der `.env`, ohne Ausgabe), spielt den Katalog ein und startet dann alles.

## Einmalige Einrichtung

### 1. Cloudflare Tunnel

1. Cloudflare Dashboard › **Zero Trust** › **Networks** › **Tunnels** › **Create a tunnel** › **Cloudflared**.
2. Name: `tidenbohne`. Bei der Installationsart **Docker** wählen und nur das **Token** aus dem angezeigten Befehl kopieren (die lange Zeichenkette nach `--token`).
3. **Public hostnames** anlegen:

   | Subdomain          | Domain         | Service                |
   | ------------------ | -------------- | ---------------------- |
   | `tidenbohne`       | `nowroosi.com` | HTTP `storefront:3000` |
   | `tidenbohne-admin` | `nowroosi.com` | HTTP `shop-web:8000`   |

Die DNS-Einträge legt Cloudflare dabei selbst an.

### 2. Server

```bash
mkdir -p ~/tidenbohne && cd ~/tidenbohne
# Vorlage: infra/prod/.env.example aus dem Repository
nano .env && chmod 600 .env
```

In die `.env` gehören (Secrets jeweils mit `openssl rand -hex 32` erzeugen):

- `SHOP_APP_SECRET`, `SHOP_INSTANCE_ID`, `SHOP_DB_PASSWORD`, `SHOP_ADMIN_PASSWORD`, `ADVISOR_DB_PASSWORD`, `ADVISOR_API_SECRET`
- `LLM_API_KEY` (Anthropic) und `CLOUDFLARE_TUNNEL_TOKEN` (Schritt 1)
- `SHOPWARE_ACCESS_KEY`, `SHOPWARE_ADMIN_CLIENT_ID`, `SHOPWARE_ADMIN_CLIENT_SECRET` leer lassen: die schreibt der erste Deploy.

### 3. GitHub

- Repository › Settings › **Variables**: `DEPLOY_HOST` (Server-IP), `DEPLOY_USER`, `OPERATOR_IMPRINT_URL` (Impressum des Betreibers).
- Repository › Settings › **Environments** › `production` › **Secrets**:
  - `DEPLOY_SSH_KEY`: eigener ed25519-Schlüssel nur für Deployments; der öffentliche Teil steht in `~/.ssh/authorized_keys` des Servers mit `no-agent-forwarding,no-X11-forwarding,no-port-forwarding`.
  - `DEPLOY_KNOWN_HOSTS`: Ausgabe von `ssh-keyscan <server>`.

Ohne `DEPLOY_HOST` überspringt die Pipeline den Deploy-Job.

### 4. Nach dem ersten Deploy

- In der Administration (`/admin`, Benutzer `admin`) das Passwort ändern: Der Deployment Helper schreibt das Installationspasswort beim ersten Install ins Log des Init-Containers.
- `SHOP_ADMIN_PASSWORD` danach aus der `.env` entfernen.

## Betrieb

```bash
cd ~/tidenbohne
docker compose ps                         # Status
docker compose logs -f storefront advisor # Logs
docker compose run --rm tools node --import tsx src/seed.ts   # Katalog neu einspielen
docker compose restart advisor            # Berater-Index sofort neu aufbauen lassen
```

Hand-Deploys nur, wenn die Pipeline kaputt ist: dann mit `IMAGE_TAG=<sha>` in der `.env` und `docker compose pull && docker compose up -d --wait`, nie mit teilweise kopierten Dateien.

## Lokaler Probelauf

Derselbe Stack mit lokal gebauten Images (Admin auf `localhost:8091`, Storefront auf `localhost:3300`):

```bash
docker build -t tidenbohne-shop:local shop
docker build -f advisor/Dockerfile -t tidenbohne-advisor:local .
docker build -f tools/shopware/Dockerfile -t tidenbohne-tools:local .
docker build -f storefront/Dockerfile --secret id=storefront_env,src=<env-datei> \
  --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3300 -t tidenbohne-storefront:local .
docker compose -f infra/prod/compose.yml -f infra/prod/compose.local.yml --env-file <env-datei> up -d --wait
```

Der Probelauf hat zwei Fehler gefunden, bevor sie den Server erreichten: Updates scheiterten am fehlenden `theme:compile` (headless, jetzt `--skip-theme-compile`), und die Kasse schickte IDs der Build-Shopware (Entscheidung 032).
