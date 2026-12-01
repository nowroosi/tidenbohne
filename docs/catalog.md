# Katalog

Struktur des Tidenbohne-Sortiments in Shopware. Die Struktur ist im Code definiert (`tools/shopware/src/catalog.ts`), die Produkte stehen in `tools/shopware/data/products.csv`, die gekennzeichneten Beispielbewertungen in `tools/shopware/data/reviews.json` (Produktnummer → Bewertungen mit Name, Zubereitung, Punkten, Datum, Titel, Text; geprüft gegen den Katalog). Alles wird mit `pnpm shopware:seed` über die Admin API importiert.

## Kategorien

```
Tidenbohne                (Wurzel = Navigation des Headless-Sales-Channels)
├── Kaffee
│   ├── Espresso
│   ├── Filterkaffee
│   └── Entkoffeiniert
├── Probierpakete
└── Zubehör
    ├── Mühlen
    └── Filter & Kannen
```

Produkte werden den Unterkategorien zugeordnet. Oberkategorien zeigen die Produkte ihrer Unterkategorien automatisch mit. Ein Produkt kann in mehreren Kategorien liegen (z. B. „Ebbe Decaf Espresso“ in Espresso und Entkoffeiniert).

## Eigenschaften (Properties)

| Gruppe      | Werte                                                                                              | Sortierung |
| ----------- | -------------------------------------------------------------------------------------------------- | ---------- |
| Röstgrad    | hell, mittel, dunkel                                                                               | Position   |
| Säure       | niedrig, mittel, hoch                                                                              | Position   |
| Zubereitung | AeroPress, Cold Brew, Filtermaschine, French Press, Handfilter, Herdkanne, Siebträger, Vollautomat | A–Z        |
| Herkunft    | Äthiopien, Blend, Brasilien, Guatemala, Honduras, Indien, Kenia, Kolumbien, Peru, Ruanda           | A–Z        |
| Geschmack   | Beere, Blumig, Karamell, Nuss, Schokolade, Würzig, Zitrus                                          | A–Z        |
| Gewicht     | 250 g, 500 g, 1 kg (Variantenoption)                                                               | Position   |

Alle Gruppen sind filterbar und werden auf der Produktseite angezeigt.

## Produkttypen

| Typ         | Beispiel                    | Varianten            | MwSt. |
| ----------- | --------------------------- | -------------------- | ----- |
| `coffee`    | Speicherstadt Espresso      | 250 g / 500 g / 1 kg | 7 %   |
| `bundle`    | Probierpaket Hafenrundfahrt | keine                | 7 %   |
| `accessory` | Handmühle Kaffeekapitän     | keine                | 19 %  |

**Kaffee-Varianten:** Das Hauptprodukt (z. B. `TB-ESP-001`) hat drei Varianten (`TB-ESP-001-250`, `-500`, `-1000`), jeweils mit eigenem Preis, Gewicht und Grundpreis pro kg (Pflichtangabe nach Preisangabenverordnung). Im Listing erscheint jeder Kaffee nur einmal.

**Bestand:** Alle Produkte sind als Abverkauf markiert (`isCloseout`). Bei Bestand 0 sind sie sichtbar, aber nicht bestellbar. Im Katalog sind absichtlich zwei Produkte ausverkauft (`TB-FIL-009`, `TB-ACC-003`), um diesen Zustand in Storefront und Kaufberater zu testen.

## CSV-Format (`products.csv`)

UTF-8, Trennzeichen Semikolon (Excel-Standard in Deutschland), eine Zeile pro Produkt. Mehrere Werte in einer Zelle werden mit `|` getrennt. Dezimaltrenner Punkt oder Komma.

| Spalte                              | Pflicht      | Beschreibung                                                                   |
| ----------------------------------- | ------------ | ------------------------------------------------------------------------------ |
| `productNumber`                     | ja           | Eindeutige Artikelnummer, z. B. `TB-ESP-001`. Nie ändern, sie bestimmt die ID. |
| `type`                              | ja           | `coffee`, `bundle` oder `accessory`                                            |
| `name`                              | ja           | Produktname                                                                    |
| `categories`                        | ja           | Kategorienamen, z. B. `Espresso\|Entkoffeiniert`                               |
| `roastLevel`                        | nein         | Röstgrad                                                                       |
| `acidity`                           | nein         | Säure                                                                          |
| `brewing`                           | nein         | Zubereitung(en)                                                                |
| `origin`                            | nein         | Herkunft(en)                                                                   |
| `flavor`                            | nein         | Geschmack                                                                      |
| `price250`, `price500`, `price1000` | bei `coffee` | Bruttopreise der Varianten in EUR                                              |
| `price`                             | sonst        | Bruttopreis in EUR                                                             |
| `stock`                             | ja           | Bestand (bei Kaffee pro Variante)                                              |
| `description`                       | ja           | Beschreibung (Klartext, wird als Absatz gespeichert)                           |

Alle Werte für Kategorien und Eigenschaften müssen in `catalog.ts` definiert sein. Der Seed prüft das CSV vollständig, bevor er etwas an Shopware sendet, und listet alle Fehler mit Zeilennummer auf. Neue Eigenschaftswerte werden in `catalog.ts` ergänzt.

## Suche

Der Seed konfiguriert die Shopware-Suche (für Deutsch und die Systemsprache):

| Feld                            | Gewichtung | Beispiel                                 |
| ------------------------------- | ---------- | ---------------------------------------- |
| Artikelnummer                   | 1000       | `TB-ESP-001`                             |
| Suchbegriffe (`searchKeywords`) | 800        | „koffeinfrei“ findet alle Decaf-Produkte |
| Name                            | 700        | „Yirgacheffe“                            |
| Eigenschaften                   | 500        | „Schokolade“, „Kenia“, „Siebträger“      |
| Kategorien                      | 300        | „Filterkaffee“                           |
| Beschreibung                    | 100        | „Monsun“                                 |

Alle anderen Felder sind abgeschaltet. Mehrere Begriffe werden mit ODER verknüpft und nach Relevanz sortiert: Bei „Espresso Schokolade“ stehen Produkte, die beides erfüllen, oben. Tippfehler („Schokolde“) und fehlende Umlaute („Athiopien“) toleriert Shopware von sich aus.
