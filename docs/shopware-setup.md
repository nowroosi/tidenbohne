# Shopware einrichten (lokal)

Anleitung von null bis zum befüllten Katalog. Dauer: ca. 10 Minuten.

Die Administration ist standardmäßig auf Englisch. Die Menüpunkte stehen deshalb unten auf Englisch. Wer lieber Deutsch hat: Profil (oben rechts) › „Your profile“ › „Language“ › Deutsch.

## 1. Container starten

```bash
cp .env.example .env          # falls noch nicht geschehen
pnpm infra:up
pnpm infra:ps                 # warten, bis der Status "healthy" ist (erster Start ca. 1 Minute)
```

| Was            | URL / Zugang                                       |
| -------------- | -------------------------------------------------- |
| Administration | http://localhost:8090/admin – `admin` / `shopware` |
| Store API      | http://localhost:8090/store-api                    |
| Adminer (DB)   | http://localhost:8090/adminer                      |
| Mailcatcher    | http://localhost:8090/mailcatcher                  |

Der Port kommt aus `SHOPWARE_PORT` in `.env` (Standard 8090, weil 8000 und 80 oft belegt sind).

> Das Image bringt Demo-Daten mit (Kategorien „Food“, „Clothing“, 16 Produkte, einen Testkunden). Sie werden in Schritt 4 entfernt.

> **Kurzweg für Schritt 2 und 3:** `bootstrap` legt Verkaufskanal und Integration per Admin API an und schreibt die Schlüssel in die Env-Dateien (dasselbe Skript nutzen CI und Server):
>
> ```bash
> SHOPWARE_ADMIN_PASSWORD=shopware pnpm shopware:bootstrap -- --env-file=../../.env --env-file=../../storefront/.env.local
> ```
>
> Danach weiter mit Schritt 4. Die Schritte 2 und 3 beschreiben dasselbe von Hand.

## 2. Headless-Sales-Channel anlegen

1. Links in der Sidebar bei **Sales Channels** auf das **+** klicken.
2. Typ **Headless** wählen und „Add Sales Channel“ klicken.
3. Felder ausfüllen:

   | Feld                          | Wert                                                                              |
   | ----------------------------- | --------------------------------------------------------------------------------- |
   | Name                          | `Tidenbohne Headless`                                                             |
   | Customer group                | Standard customer group                                                           |
   | Countries / Default country   | Germany                                                                           |
   | Languages / Default language  | Deutsch                                                                           |
   | Currencies / Default currency | Euro                                                                              |
   | Payment methods / Default     | z. B. „Paid in advance“ (Vorkasse)                                                |
   | Shipping methods / Default    | z. B. „Standard“                                                                  |
   | Main navigation entry point   | beliebig, z. B. „Catalogue #1“ (der Seed setzt später die Kategorie „Tidenbohne“) |

4. **Save** klicken.
5. Im Abschnitt **API access** steht jetzt der **Access key** (beginnt mit `SWSC…`). Kopieren und eintragen:
   - `.env` › `SHOPWARE_ACCESS_KEY=…`
   - `storefront/.env.local` › `SHOPWARE_ACCESS_KEY=…` (Datei aus `storefront/.env.example` anlegen)

Der Access Key identifiziert nur den Sales Channel und ist kein echtes Geheimnis. Er gehört trotzdem nicht ins Repository.

## 3. Integration für die Admin API anlegen

Das Seed-Skript schreibt über die Admin API und braucht dafür eigene Zugangsdaten (OAuth Client Credentials).

1. **Settings** › **System** › **Integrations** › **Add integration**.
2. Name: `Tidenbohne Seed`, Haken bei **Administrator** setzen.
3. **Access key ID** und **Secret access key** kopieren. **Der Secret wird nur einmal angezeigt.**
4. In `.env` eintragen:

   ```dotenv
   SHOPWARE_ADMIN_CLIENT_ID=SWIA…
   SHOPWARE_ADMIN_CLIENT_SECRET=…
   ```

5. Speichern.

> Lokal ist eine Administrator-Integration in Ordnung. Auf einem echten System bekommt die Integration stattdessen eine Rolle mit genau den nötigen Schreibrechten (Product, Category, Property Group, Unit, Sales Channel).

## 4. Demo-Daten entfernen und Katalog importieren

```bash
pnpm shopware:remove-demo-data              # zeigt nur an, was gelöscht würde
pnpm shopware:remove-demo-data -- --apply   # löscht die Demo-Daten
```

Entfernt werden Demo-Produkte, ihre Bilder und Hersteller, die Demo-Kategorien und -Eigenschaften und der Testkunde `test@example.com`. Was zur Installation gehört, bleibt erhalten: die Wurzelkategorie „Catalogue #1“, die Standard-Sales-Channels, die CMS-Layouts und die Theme-Medien.

```bash
pnpm shopware:seed
```

Erwartete Ausgabe (gekürzt):

```
products.csv: 40 products valid
sales channel: 0190…
  upsert unit (unit)
  upsert category (categories)
  ...
indexing: 106 queued messages processed
Seed finished.
```

Das Skript ist idempotent und kann nach jeder Änderung an `tools/shopware/data/products.csv` erneut laufen. Details zur Struktur stehen in [catalog.md](catalog.md).

## 5. Store API prüfen

```bash
pnpm shopware:test
```

Die Tests prüfen Navigation, Listing (Filter, Sortierung), Produktdetail (Varianten, Grundpreis, Verfügbarkeit), Suche und Warenkorb gegen die laufende Instanz. Alle Tests sollten grün sein.

Zum manuellen Ausprobieren:

```bash
source .env
curl -s -X POST http://localhost:8090/store-api/search \
  -H "sw-access-key: $SHOPWARE_ACCESS_KEY" -H "content-type: application/json" \
  -d '{"search":"Espresso","limit":3}' | head -c 600
```

## Fehlerbehebung

| Problem                                          | Lösung                                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `No sales channel found for SHOPWARE_ACCESS_KEY` | Access Key in `.env` prüfen (Schritt 2).                                                                                        |
| `Shopware API error 401` beim Seed               | Client-ID/Secret falsch oder Integration gelöscht (Schritt 3).                                                                  |
| Produkte fehlen in Listing oder Suche            | Indexierung unvollständig. `pnpm shopware:seed` erneut ausführen (verarbeitet die Queue) oder eine Minute warten (Cron-Worker). |
| Port belegt                                      | `SHOPWARE_PORT` in `.env` ändern, dann `pnpm infra:down && pnpm infra:up` und `SHOPWARE_URL` anpassen.                          |
| Alles zurücksetzen                               | `docker compose -f infra/docker-compose.yml --env-file .env down -v` **löscht die Datenbank**, danach bei Schritt 1 beginnen.   |
