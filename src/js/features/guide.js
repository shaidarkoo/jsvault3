function syncGuideAccordionState(sourcePrefix, activeSectionKey) {
  const allDetails = document.querySelectorAll(`details[id^="${sourcePrefix}GuideSec_"]`);
  allDetails.forEach(det => {
    const key = det.id.replace(`${sourcePrefix}GuideSec_`, '');
    const isCurrent = key === activeSectionKey;
    if (!isCurrent && det.open) det.open = false;
    det.classList.toggle('active-guide-sec', isCurrent);
  });

  const allTabs = document.querySelectorAll(`[data-action="jump-guide-section"][data-source="${sourcePrefix}"]`);
  allTabs.forEach(btn => {
    btn.classList.toggle('active-guide-tab', btn.dataset.section === activeSectionKey);
  });
}

function jumpToGuideSection(sourcePrefix, sectionKey, toggleIfOpen = false) {
  const mainDropdown = document.getElementById(`${sourcePrefix}GuideMainDropdown`);
  if (mainDropdown) mainDropdown.open = true;
  const target = document.getElementById(`${sourcePrefix}GuideSec_${sectionKey}`);
  if (!target) return;
  if (toggleIfOpen && target.open) {
    target.open = false;
    syncGuideAccordionState(sourcePrefix, '');
    return;
  }
  target.open = true;
  syncGuideAccordionState(sourcePrefix, sectionKey);
  target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function printUserGuidePdf() {
  const logoSvg = createVaultLogoSVG({ theme: 'light', compact: false });
  const guideWin = window.open('', '_blank', 'width=860,height=920');
  if (!guideWin) {
    showToast('Pop-up blockiert – bitte Pop-ups für den PDF-Druck erlauben.');
    return;
  }

  guideWin.document.open();
  guideWin.document.write(`
    <!DOCTYPE html>
    <html lang="de">
    <head>
      <meta charset="UTF-8" />
      <title>JS-Vault — Kinderleichter Schritt-für-Schritt-Leitfaden</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
          color: #0f172a;
          background: #ffffff;
          padding: 16mm 18mm;
          line-height: 1.55;
          font-size: 11pt;
        }
        .doc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          border-bottom: 2px solid #0f172a;
          padding-bottom: 12px;
          margin-bottom: 18px;
        }
        .doc-header-logo { width: 58px; height: 60px; flex-shrink: 0; }
        .doc-header-logo svg { width: 100%; height: 100%; display: block; }
        h1 { font-size: 20pt; font-weight: 800; letter-spacing: -0.02em; color: #0f172a; }
        .subtitle { font-size: 10.5pt; color: #475569; margin-top: 2px; }
        .intro-box {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-left: 4px solid #2563eb;
          border-radius: 6px;
          padding: 10px 14px;
          margin-bottom: 18px;
          font-size: 10pt;
        }
        h2 {
          font-size: 13pt;
          font-weight: 700;
          color: #1e293b;
          border-bottom: 1px solid #cbd5e1;
          padding-bottom: 4px;
          margin-top: 16px;
          margin-bottom: 8px;
          page-break-after: avoid;
        }
        h3 {
          font-size: 10.5pt;
          font-weight: 700;
          color: #2563eb;
          margin-top: 9px;
          margin-bottom: 4px;
          page-break-after: avoid;
        }
        ul, ol { padding-left: 18px; margin-bottom: 8px; }
        li { margin-bottom: 4px; font-size: 10pt; }
        code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          background: #f1f5f9;
          padding: 1px 5px;
          border-radius: 4px;
          font-size: 9.5pt;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0 14px;
          font-size: 9.5pt;
        }
        th, td {
          border: 1px solid #cbd5e1;
          padding: 7px 9px;
          text-align: left;
          vertical-align: top;
        }
        th { background: #f1f5f9; font-weight: 700; }
        .footer-note {
          margin-top: 22px;
          padding-top: 10px;
          border-top: 1px solid #cbd5e1;
          font-size: 9pt;
          color: #64748b;
          text-align: center;
        }
        @media print { body { padding: 0; } }
      </style>
    </head>
    <body>
      <div class="doc-header">
        <div>
          <h1>JS-Vault — Kinderleichter Leitfaden</h1>
          <div class="subtitle">Schritt für Schritt erklärt — ohne Fachchinesisch, für PC und Smartphone</div>
        </div>
        <div style="display: flex; align-items: center; gap: 12px;">
          <button type="button" onclick="window.print()" style="padding: 6px 12px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; color: #0f172a; font-size: 9.5pt; font-weight: 600; cursor: pointer;">Drucken / Als PDF speichern</button>
          <div class="doc-header-logo">${logoSvg}</div>
        </div>
      </div>

      <div class="intro-box">
        <strong>Was ist JS-Vault überhaupt?</strong> Stell dir vor, du hast im Keller, im Schrank oder im Zimmer viele Kisten und Regale — und weißt nach drei Monaten nicht mehr, in welcher Kiste welches Kabel, Werkzeug oder Spiel liegt. Mit <strong>JS-Vault</strong> legst du jede echte Kiste einmal als <strong>digitale Aufbewahrungsbox</strong> an, wirfst virtuell deine Sachen hinein und findest später in 2 Sekunden heraus, wo was liegt.
      </div>

      <h2>1. PC oder Handy? So bedienst du die Oberfläche</h2>
      <ul>
        <li><strong>Auto (ganz oben rechts — einfach so lassen):</strong> Das Programm merkt selbst, ob du gerade am großen PC oder am kleinen Handy bist, und passt alles automatisch an.</li>
        <li><strong>PC-Ansicht:</strong> Links stehen deine Boxen wie ein Inhaltsverzeichnis, rechts siehst du die große Liste mit allen Dingen.</li>
        <li><strong>Handy-Ansicht:</strong> Unten am Bildschirmrand hast du 5 große Fingertasten: <em>Inventar</em> (alle Sachen), <em>Boxen</em> (alle Kisten), das weiße <strong>+</strong> (neues Teil eintragen), <em>Scan</em> (Kamera) und <em>Einstell.</em> (Einstellungen).</li>
        <li><strong>Bank-Tresor Start-Animation:</strong> Beim Öffnen entriegelt sich die runde Tresortür mit geradem Logo &amp; Rainbow-Glow und gibt direkt den Blick auf deine App frei.</li>
      </ul>

      <h2>2. Digitale Aufbewahrungsboxen &amp; Farben anlegen</h2>
      <p style="font-size: 10pt; margin-bottom: 6px;"><strong>Wichtigste Regel:</strong> Bevor du einzelne Gegenstände einträgst, brauchst du mindestens eine Box (also das digitale Gegenstück zu deiner echten Kiste oder Schublade).</p>
      <ol>
        <li>Klicke auf <strong>+ Neue Box</strong>. Die Nummer (z.&nbsp;B. <code>BOX-01</code>) steht schon fertig drin.</li>
        <li><strong>Standort / Lagerort:</strong> Schreib rein, wo die Kiste steht (z.&nbsp;B. <em>Kellerregal</em>) — oder tippe einfach auf einen der Vorschlagsknöpfe darunter.</li>
        <li><strong>Box-Name:</strong> Gib der Kiste einen klaren Namen, z.&nbsp;B. <em>Kabel &amp; Ladegeräte</em>.</li>
        <li><strong>Oberkategorie &amp; Farbe:</strong> Wähle z.&nbsp;B. <em>Technik &amp; Kabel</em> — dann wird die Box automatisch <strong>Blau</strong>. Oder wähle selbst eine von 20 Farben bzw. deine Wunschfarbe.</li>
        <li><strong>Automatische Farb-Übernahme:</strong> Jeder Gegenstand, den du in diese Box legst, übernimmt automatisch deren Farbe!</li>
      </ol>

      <h2>3. Sachen (Artikel) einräumen, suchen &amp; umlagern</h2>
      <ul>
        <li><strong>Neues Teil eintragen:</strong> Klicke auf <strong>+ Artikel erfassen</strong> (PC) bzw. auf das weiße <strong>+</strong> (Handy), wähle deine Box und tippe den Namen ein.</li>
        <li><strong>Extra für Schallplatten (Vinyl):</strong> Sobald du <em>Vinyl</em> als Kategorie auswählst, erscheint automatisch ein extra Feld für das <strong>Erscheinungsjahr</strong> (z.&nbsp;B. <code>1984</code>).</li>
        <li><strong>Vier klare Status-Farben:</strong> <em>Eingelagert</em> (Blau = liegt in der Box — ersetzt automatisch altes „Verstaut“), <em>In Benutzung</em> (Grün = benutzt du gerade), <em>Verliehen</em> (Gelb = an Freunde verliehen) und <em>Aussortieren</em> (Rot = soll weg).</li>
        <li><strong>Sekundenschnell umräumen:</strong> Wähle in der Liste einfach im Box-Feld eine andere Kiste aus — sofort ist das Teil umgelagert und übernimmt die neue Box-Farbe.</li>
      </ul>

      <h2>4. Fotos machen (ohne deine Handy-Galerie zuzumüllen)</h2>
      <ul>
        <li>Klicke beim Eintragen auf <strong>Kamera öffnen</strong> und drücke den weißen runden Auslöser.</li>
        <li><strong>Dein Vorteil:</strong> Das Foto landet <strong>NICHT</strong> zwischen deinen normalen Handy-Fotos! Es wird automatisch winzig klein gerechnet (~20&nbsp;KB) und direkt im Programm gespeichert.</li>
      </ul>

      <h2>5. Auto-Sync (Vinyl &amp; CD) sowie Barcode- &amp; QR-Scanner</h2>
      <ul>
        <li><strong>Neu — „↻ Sync“ für Platten &amp; CDs ohne Barcode:</strong> Bei den Kategorien <strong>Vinyl</strong> oder <strong>CD</strong> erscheint neben dem Titel der Knopf <strong>↻ Sync</strong>. Tippe <em>Interpret &amp; Albumtitel</em> ein → JS-Vault holt über die offizielle <strong>MusicBrainz Release-Group</strong> immer das echte <strong>Original-Erstveröffentlichungsjahr</strong> (keine Remaster/Reissue-Jahre) plus den passenden <strong>Barcode</strong> in die Notizen!</li>
        <li><strong>CDs &amp; Bücher automatisch scannen:</strong> Tippe im Artikel-Fenster auf <strong>Barcode scannen (CD / EAN)</strong> und halte den Strichcode vor die Kamera. JS-Vault sucht über <em>MusicBrainz</em>, <em>iTunes</em> und <em>OpenLibrary</em> selbstständig <strong>Künstler, Albumtitel &amp; Erscheinungsjahr</strong> heraus!</li>
        <li><strong>Kisten-QR-Code scannen:</strong> Tippe unten auf <strong>Scan</strong> (Handy) bzw. <strong>QR &amp; Barcode</strong> (PC) und halte die Kamera auf dein Kisten-Etikett — sofort siehst du den gesamten Inhalt der Kiste.</li>
      </ul>

      <h2>6. Standard-Sticker &amp; Reifen-/Ersatzteil-Tags drucken</h2>
      <ul>
        <li><strong>Zwei Etiketten-Arten zur Wahl:</strong> Schalte im QR-Fenster oben einfach zwischen <strong>Standard-Sticker</strong> (quer, für Kisten) und dem neuen <strong>Reifen- / Ersatzteil-Tag</strong> (hochkant mit gestrichelter <strong>Loch-Markierung</strong> für Kabelbinder oder Schnur) um.</li>
        <li><strong>Inhaltsliste an/aus:</strong> Über dem Etikett kannst du per Häkchen entscheiden, ob die komplette Artikelliste der Box mit auf den Aufkleber gedruckt wird oder nicht.</li>
        <li><strong>Druck-Tipp für Reifen &amp; Garage:</strong> Drucke das Tag auf <strong>160–250 g/m² Karton</strong>, laminiere es ein (5 mm Rand), loche durch die Markierung und befestige es mit einem Kabelbinder. Oder speichere es <strong>Als PNG</strong> für Bluetooth-Stickerdrucker (<em>Phomemo</em>, <em>Niimbot</em>, <em>Brother</em>).</li>
      </ul>

      <h2>7. GitHub Cloud-Sync (Handy &amp; Laptop automatisch verbinden)</h2>
      <h3>Einfach erklärt</h3>
      <p style="font-size: 10pt; margin-bottom: 6px;">Damit Handy und Laptop immer denselben Stand haben, nutzt JS-Vault ein kostenloses <strong>privates Schließfach bei GitHub</strong> (<em>privates Gist</em>). Der <strong>Token</strong> (<code>ghp_...</code>) ist dein Schlüssel, die <strong>Gist-ID</strong> ist die Nummer deines Schließfachs.</p>
      <ol>
        <li><strong>1. Gerät einrichten (z.&nbsp;B. PC):</strong> Unter <code>github.com/settings/tokens</code> einen Token (classic) <strong>nur mit Haken bei <code>gist</code></strong> erstellen, in JS-Vault einfügen und <strong>Gist-ID leer lassen</strong> → auf <em>Verbinden</em> klicken.</li>
        <li><strong>2. Gerät verbinden (z.&nbsp;B. Laptop oder Handy):</strong> Am 1. Gerät auf <em>Zugangsdaten für Handy kopieren</em> klicken und am 2. Gerät <strong>Token UND Gist-ID</strong> eintragen → fertig!</li>
        <li><strong>Alles läuft von selbst:</strong> Jede Änderung wird nach ca. 0,65&nbsp;Sek. automatisch hochgeladen und beim Öffnen auf dem anderen Gerät automatisch geladen (oder jederzeit per <code>↻ Sync</code>).</li>
      </ol>

      <h2>8. Backups, Excel-Listen &amp; eigene Kategorien</h2>
      <table>
        <thead>
          <tr>
            <th style="width: 30%;">Funktion</th>
            <th>Was du damit machen kannst</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Lagerorte umbenennen</strong></td>
            <td>Stellst du ein Regal um, benennst du den Ort einmal um — alle Boxen dort werden automatisch angepasst.</td>
          </tr>
          <tr>
            <td><strong>JSON-Backup &amp; Excel-CSV</strong></td>
            <td>Sicherheitskopie inklusive Fotos herunterladen (dein geheimer Token wird automatisch entfernt) oder fertige Excel-Tabelle exportieren.</td>
          </tr>
          <tr>
            <td><strong>Eigene Farben &amp; Kürzel</strong></td>
            <td>8 App-Akzentfarben (inkl. animiertem <em>Rainbow-Modus</em>, die Anleitung passt sich automatisch an) sowie eigene ID-Kürzel (<code>ART-</code> / <code>BOX-</code>) festlegen.</td>
          </tr>
        </tbody>
      </table>

      <div class="footer-note">
        JS-Vault — PC &amp; Handy-App Inventarsystem · Stand: ${new Date().toLocaleDateString('de-DE')}
      </div>
    </body>
    </html>
  `);
  guideWin.document.close();
}
