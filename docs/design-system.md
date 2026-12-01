# Tidenbohne Design System

> **Einzige Quelle der Wahrheit für das Aussehen der Storefront.**
> Quelle: externes Design System „Tidenbohne“, Stand 2026-11-29 (Token-Version 3).
> Änderungen am Design System: zuerst diese Datei und `storefront/src/app/tidenbohne.css` anpassen, dann die betroffenen Komponenten.

## Umsetzung in der Storefront

- Theme: `storefront/src/app/tidenbohne.css` (Tailwind CSS v4, unverändert aus dem Design System übernommen, nur die Schriften zeigen auf `next/font`). Eingebunden in `globals.css`.
- Schriften: Fraunces und DM Sans über `next/font/google` (selbst gehostet, kein externer Request zur Laufzeit).
- Dark Mode: `data-theme="dark"` bzw. `"light"` auf `<html>`; ohne Attribut folgt die Seite `prefers-color-scheme`. Tailwind-Variante `dark:`.
- Erlaubte Klassen (nur Tokens):
  - Farben: `bg-*`, `text-*`, `border-*` mit den Farb-Token-Namen, z. B. `bg-primary`, `text-on-primary`, `text-ink-muted`, `border-border-strong`.
  - Typografie: `text-display`, `text-h1` … `text-caption` (inkl. Zeilenhöhe, Gewicht, Laufweite), dazu `font-serif` / `font-sans`, `tabular` für Preise, `uppercase` für `eyebrow`.
  - Abstände: nur die Stufen der Skala (`1 2 3 4 5 6 8 10 12 16 20 24`, Basis 4px), z. B. `p-4`, `gap-6`, `py-20`.
  - Radien `rounded-sm|md|lg|xl|full`, Schatten `shadow-sm|md`, Breakpoints `sm: md: lg: xl:`, Fokus `focus-visible:focus-ring`.
  - Feste Maße und Bewegung über ihre CSS-Variablen: `h-(--control-md)`, `min-h-(--touch-min)`, `w-(--panel-width)`, `max-w-(--container-max)`, `duration-(--duration-base)`, `ease-(--ease-out)`. Diese Tokens stehen in `tokens.json`, fehlten aber im Tailwind-Theme des Design Systems; sie sind in `tidenbohne.css` in einem markierten Block ergänzt.
  - Feste Einzelmaße aus dem Komponenten-Stylesheet des Design Systems (z. B. Badge-Höhe 26px, Zähler 19px) sind Teil der Komponenten-Spezifikation und werden exakt übernommen.
- Verboten: Hex-Werte, freie Pixelwerte außerhalb der Tokens, Tailwinds Standardpalette (`bg-blue-500` …), eigene Schatten oder Verläufe.

## Grundsätze (Brand Book)

Tidenbohne ist der Online-Shop einer kleinen Hamburger Kaffeerösterei. Das Projekt ist ein fiktives Portfolio-Projekt mit Headless Shopware 6, Next.js und Tailwind CSS. Die Marke ist **warm, einladend und handwerklich**: cremige Flächen, Hafenblau als Hauptfarbe, Kaffeebraun und Kraftpapier als Begleiter, Serif-Überschriften, weiche Karten und viel Fotografie. Das Maritime steckt im Logo (die Bohne, deren Falz eine Welle ist), in den Produktnamen und im Hafenblau. Anker, Möwen und Steuerräder kommen nicht vor.

### Sprache und Ton

- Oberfläche komplett auf Deutsch. Wir **duzen**, sind freundlich und nahbar, schreiben kurze Sätze und verzichten auf Superlative („Geröstet zwischen Ebbe und Flut“, nicht „Der beste Kaffee der Welt!“).
- Ein hanseatisches „Moin!“ ist erlaubt, im Berater und in E-Mails.
- Buttons beginnen mit dem Verb: „In den Warenkorb“, „Beraten lassen“, „Mehr über uns“.
- Produktnamen sind Hamburger Orte und Gezeiten: Speicherstadt, Elbnebel, Ebbe, Flut, Nordlicht, Landungsbrücken, Kehrwieder, Hafenkante. Jede Sorte hat eine Kurzbeschreibung in Alltagssprache („Schokoladig & nussig, wenig Säure“).
- Kein Emoji in der Oberfläche.
- Preise immer mit Grundpreis: „12,90 €“ und „250 g · 51,60 €/kg“. „inkl. MwSt., zzgl. Versand“ steht im Footer und im Warenkorb.

### Farbe

- Seiten stehen auf `background` (warmes Cremeweiß). Abgesetzte Abschnitte und Bänder sind `surface`, Karten und Panels `surface-raised`.
- Text in `ink` (Espresso-Schwarz), sekundär in `ink-muted`.
- **Hafenblau `primary`** ist die Hauptfarbe: primäre Buttons, aktive Filter, gewählte Optionen, Zähler, Top-Bar, Laufband, Footer, Chat-Kopf, Links. Text darauf ist immer `on-primary`. `primary-soft` gilt für ruhige blaue Flächen (Nutzer-Hinweise, „Neu“-Badge, Fotoflächen).
- **Kaffeebraun `coffee`** für „Bestseller“, Eyebrow-Labels und Rösterei-Akzente; `coffee-soft` für warme Bänder (Newsletter, „Nichts Passendes“).
- **Messing `brass`** nur für Bewertungssterne.
- Status: `success`, `warning`, `danger` mit `*-soft`-Fläche, immer mit Icon und Wort.
- Verpackungsfarben (`pack-*`) bleiben in beiden Themes gleich, wie auf einem Foto.
- Keine Verläufe, keine Glas-Effekte.

### Typografie

- Überschriften in **Fraunces** (weiche Serif, Gewicht 600), Text, UI und Preise in **DM Sans**.
- Skala: `display` 64/68 nur im Hero, `h1` 48/54, `h2` 36/42, `h3` 24/30, `h4` 19/26 für Produktnamen. Mobil: `display` 40/44, `h1` 34/40, `h2` 28/34.
- Jeder Abschnitt hat ein **Eyebrow**: kleines Label in Versalien und `coffee` über der Überschrift („Beliebt bei unseren Gästen“), dann die Überschrift (`SectionHeading`).
- Preise in `price` (fett, tabellarische Ziffern), Grundpreis in `caption`.
- Felder nie unter 16px. Fließtext max. ~65 Zeichen breit.

### Raum und Layout

- 4px-Raster: `space-1` bis `space-24`. Abschnittsabstand `space-12` mobil, `space-20` Desktop.
- Mobile first: `breakpoint-sm` 640, `breakpoint-md` 768, `breakpoint-lg` 1024, `breakpoint-xl` 1280. Inhalt max. `container-max`, Seitenrand `space-4` / `space-8`.
- Seitenaufbau nach dem Muster moderner Café-Shops: Top-Bar → Header → Hero mit Berater → Vorteile → Bestseller → Laufband → Kategorien → Story → Prozess → Bewertungen → Newsletter → Footer.
- Produktraster: 2 / 3 / 4 Spalten, Karten mit Abstand.

### Formen und Schatten

- Weich: `radius-full` für Buttons, Chips, Badges, Suche; `radius-lg` (16px) für Karten; `radius-xl` (28px) für Fotos, Bänder und Panels; `radius-md` für Felder und Produktbilder.
- `shadow-sm` beim Karten-Hover und auf schwebenden Kleinelementen (Herz, Hero-Eingabe), `shadow-md` für Chat, Warenkorb, Toasts und die Tipp-Karte. Karten tragen sonst nur einen feinen Rand (`border`).

### Zustände und Barrierefreiheit

- WCAG 2.1 AA in beiden Themes. Touch-Ziele ≥ `touch-min` (44px).
- Fokus immer sichtbar: 2px Abstand in `background`, dann 2px Ring in `focus`. Felder: Rahmen in `focus` und weicher Ring in `primary-soft`.
- Hover: `primary-hover` auf blauen Flächen, sonst `surface` oder `primary-soft`. Disabled: `surface` + `ink-muted`.
- Loading: Buttons behalten ihre Breite und zeigen einen Spinner mit `aria-busy`. Skeletons erscheinen erst nach 300ms.
- Sterne, Bohnen und Badges tragen ihre Bedeutung zusätzlich in Text.

### Bewegung

Wie bei den Framer-Vorlagen: dezente, weiche Bewegung, die Inhalte „ankommen“ lässt. Nichts hüpft oder blinkt.

- **Reveal beim Scrollen:** Abschnitte, Karten und Bilder blenden 24px von unten ein (`duration-slow`, `ease-out`), in Gruppen gestaffelt um 80ms (`Reveal` mit `delay`). Jedes Element nur einmal.
- **Hover:** Karten heben sich um 3px und bekommen `shadow-sm`, das Produktbild zoomt auf 1,04 (`duration-base`). Pfeile in Buttons schieben 3px nach rechts (`duration-fast`). Kategorie-Bilder drehen sich leicht.
- **Panels und Chat:** Warenkorb und Chat gleiten von rechts herein, neue Chat-Nachrichten erscheinen mit kurzem Aufsteigen.
- **Laufband:** langsam, 40s pro Runde.
- Bei `prefers-reduced-motion` ist alles aus: Inhalte stehen sofort da, das Laufband steht still.

### Bildsprache

- **Fotografie trägt die Marke**: warmes Tageslicht, echte Menschen und Orte in Hamburg (Rösterei in Altona, Hafen, Farmbesuche), Kaffee in Benutzung. Keine Stock-Collagen, keine Filter.
- Bis echte Fotos da sind, steht `PhotoSlot` (getönte Fläche mit Strichzeichnung und „Foto: …“) im exakt gleichen Format.
- Produkte: Kraftpapier-Beutel mit hafenblauem Etikett und Bohnen-Logo auf getönter Fläche. `ProductImage` zeigt das als Platzhalter.

### Ikonografie

- Eigenes Outline-Set in `assets/Icons` und als `Icon`-Komponente: 24px-Raster, 1,75px Strich, runde Enden. Farbe über `currentColor`.
- Vorteile mit `flame`, `leaf`, `truck`, `shield-check` in runden `primary-soft`-Kreisen.
- `advisor` (Sprechblase mit Welle) gehört allein dem Kaufberater.

### Logo

- Bohne mit Wellen-Falz in `primary`, daneben „Tidenbohne“ in Fraunces und „RÖSTEREI · HAMBURG“. Dateien in `assets/Logos`, im Code `Logo`.
- Icon: helle Bohne auf Hafenblau (oder hafenblau auf Kraftpapier für Etiketten). Nie verzerren, nie drehen.

### Kaufberater „Frag die Tidenbohne“

- Das Herz des Shops. Auf der Startseite: `AdvisorHero` mit großer Frage, Eingabe-Pille und Vorschlägen, daneben `AdvisorTip`. Auf allen anderen Seiten: `AdvisorLauncher` unten rechts (nicht im Checkout), dazu Hinweisboxen in Kategorie und Produktseite.
- Fenster: `AdvisorChat` mit blauem Kopf, weißen Berater-Blasen und blauen Nutzer-Blasen.
- Vorschläge zum Einstieg: „Mild & schokoladig“, „Für Siebträger“, „Unter 15 €“.
- Antworten: kurzer Text, zwei `AdvisorProductCard` nebeneinander mit Preis, Sternen und „In den Korb“, darunter **ein** Satz Begründung mit grünem Häkchen.
- Wenn nichts passt: `AdvisorNoMatch` – freundlich sagen warum, Alternativen anbieten, Kontakt zu den Röstern nennen.
- Immer als KI gekennzeichnet, empfiehlt nur aus dem Sortiment.

### Komponenten verwenden

- Die Komponenten liegen in `components/bundle.js` als `window.Tidenbohne` (React 18), die Styles in `components/bundle.css`. Der Quellcode in `components/src/index.jsx` lässt sich nach Next.js übernehmen.
- Die vier Screens (Startseite, Kategorie, Produkt, Berater mobil) zeigen das Zusammenspiel.
- Für Tailwind siehe den Abschnitt **Tailwind-Theme** und `tailwind/tidenbohne.css`.

## Tokens

### Farben

| Token            | Hell                     | Dunkel               | Verwendung                                                                                                                                                  |
| ---------------- | ------------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `background`     | `#fbf8f3`                | `#11181e`            | Seitenhintergrund – warmes Cremeweiß (Dunkel: Hafen bei Nacht). Grund für `ink`, `ink-muted`, `primary`, `coffee`.                                          |
| `surface`        | `#f3ece2`                | `#172129`            | Abgesetzte Abschnitte (Story, Bewertungen, Seitenkopf der Kategorie), Nutzer-Eingabe im Chat, Track der Gewichtsauswahl. `ink` und `ink-muted` lesbar (AA). |
| `surface-raised` | `#ffffff`                | `#1e2a33`            | Karten (Produkt, Bewertung, Empfehlung), Panels, Felder, Dropdowns, Toasts.                                                                                 |
| `border`         | `#e8e0d5`                | `#2b3842`            | Kartenrand und Trenner. Dekorativ – nie die einzige Abgrenzung eines Bedienelements.                                                                        |
| `border-strong`  | `#8e8173`                | `#6f7f8b`            | Rahmen von Bedienelementen (Felder, Mengenauswahl, inaktive Chips, sekundärer Button): ≥ 3:1 auf allen Flächen.                                             |
| `ink`            | `#26221f`                | `#f3eee7`            | Primärer Text (warmes Espresso-Schwarz): Überschriften, Fließtext, Preise. ≥ 14:1 auf allen Flächen.                                                        |
| `ink-muted`      | `#6c625a`                | `#b2a99f`            | Sekundärtext: Kurzbeschreibung, Grundpreis, Metadaten, Platzhalter. ≥ 5:1 auf `background`, `surface`, `surface-raised`.                                    |
| `primary`        | `#1f3a4d`                | `#9cc3d9`            | Hafenblau – die Hauptfarbe: primäre Buttons, aktive Filter, gewählte Optionen, Top-Bar, Footer, Berater-Kopf, Links. Als Text ≥ 9:1.                        |
| `primary-hover`  | `#142a39`                | `#b9d6e6`            | Hover/gedrückt auf `primary`-Flächen.                                                                                                                       |
| `primary-soft`   | `#e3ebf0`                | `#1d3140`            | Zarte Hafenblau-Fläche: Nutzer-Nachrichten, „Neu“-Badge, Info-Hinweise, Fotoflächen. Text darauf `ink` oder `primary`.                                      |
| `on-primary`     | `#ffffff`                | `#11181e`            | Text und Icons auf `primary` und `primary-hover` (≥ 9,5:1).                                                                                                 |
| `coffee`         | `#6b4430`                | `#dcab8c`            | Kaffeebraun: „Bestseller“-Badge, Rösterei-Akzente, Laufband-Sterne, Illustrationen. Als Text ≥ 7:1.                                                         |
| `coffee-soft`    | `#f1e4d8`                | `#382a21`            | Warme Fläche: Newsletter-Band, Hinweis des Beraters, Fotoflächen. Text darauf `ink` oder `coffee`.                                                          |
| `on-coffee`      | `#ffffff`                | `#11181e`            | Text auf `coffee`-Flächen (≥ 8:1).                                                                                                                          |
| `brass`          | `#b07a1c`                | `#e3b65c`            | Messing: Bewertungssterne und kleine Auszeichnungen. Nur grafisch (≥ 3,5:1), nie für Fließtext; die Bewertung steht immer zusätzlich als Zahl.              |
| `success`        | `#2b6a45`                | `#86cda0`            | Erfolg („Im Warenkorb“, „Auf Lager“), immer mit Icon oder Wort. ≥ 6:1.                                                                                      |
| `success-soft`   | `#e2eee5`                | `#1c2c22`            | Hintergrund von Erfolgshinweisen.                                                                                                                           |
| `warning`        | `#875800`                | `#e9bc63`            | Warnung („Nur noch 3“), immer mit Icon oder Wort. ≥ 5,7:1.                                                                                                  |
| `warning-soft`   | `#f6ead0`                | `#33280f`            | Hintergrund von Warnhinweisen.                                                                                                                              |
| `danger`         | `#a8291f`                | `#f2928a`            | Fehler, immer mit Icon und Text. ≥ 6,5:1.                                                                                                                   |
| `danger-soft`    | `#f7e0dc`                | `#3a1d1a`            | Hintergrund von Fehlerhinweisen.                                                                                                                            |
| `focus`          | `#1f3a4d`                | `#9cc3d9`            | Fokusring: 2px Abstand in `background`, dann 2px Ring in `focus` (≥ 8:1).                                                                                   |
| `overlay`        | `rgba(17, 24, 30, 0.45)` | `rgba(0, 0, 0, 0.6)` | Abdunklung hinter Warenkorb, Chat und mobilem Menü.                                                                                                         |
| `pack-kraft`     | `#c9a57d`                | `#c9a57d`            | Verpackung: Kraftpapier-Beutel in Produktbildern (in beiden Themes gleich, wie ein Foto).                                                                   |
| `pack-shade`     | `#a98560`                | `#a98560`            | Verpackung: Schatten und Falz des Beutels.                                                                                                                  |
| `pack-label`     | `#1f3a4d`                | `#1f3a4d`            | Verpackung: Etikett-Band in Hafenblau.                                                                                                                      |
| `pack-paper`     | `#fbf8f3`                | `#fbf8f3`            | Verpackung: Etikettpapier.                                                                                                                                  |

### Typografie

- `font-serif`: "Fraunces", "Iowan Old Style", Georgia, serif
- `font-sans`: "DM Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif

| Stil           | Familie | Größe / Zeilenhöhe | Gewicht | Laufweite | Verwendung                                                         |
| -------------- | ------- | ------------------ | ------- | --------- | ------------------------------------------------------------------ |
| `text-display` | serif   | 64px / 68px        | 600     | -0.02em   | Hero der Startseite ab `md`. Mobil 40/44.                          |
| `text-h1`      | serif   | 48px / 54px        | 600     | -0.015em  | Eine pro Seite: Seitentitel, Produktname. Mobil 34/40.             |
| `text-h2`      | serif   | 36px / 42px        | 600     | -0.01em   | Abschnittstitel. Mobil 28/34.                                      |
| `text-h3`      | serif   | 24px / 30px        | 600     | –         | Panel-Titel, Schritt-Titel, Zitate.                                |
| `text-h4`      | serif   | 19px / 26px        | 600     | –         | Produktname in Karten.                                             |
| `text-eyebrow` | sans    | 13px / 18px        | 600     | 0.12em    | Kleines Label über Abschnittstiteln, immer VERSALIEN, in `coffee`. |
| `text-body-lg` | sans    | 18px / 28px        | 400     | –         | Einleitungen, Hero-Text, Produktbeschreibung.                      |
| `text-body`    | sans    | 16px / 24px        | 400     | –         | Standardtext, Chat (Felder nie unter 16px).                        |
| `text-body-sm` | sans    | 14px / 20px        | 400     | –         | Kurzbeschreibung, Metadaten, Footer-Links.                         |
| `text-label`   | sans    | 15px / 20px        | 600     | –         | Buttons, Chips, Navigation, Labels.                                |
| `text-price`   | sans    | 18px / 24px        | 700     | –         | Preise, mit `tabular-nums`.                                        |
| `text-caption` | sans    | 12px / 16px        | 500     | –         | Grundpreis, Badges, Fußnoten.                                      |

### Abstände

4px-Raster, Namen = Tailwinds Standard-Skala.

| Token      | Wert   | Verwendung                                   |
| ---------- | ------ | -------------------------------------------- |
| `space-1`  | `4px`  | Icon–Text in Badges.                         |
| `space-2`  | `8px`  | Icon–Label, zwischen Tags.                   |
| `space-3`  | `12px` | Zwischen Chips; Innenabstand kleiner Karten. |
| `space-4`  | `16px` | Innenabstand Karten, Seitenrand mobil.       |
| `space-5`  | `20px` | Innenabstand Toasts, Chat-Nachrichten.       |
| `space-6`  | `24px` | Raster-Gap mobil, Innenabstand Panels.       |
| `space-8`  | `32px` | Raster-Gap Desktop, Seitenrand ab `md`.      |
| `space-10` | `40px` | Überschrift → Inhalt.                        |
| `space-12` | `48px` | Abschnittsabstand mobil.                     |
| `space-16` | `64px` | Innenabstand großer Bänder.                  |
| `space-20` | `80px` | Abschnittsabstand Desktop.                   |
| `space-24` | `96px` | Hero oben/unten Desktop.                     |

### Radien

Weich und freundlich.

| Token         | Wert     | Verwendung                                                             |
| ------------- | -------- | ---------------------------------------------------------------------- |
| `radius-sm`   | `6px`    | Tags, kleine Bilder im Warenkorb, Skeleton-Zeilen.                     |
| `radius-md`   | `10px`   | Eingabefelder, Mengenauswahl, Toasts, Produktbilder in Karten.         |
| `radius-lg`   | `16px`   | Karten (Produkt, Bewertung), Chat-Sprechblasen.                        |
| `radius-xl`   | `28px`   | Fotoflächen, große Bänder (Newsletter, Story), Chatfenster, Hero-Bild. |
| `radius-full` | `9999px` | Buttons, Chips, Badges, Suchfeld, Gewichtsauswahl, Berater-Button.     |

### Schatten

Weich und warm, sparsam.

| Token       | Hell                                 | Dunkel                            | Verwendung                                                                      |
| ----------- | ------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------- |
| `shadow-sm` | `0 2px 8px rgba(38, 34, 31, 0.06)`   | `0 2px 8px rgba(0, 0, 0, 0.35)`   | Hover einer Karte, Hero-Eingabe, Herz-Button auf Bildern.                       |
| `shadow-md` | `0 16px 40px rgba(31, 58, 77, 0.14)` | `0 16px 40px rgba(0, 0, 0, 0.55)` | Chatfenster, Warenkorb, Toasts, schwebender Berater-Button, Tipp-Karte im Hero. |

### Breakpoints

Mobile first.

| Token           | Wert     | Verwendung                                                   |
| --------------- | -------- | ------------------------------------------------------------ |
| `breakpoint-sm` | `640px`  | Große Smartphones quer.                                      |
| `breakpoint-md` | `768px`  | Tablet: größere Typo, Chat als Panel, 3er-Vorteile.          |
| `breakpoint-lg` | `1024px` | Desktop: volle Navigation, Filter-Sidebar, Hero zweispaltig. |
| `breakpoint-xl` | `1280px` | Breiter Desktop: 4-spaltiges Raster.                         |

### Feste Maße

Feste Maße.

| Token           | Wert     | Verwendung                                                       |
| --------------- | -------- | ---------------------------------------------------------------- |
| `touch-min`     | `44px`   | Mindestgröße jedes Touch-Ziels.                                  |
| `control-sm`    | `36px`   | Kompakte Buttons in Chat und Warenkorb (mit 44px-Trefferfläche). |
| `control-md`    | `46px`   | Buttons, Felder, Chips.                                          |
| `control-lg`    | `56px`   | Hero-Berater-Eingabe, „In den Warenkorb“ auf der Produktseite.   |
| `topbar-height` | `40px`   | Top-Bar mit Versandinfo.                                         |
| `header-height` | `76px`   | Header ab `md`; mobil 64px.                                      |
| `panel-width`   | `420px`  | Warenkorb und Chat ab `md`.                                      |
| `container-max` | `1280px` | Maximale Inhaltsbreite.                                          |

### Dauer

Bewegung im Stil der Framer-Vorlagen: weich, kurz, nie verspielt. Bei prefers-reduced-motion aus.

| Token           | Wert    | Verwendung                                                                                  |
| --------------- | ------- | ------------------------------------------------------------------------------------------- |
| `duration-fast` | `120ms` | Farbwechsel, Pfeil im Button schiebt 3px nach rechts.                                       |
| `duration-base` | `240ms` | Karten-Hover (3px anheben, Bild 1,04×), Panels gleiten herein, Chat-Nachrichten erscheinen. |
| `duration-slow` | `600ms` | Reveal: Abschnitte blenden beim Scrollen 24px von unten ein, gestaffelt um 80ms.            |

### Easing

Kurven für alle Bewegungen.

| Token         | Wert                             | Verwendung                                                     |
| ------------- | -------------------------------- | -------------------------------------------------------------- |
| `ease-out`    | `cubic-bezier(0.22, 1, 0.36, 1)` | Standard für Einblenden, Hover und Panels (weiches Auslaufen). |
| `ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Karussell-Wechsel und Akkordeons.                              |

## Komponenten

Die Komponenten-Beschreibungen des Design Systems. In der Storefront werden sie als React-Komponenten nachgebaut, mit denselben Namen, Varianten, Zuständen und Props (soweit für Next.js sinnvoll).

### AdvisorChat

Chatfenster des Kaufberaters: Kopf in `primary` mit Status „online“, Verlauf auf `background`, Vorschlags-Chips, Eingabe-Pille und KI-Hinweis.

- Berater-Nachrichten stehen links in weißen Sprechblasen mit Avatar, Nutzer-Nachrichten rechts in `primary`.
- Empfehlungen erscheinen als zwei `AdvisorProductCard` nebeneinander, darunter **ein** Satz Begründung mit grünem Häkchen (`why`).
- Tipp-Indikator während der Antwort; „Neues Gespräch“ setzt den Verlauf zurück.
- `layout="panel"` (420 × 680) ab `md`, `layout="fullscreen"` mobil.

Props: `messages` (`{role, text, products, why, noMatch}`), `typing`, `onSend`, `onClose`, `onAdd`, `suggestions`, `layout`.

### AdvisorHero

Großer Berater-Einstieg im Hero: Label „Frag die Tidenbohne“, Frage in `display`, Intro, Eingabe-Pille mit „Beraten lassen“, Vorschlags-Chips und KI-Hinweis. Daneben ein Foto mit `AdvisorTip`.

- Vorschläge: „Mild & schokoladig“, „Für Siebträger“, „Unter 15 €“. Ein Klick startet den Chat.
- Der KI-Hinweis ist Pflicht (Transparenz nach EU AI Act).

Props `AdvisorHero`: `onSubmit`, `suggestions`, `eyebrow`, `title`, `intro`. Props `AdvisorTip`: `product`, `text`.

### AdvisorLauncher

Schwebender Button „Frag die Tidenbohne“ unten rechts in `primary`. Er öffnet den KI-Kaufberater.

- Mobil ein 58px-Kreis mit Icon, ab `md` eine Pille mit Text. Der Punkt in `brass` zeigt eine ungelesene Antwort an.
- Nicht im Checkout und nicht, solange der Hero-Berater sichtbar ist.

Props: `onClick`, `expanded`, `unread`, `inline`.

### AdvisorNoMatch

Zustand „Nichts Passendes“: freundliche Absage mit Grund, Alternativen als Chips und Kontakt zu den Röstern, auf `coffee-soft`.

- Kein unpassendes Produkt erzwingen; höchstens drei Alternativen.

Props: `text`, `alternatives`, `onPick`.

### AdvisorProductCard

Kleine Empfehlungskarte im Chat: Beutel, Name, Preis, Sterne und „In den Korb“. Zwei stehen nebeneinander (`tb-recs`).

- Die Begründung steht einmal unter den Karten, nicht in jeder Karte.

Props: `product`, `weight`, `onAdd`, `adding`.

### Badge

Pillen-Badges „Neu“ (`primary-soft`), „Bestseller“ (`coffee`), „Ausverkauft“ (neutral) und Status-Badges. Dazu `TasteNotes` für Geschmacksnoten als Textzeile.

- Höchstens zwei Badges pro Karte, oben links aufs Bild. Status-Badges immer mit eindeutigem Wort.

Props `Badge`: `tone`, `children`. Props `TasteNotes`: `notes`.

### BenefitList

Vorteile mit rundem Icon in `primary-soft`, fettem Titel und kurzer Erklärung: „Röstfrisch“, „Fair & direkt“, „Schnell bei dir“, „Sicher bezahlen“.

- Unter dem Hero mit 4 Einträgen, auf der Produktseite mit 2. Mobil untereinander.

Props: `items` (`[icon, titel, text]`).

### Button

Pillenförmige Buttons in vier Varianten: primär (Hafenblau), sekundär (Kontur), Ghost und Light für dunkle Flächen. Jede Variante hat die Zustände default, hover, focus, disabled und loading.

- **Primär** für die Hauptaktion: „In den Warenkorb“, „Zur Kasse“, „Beraten lassen“. `on-primary` auf `primary`.
- **Sekundär** (Kontur in `primary`) für Alternativen, **Ghost** für leise Aktionen, **Light** auf `primary`-Flächen (Footer, Bänder).
- Beschriftung: Verb zuerst, kurz und freundlich, ohne Ausrufezeichen. Icons stehen links für Objekte, rechts für Richtung.
- `loading` setzt `aria-busy`, behält die Breite und zeigt einen Spinner.
- Größen: `sm` 36px (mit 44px-Trefferfläche), `md` 46px, `lg` 56px.

Props: `variant` (`primary` | `secondary` | `ghost` | `light`), `size`, `loading`, `disabled`, `iconLeft`, `iconRight`, `fullWidth` und alle Button-Attribute.

### CartDrawer

Warenkorb als Panel von rechts mit runden Ecken: Fortschritt zum kostenlosen Versand, Positionen, Summen und „Zur Kasse“.

- Öffnet sich nicht automatisch; nach dem Hinzufügen erscheint ein Toast mit „Warenkorb ansehen“.
- Modal: Der Fokus springt hinein, Escape und `overlay` schließen.
- Der Versandfortschritt steht auf `primary-soft` mit Balken in `primary`; ist die Grenze erreicht, erscheint `success-soft`.
- Leerer Zustand mit Einstieg in den Kaufberater.

Props: `open`, `inline`, `items`, `onClose`, `onQtyChange`, `onRemove`, `onCheckout`.

### FilterChip

Filter-Chips (Röstgrad, Säure, Zubereitung) als Pillen: inaktiv weiß mit Rahmen, aktiv in `primary` mit Häkchen.

- Mehrfachauswahl pro Gruppe; `FilterGroup` setzt `fieldset`/`legend`.
- `count` zeigt die Trefferzahl; ein Chip mit 0 Treffern wird deaktiviert, nicht versteckt.
- Aktive Filter stehen über dem Raster noch einmal als entfernbare Chips, dazu „Alle zurücksetzen“.

Props `FilterChip`: `selected`, `onToggle`, `count`, `disabled`. Props `FilterGroup`: `label`, `options`, `value`/`defaultValue`, `onChange`.

### Footer

Footer in `primary`: Logo mit Kurztext, Shop- und Service-Links, Newsletter mit hellem Button, Rechtliches und dezentes Wellenmuster am unteren Rand.

- Pflichtlinks (Impressum, Datenschutz, AGB, Widerruf) und „inkl. MwSt., zzgl. Versand“ stehen immer da.

Keine Props.

### Header

Header mit Logo, Navigation, Suche, Konto, Merkliste und Warenkorb (Zähler in `primary`), 76px ab `md`, 64px mobil.

- Mobil: Menü, Logo, Lupe, Konto, Merkliste, Warenkorb. Ab `md` erscheint die Suche, ab `lg` die Navigation.
- Die aktive Seite ist eine Pille in `primary-soft` mit Text in `primary` und `aria-current="page"`.

Props: `cartCount`, `favCount`, `onCartClick`, `onMenuClick`, `onSearch`, `current`, `nav`.

### Icon

Outline-Icons auf 24px-Raster, 1,75px Strich, runde Enden, ohne Füllung (Ausnahme: gefüllte Sterne in `Rating`, gefülltes Herz bei „gemerkt“).

- `name` aus `Tidenbohne.iconNames`, `size` 16/18/20/24 (Standard 20), Farbe über `currentColor`.
- Ohne `label` ist ein Icon dekorativ; Icon-Buttons beschriften immer den Button.
- `advisor` (Sprechblase mit Welle) gehört allein dem Kaufberater. `flame`, `leaf`, `truck` und `shield-check` sind für Vorteile vorgesehen.

### Logo

Logo der Tidenbohne: eine Kaffeebohne, deren Mittelfalz eine Welle ist (Tide + Bohne), daneben die Wortmarke in Fraunces und darunter „RÖSTEREI · HAMBURG“.

- `variant="full"` (Standard) im Header mit `height={40}`, im Footer `44` in `on-primary`. `variant="word"` ohne Zusatzzeile, wenn es eng wird. Mindesthöhe 28px, darunter nur das Icon.
- `variant="icon"`: Bohne auf Hafenblau für Favicon, App-Icon, Social-Avatar und Etiketten.
- Die Bohne ist `primary`, der Falz die Grundfarbe; die Schrift färbt sich über CSS `color`. Für `<img>` gibt es die SVGs in `assets/Logos`.
- Schutzraum rundum = Höhe der Bohne. Nicht verzerren, nicht umfärben (außer einfarbig), die Bohne nie drehen.

Props: `variant` (`full` | `word` | `icon`), `height`, `title`.

### Marquee

Laufband in `primary` mit Stichworten in Fraunces, getrennt durch kleine Bohnen: „Frisch geröstet · Fair gehandelt · Aus Hamburg …“.

- Volle Seitenbreite zwischen zwei Abschnitten, höchstens einmal pro Seite. Bei `prefers-reduced-motion` steht es still.
- Screenreader hören die Liste einmal (`aria-label`), nicht die Wiederholung.

Props: `items`.

### PhotoSlot

Platzhalter für echte Fotografie: eine getönte Fläche (`coffee-soft`, `primary-soft` oder `surface`) mit Strichzeichnung und Label „Foto: …“.

- Steht überall dort, wo später ein Foto hinkommt: Hero, Kategorien, Story, Prozess-Schritte, Galerie.
- Echte Fotos ersetzen ihn 1:1 im gleichen Format (`landscape` 4:3, `portrait` 4:5, `square`, `wide` 16:9) mit Radius `radius-xl`. Bildstil: warmes Tageslicht, echte Menschen und Orte in Hamburg, keine Stock-Collagen.

Props: `label`, `art` (`roast` | `cup` | `farm` | `harbor` | `beans` | `people`), `tone` (`coffee` | `harbor` | `kraft`), `ratio`.

### ProductCard

Produktkarte: weiße Karte mit Kraftpapier-Beutel, Herz zum Merken, Badges, Name (Fraunces), Kurzbeschreibung, Bewertung, Preis mit Grundpreis und einem breiten Button „In den Warenkorb“.

- Raster: 2 Spalten mobil, 3 ab `lg`, 4 ab `xl` (`tb-grid`, `tb-grid-4`), Abstand `space-4` bzw. `space-6`.
- Beim Hover kommen `shadow-sm` und ein kräftigerer Rand dazu. Der Name verlinkt die ganze Karte; Herz und Button bleiben separat erreichbar.
- Preis immer mit Grundpreis (PAngV). Ausverkauft: Bild gedimmt, Badge und deaktivierter Button.
- `ProductImage` zeigt den Beutel auf einer Tönung, die zur Sorte passt (`harbor`, `coffee`, `neutral`). Echte Produktfotos ersetzen ihn 1:1 (quadratisch).

Props: `product`, `weight`, `href`, `onAdd`, `adding`, `favorite`, `onFavorite`. Lade-Platzhalter: `ProductCardSkeleton`.

### QuantityStepper

Mengenauswahl (−/+) als Pille, 46px hoch (36px im Warenkorb mit vergrößerter Trefferfläche).

- „−“ ist bei `min` deaktiviert, „+“ bei `max`; die Zahl wird über `aria-live` angesagt.

Props: `value`/`defaultValue`, `min`, `max`, `onChange(n)`, `size`, `disabled`, `label`.

### Rating

Sternebewertung in `brass` mit Durchschnitt und Anzahl, zum Beispiel „★★★★★ 4,8 (214)“.

- Sterne sind nur Grafik. Der Accessible Name nennt Wert und Anzahl („4,8 von 5 Sternen, 214 Bewertungen“).
- 13px in Karten, 18px auf der Produktseite, 12px im Chat.

Props: `value`, `count`, `size`. Umsetzung: `storefront/src/components/ui/Rating.tsx`; Teilsterne entstehen, indem die gefüllte Sternreihe auf den Wert zugeschnitten wird. `showValue={false}` für eine einzelne Bewertung.

### Reveal

Lässt Inhalte beim Scrollen weich von unten einblenden (24px, `duration-slow`, `ease-out`), so wie die Appear-Effekte in Framer-Vorlagen.

- Um Abschnittsköpfe, Karten-Reihen, Bilder und Bewertungen legen. Gruppen staffeln mit `delay` in 80er-Schritten (0, 80, 160 …).
- Nie um Header, Navigation, Formulare im Fokus oder Preise im Warenkorb. Jedes Element wird nur einmal eingeblendet.
- Bei `prefers-reduced-motion` oder ohne IntersectionObserver ist der Inhalt sofort sichtbar.

Props: `as` (Element, Standard `div`), `delay` (ms), `className`, `children`.

### ReviewCard

Bewertungskarte: Sterne, Zitat in Fraunces, Initialen-Avatar, Name und Zubereitungsart.

- Drei nebeneinander ab `lg`, darüber eine Überschrift mit Durchschnitt („4,8 von 5“). Nur echte Bewertungen veröffentlichen; die Beispieltexte hier sind Platzhalter.

Props: `quote`, `name`, `meta`, `rating`. Umsetzung: `storefront/src/components/reviews/` (`ReviewCard`, `ReviewSection`); zusätzlich `example` (Badge „Beispiel“) und `product` (Link, nur Startseite), siehe offene Punkte.

### ScreenAdvisorMobile

Beispiel-Screen Berater-Chat auf Mobile (390 × 844): Empfehlungen mit Begründung und der Zustand „Nichts Passendes“.

### ScreenCategory

Beispiel-Screen Kategorieseite: Seitenkopf auf `surface`, Filter-Sidebar mit Berater-Hinweis, aktive Filter, Sortierung, Produktraster.

### ScreenHome

Beispiel-Screen Startseite (1440px): Top-Bar, Header, Hero mit Berater und Tipp-Karte, Vorteile, Bestseller, Laufband, Kategorien, Story mit Kennzahlen, „Von der Bohne in die Tasse“, Bewertungen, Newsletter, Footer.

### ScreenProduct

Beispiel-Screen Produktseite: Galerie, Bewertung, Preis, Gewicht, Mahlgrad, Menge, Vorteile, Geschmacksprofil mit Bohnen, Details, Berater-Hinweis, „Passt gut zu“.

### SearchField

Pillenförmiges Suchfeld auf `surface` mit Lupe, Leeren-Button und Ladezustand. Steht im Header ab `md`.

- Im Ruhezustand ohne Rahmen. Beim Hover erscheint `border-strong`, im Fokus wird die Fläche weiß mit Rahmen in `focus`.

Props: `value`/`defaultValue`, `onChange`, `onSubmit(query)`, `placeholder`, `label`, `loading`, `disabled`.

### Skeleton

Lade-Platzhalter in `surface` mit sanftem Pulsieren (aus bei `prefers-reduced-motion`). `ProductCardSkeleton` bildet die Karte nach.

- Erst nach 300ms anzeigen. Die Platzhalter sind `aria-hidden`, der Container setzt `aria-busy`.

Props: `variant`, `width`, `height`.

### SortSelect

Native Auswahlliste als Pille, für Sortierung (inline mit Label links) oder Formularfelder (`block`, z. B. Mahlgrad).

Props: `value`/`defaultValue`, `onChange`, `options`, `label`, `block`.

### TasteProfile

Geschmacksprofil mit fünf Bohnen je Kategorie (Säure, Körper, Röstung): gefüllte Bohnen in `primary`, leere als Kontur, rechts in Klartext („mild“, „kräftig“).

- Jede Zeile hat einen vollständigen Accessible Name („Säure: 2 von 5, mild“).
- `compact` ohne Klartext für Karten und Chat.

Props: `acidity`, `body`, `roast`, `compact`.

### TextField

Eingabefeld mit Label, Hinweis und Fehler, 46px hoch, Rahmen `border-strong`, Radius `radius-md`.

- Immer ein sichtbares `label`; der Platzhalter ist nur ein Beispiel.
- Fokus: Rahmen in `focus` plus weicher Ring in `primary-soft`. Fehler: Rahmen `danger`, Ring `danger-soft`, Meldung mit Icon über `aria-describedby`.

Props: `label`, `hint`, `error`, `id`, `inputClassName` und alle Input-Attribute.

### Toast

Kurze Rückmeldungen mit Icon, Titel, optionalem Text und einer Aktion: Erfolg, Info, Warnung, Fehler.

- Erfolg und Info verschwinden nach 5s, Fehler bleiben stehen (`role="alert"`). Fehler auf `danger-soft`, alle anderen weiß mit `shadow-md`.

Props: `tone`, `title`, `children`, `action`, `onAction`, `onClose`.

### TopBar

Schmale Leiste über dem Header in `primary` mit bis zu drei Versprechen (Versand, Röstfrische, Herkunft) mit Icons.

- Mobil nur das erste Versprechen, zentriert. Keine Links und keine Werbung für Rabatte.

Props: `items` (`[icon, text]`).

### WeightSelector

Gewichtsauswahl (250 g / 1 kg) als pillenförmiges Segmented Control mit `role="radiogroup"` und Pfeiltasten-Navigation.

- Die gewählte Option ist `primary` mit `on-primary`; `prices` zeigt den Preis als zweite Zeile.
- Ausverkaufte Größen sind durchgestrichen und werden beim Navigieren übersprungen.

Props: `value`/`defaultValue`, `onChange`, `options`, `prices`, `disabled`, `fullWidth`, `label`.

## Assets

### Logos

- `tidenbohne-logo.svg` — Hauptlogo für helle Gründe: Bohne in Hafenblau #1F3A4D mit Wellen-Falz, Schrift #26221F. Header, E-Mails, Rechnungen.
- `tidenbohne-logo-dark.svg` — für dunkle Gründe: Bohne #9CC3D9, Schrift #F3EEE7.
- `tidenbohne-logo-mono.svg` — einfarbig #26221F für Stempel, Etiketten, Druck.
- `tidenbohne-icon.svg` — App-Icon: helle Bohne auf Hafenblau. Apple-Touch-Icon, PWA, Social-Avatar.
- `tidenbohne-icon-kraft.svg` — hafenblaue Bohne auf Kraftpapier für Verpackung und Sticker.
- `favicon.svg` — Favicon, lesbar ab 16px.

Die Schrift (Fraunces 600, DM Sans 600) ist in Pfade umgewandelt, es wird keine Webfont benötigt. Mindesthöhe des Logos 28px, darunter nur das Icon.

### Icons

Eigenes Outline-Set, 24 × 24px, Strich 1,75px, runde Enden und Ecken, keine Füllungen. Die SVGs sind in Espresso #26221F gezeichnet; im Code die `Icon`-Komponente verwenden (`currentColor`). `advisor` gehört dem Kaufberater; `flame`, `leaf`, `truck`, `shield-check` sind für Vorteile; `portafilter`, `hand-filter`, `french-press`, `bean`, `cup` stehen für Zubereitungen; `star` wird in `Rating` gefüllt.

Die SVG-Dateien werden beim Bau der jeweiligen Komponente unverändert aus dem Design System übernommen (nicht nachgezeichnet).

## Abgleich mit dem Shop (offene Punkte)

Stellen, an denen das Design System etwas voraussetzt, das der Shop (Phase 1) noch nicht liefert. Lösungen nutzen nur bestehende Tokens und werden vor der Umsetzung abgestimmt.

| Thema                                | Design System                                      | Shop heute                                                                    | Vorschlag                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bewertungen (`Rating`, `ReviewCard`) | Sterne und Anzahl an Karten, Bewertungsabschnitt   | Demo-Shop ohne Kundschaft; das Design System verlangt „nur echte Bewertungen“ | **Vorschlag (umgesetzt):** ausgedachte Beispielbewertungen aus dem Seed, klar gekennzeichnet: Hinweis „Beispielbewertungen“ (`warning-soft`, wie der Demo-Hinweis der Rechtstexte) über dem Abschnitt und Badge „Beispiel“ (neutral) auf jeder Karte. `ReviewCard` zeigt auf der Startseite zusätzlich das bewertete Produkt als Link neben der Zubereitung. Ohne Bewertungen blenden sich Sterne und Abschnitt aus. Keine Sterne in den strukturierten Daten für Suchmaschinen |
| Badges „Neu“, „Bestseller“           | Badge an Produktkarten                             | Keine Daten dafür                                                             | **Vorschlag:** „Ausverkauft“ aus dem Bestand; „Neu“/„Bestseller“ später über Shopware-Felder (z. B. Tags)                                                                                                                                                                                                                                                                                                                                                                       |
| Gewichtsauswahl                      | Beispiel 250 g / 1 kg                              | Varianten 250 g / 500 g / 1 kg                                                | Komponente mit drei Optionen (Props sind generisch)                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Mahlgrad (Produktseite)              | Auswahl „Mahlgrad“                                 | Nicht im Datenmodell                                                          | **Vorschlag:** weglassen oder als Variante in Shopware ergänzen                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Geschmacksprofil (`TasteProfile`)    | Säure, Körper, Röstung je 1–5                      | Säure und Röstgrad dreistufig, kein „Körper“                                  | **Vorschlag:** Säure und Röstung abbilden (niedrig/hell = 2, mittel = 3, hoch/dunkel = 4, damit die Beschriftungen der Komponente passen: „mild“/„hell“ … „lebendig“/„dunkel“), „Körper“ erst mit Daten                                                                                                                                                                                                                                                                         |
| Produktnamen im Design System        | z. B. Elbnebel, Ebbe, Flut, Nordlicht              | Katalog aus Phase 1 (Speicherstadt, Elbtunnel, Ebbe Decaf …)                  | Beispielnamen sind Platzhalter, der Katalog gilt                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Mobile Schriftgrößen                 | `display` 40/44, `h1` 34/40, `h2` 28/34 unter `md` | –                                                                             | **Geklärt:** Das Komponenten-Stylesheet des Design Systems definiert sie (`.tb-display`, `.tb-h1`, `.tb-h2`); in `tidenbohne.css` übernommen. Als eigene Tokens wären sie im Design System trotzdem sauberer                                                                                                                                                                                                                                                                    |
| Badge „Neu“ auf Produktbild          | `Neu` (`primary-soft`) oben links auf dem Bild     | Auf dem hafenblauen Bildgrund (`primary-soft`) unsichtbar                     | **Vorschlag (umgesetzt):** Produkte mit „Neu“-Badge bekommen den neutralen Bildgrund (`surface`)                                                                                                                                                                                                                                                                                                                                                                                |
| Button in schmalen Karten            | „In den Warenkorb“, breiter Button                 | Passt mobil (2 Spalten) nicht in die Karte                                    | **Vorschlag (umgesetzt):** unter `sm` „In den Korb“ (Wortlaut aus `AdvisorProductCard`), `body-sm`, Innenabstand `space-4`; Grundpreis unter dem Preis                                                                                                                                                                                                                                                                                                                          |
| Kontakt in `AdvisorNoMatch`          | E-Mail-Adresse der Röster                          | Fiktiver Shop ohne echte Adresse                                              | **Vorschlag (umgesetzt):** Link auf die Kontaktseite statt E-Mail                                                                                                                                                                                                                                                                                                                                                                                                               |
| Checkout-Seite                       | Kein Screen                                        | Gastbestellung über die Store API                                             | **Vorschlag (umgesetzt):** zweispaltig wie die Produktseite (`7fr_5fr`): links Formular in Abschnitten (`legend` in `h3`), rechts die Bestellübersicht auf `surface` mit `radius-lg` (Summen wie im `CartDrawer`). Demo-Hinweis auf `warning-soft`, Fehlermeldung oben auf `danger-soft` mit `role="alert"`. Versand und Zahlung als Zeilen mit `border` auf `surface-raised`. Gesamtsumme in `price` direkt über „Zahlungspflichtig bestellen“ (Button primär, `lg`)           |
| Formular-Auswahl (`SelectField`)     | `SortSelect` mit `block`                           | Anrede im Checkout                                                            | **Vorschlag (umgesetzt):** `SortSelect` als `block` mit sichtbarem Label darüber wie bei `TextField`                                                                                                                                                                                                                                                                                                                                                                            |
| Bestellbestätigung                   | Kein Screen                                        | Seite nach der Bestellung                                                     | **Vorschlag (umgesetzt):** Hinweis „Bestellung eingegangen“ in `success-soft`, Eckdaten als Liste auf `surface`, Demo-Hinweis auf `warning-soft`                                                                                                                                                                                                                                                                                                                                |
| Merkliste, Konto, Newsletter         | Im Header bzw. Footer                              | Nicht im Umfang von Phase 2                                                   | Im Plan für Phase 2 klären                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
