# JS Vault

Persönliche Inventar-App für Lagerboxen, Trikots, Reifen, Spiele, CDs und Vinyl.
Läuft komplett im Browser (Desktop und Handy), optional mit Cloud-Sync über einen privaten GitHub Gist.

Das Ergebnis ist **eine einzige HTML-Datei** (`dist/index.html`). Der Quelltext liegt in Modulen unter `src/`.

## Schnellstart

```bash
npm install            # einmalig
npm run build          # erzeugt dist/
npm test               # Build + Unit-Tests + Browser-Tests
```

Für die Browser-Tests einmalig `npx playwright install chromium` ausführen.

`dist/` enthält alles zum Veröffentlichen: `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`.
Die App funktioniert auch, wenn du nur `index.html` verwendest (dann ohne Offline-Modus und Installation).

## Aufbau

```
src/
  index.template.html   HTML-Gerüst (Dialoge, Seitenstruktur)
  styles/main.css       gesamtes Design
  vendor/               eingebettete Bibliotheken (QR, Barcode)
  modules.json          Reihenfolge der JS-Module
  js/
    core/       Zustand, Konstanten, Schema-Version, Hilfsfunktionen
    storage/    Laden/Speichern, Foto-Speicher (IndexedDB), Bereinigung, Export-Daten
    sync/       GitHub-Gist-Sync, lokale Datei
    ui/         Darstellung, Dialoge, Navigation, Einstellungen, Ereignisse
    features/   Artikel/Boxen/Kategorien, Scanner, Kamera, Etiketten, Suche in Online-Datenbanken, Import/Export
    app/        Start (init, pwa, main)
  pwa/          Manifest, Service Worker, Icons
tests/          unit.test.mjs (schnell, ohne Browser), e2e.test.mjs (Chromium)
build.mjs       Build-Skript (ohne Abhängigkeiten, reines Node)
```

Die Module sind normale Skripte, die der Build in der Reihenfolge aus `modules.json` zusammenfügt.
Funktionen sind global sichtbar, so wie vorher in der einen Datei. Eine neue Datei legst du unter `src/js/...` an
und trägst sie in `modules.json` ein.

## Datenmodell

- Lokal: `localStorage` (`js_vault_pro_v5`) enthält Einstellungen, Kategorien, Boxen und Artikel. Fotos stehen dort nur als Verweis `idb:<Schlüssel>`; die Bilder selbst liegen in IndexedDB (`js_vault_photos`).
- Im Arbeitsspeicher, im Export und im Gist sind Fotos immer vollständige Data-URLs. Das Gist-Format hat sich dadurch nicht geändert.
- `schemaVersion` (aktuell 3) steht in Speicher und Export. Neue Felder bekommen eine Migration in `src/js/core/schema.js` (`migrateVault`).
- Kategorien haben einen **Typ** (`standard`, `vinyl`, `cd`, `game`, `tire`, `apparel`, `jersey`). Der Typ bestimmt die Zusatzfelder (siehe `src/js/features/item-fields.js`).
- Geheimnisse (`githubToken`, `githubGistId`, `rawgKey`) bleiben auf dem Gerät: nicht im Export, nicht im Gist.

### Neuen Kategorie-Typ ergänzen

1. Namen in `CATEGORY_TYPES` und Erkennung in `inferCategoryType` eintragen (`core/schema.js`).
2. `isXxxCategory`-Funktion in `features/item-fields.js` und Felder in `toggleReleaseYearField` ergänzen.
3. Formularfelder in `index.template.html`, Speichern in `saveItem` (`features/crud.js`), Option im Kategorie-Dialog.
4. Test in `tests/e2e.test.mjs` ergänzen.

## Veröffentlichen (GitHub Pages)

1. Repository anlegen und den Ordner hochladen (ohne `node_modules` und `dist`, siehe `.gitignore`).
2. Repository → Settings → Pages → Source: **GitHub Actions**.
3. Bei jedem Push auf `main` baut, testet und veröffentlicht `.github/workflows/pages.yml` die App.
4. Die Adresse (`https://<name>.github.io/<repo>/`) auf dem Handy öffnen und „Zum Startbildschirm hinzufügen“ wählen.

Die Seite ist öffentlich, deine Daten aber nicht: Sie liegen im Browser und im privaten Gist. Trage nie Token oder Schlüssel in den Quelltext ein.

## Sicherheit

- Content-Security-Policy im HTML: Verbindungen nur zu GitHub, iTunes, MusicBrainz, OpenLibrary, UPCitemdb und RAWG; keine fremden Skripte.
- Alle Importdaten werden in `sanitizeVaultData` bereinigt (IDs, Farben, Bild-Adressen, Mengen).
- Foto-Uploads: nur Bilddateien bis 15 MB; unlesbare Dateien werden verworfen.
- Der GitHub-Token braucht nur das Recht „gist“.

## Externe Dienste

| Dienst | Zweck | Schlüssel |
|---|---|---|
| GitHub Gist | Cloud-Sync | eigener Token |
| iTunes, MusicBrainz, OpenLibrary | Musik- und Buchdaten per Barcode/Titel | nein |
| UPCitemdb | Produktname per Barcode (Spiele, Sonstiges) | nein, ca. 100 Abfragen/Tag |
| RAWG | Spiele: Jahr, Plattform, Cover | kostenloser Schlüssel (Einstellungen). Nur für nicht-kommerzielle Nutzung, Link zu RAWG ist Pflicht und in der App enthalten |

## Offline und Updates

Der Service Worker (`sw.js`) lädt die App zuerst aus dem Netz und fällt offline auf den Zwischenspeicher zurück. API-Aufrufe werden nie zwischengespeichert.
Nach einem Update erscheint ein Hinweis „Neue Version aktiv“. Die aktuelle Version steht in den Einstellungen unter „Speicher & Lokales Backup“.
