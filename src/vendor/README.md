# Eingebettete Bibliotheken

Diese Dateien werden beim Build direkt in `index.html` eingebettet. Es wird nichts von fremden Servern geladen.

| Datei | Bibliothek | Version | Quelle |
|---|---|---|---|
| `qrcode.min.js` | qrcodejs (QR-Codes zeichnen) | 1.0.0 | npm `qrcodejs` |
| `jsqr.min.js` | jsQR (QR-Codes aus Kamerabildern lesen) | 1.4.0 | npm `jsqr`, `dist/jsQR.js` mit terser verkleinert |
| `zxing.min.js` | ZXing (Barcodes lesen) | 0.21.3 | npm `@zxing/library`, `umd/index.min.js` |

Aktualisieren: Paket per `npm pack <name>@<version>` laden, Datei ersetzen, `npm test` ausführen.
