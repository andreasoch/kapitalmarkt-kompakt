# Kapitalmarkt kompakt

Ein Börsen-Cockpit auf einem Bildschirm: Aktien weltweit, Renten mit Zinskurve, Devisen, Rohstoffe, Marktstimmung und Schlagzeilen, aus Sicht eines Fondsanlegers. Läuft im Browser auf PC, Laptop und Handy und lässt sich als App installieren.

Mit KI gebaut: Claude von Anthropic.

## So funktioniert es

- `scripts/fetch-data.mjs` holt die Daten ohne API-Schlüssel und schreibt `site/data.json`.
- Der GitHub-Workflow `.github/workflows/pages.yml` startet das Skript werktags alle 30 Minuten (am Wochenende alle 4 Stunden) und veröffentlicht `site/` auf GitHub Pages.
- Fällt eine Quelle aus, bleibt deren letzter Stand stehen.
- Die Seite lädt `data.json` beim Öffnen und alle 10 Minuten neu. Offline zeigt sie den zuletzt geladenen Stand.

## Quellen

| Bereich | Quelle |
|---|---|
| Indizes, Anleihe-ETFs, Devisen, Rohstoffe | Yahoo Finance (inoffizielle Schnittstelle, verzögert) |
| Euro-Zinskurve (AAA), EZB-Einlagensatz | EZB Data Portal |
| High-Yield-Risikoaufschläge Euro und USA | FRED (ICE BofA) |
| Schlagzeilen | tagesschau.de, RSS Finanzen |

Keine Anlageberatung. Alle Kurse ohne Gewähr.

## Einmalige Einrichtung

1. Repository → **Settings → Pages → Build and deployment → Source: „GitHub Actions“**.
2. Repository → **Actions** → Workflow „Daten holen und Seite veröffentlichen“ → **Run workflow**.
3. Die Seite liegt danach unter `https://<github-name>.github.io/kapitalmarkt-kompakt/`.

Hinweis: GitHub pausiert zeitgesteuerte Workflows in öffentlichen Repositories, wenn 60 Tage lang nichts im Repository passiert. Dann einmal unter Actions wieder aktivieren.
