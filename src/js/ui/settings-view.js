function buildSettingsMarkup(sourcePrefix) {
  const hasGist = isGistConfigured();

  const catListHtml = appState.categories.map(cat => {
    const count = appState.items.filter(i => i.category === cat.name).length;
    return `
      <div class="cat-manager-row">
        <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
          <span class="cat-badge" style="${getCategoryStyleAttr(cat.name)}">${esc(cat.name)}</span>
          <span style="font-size: 11px; color: var(--text-muted);">${count} Artikel · ${esc(cat.prefix || '')}</span>
        </div>
        <div style="display: flex; gap: 4px; flex-shrink: 0;">
          <button type="button" class="btn btn-icon btn-sm" data-action="open-edit-category" data-id="${cat.id}" title="Kategorie bearbeiten">✎</button>
          <button type="button" class="btn btn-icon btn-sm" style="color: var(--danger-fg);" data-action="delete-category" data-id="${cat.id}" title="Kategorie löschen">✕</button>
        </div>
      </div>
    `;
  }).join('');

  const newCatSwatchesHtml = buildColorPickerGridHtml(
    appState.newCatColor,
    'select-new-cat-color',
    `${sourcePrefix}NewCatCustomColor`
  );

  const previewTokens = getColorTokens(appState.newCatColor);

  const accentPresetsHtml = ACCENT_PRESETS.map(p => `
    <button type="button" class="accent-preset-btn ${appState.settings.accentId === p.id ? 'selected' : ''}" data-action="set-accent-preset" data-preset="${p.id}">
      <span style="width: 12px; height: 12px; border-radius: 50%; background: ${p.hex}; display: inline-block;"></span>
      ${p.name}
    </button>
  `).join('');

  return `
    <!-- KARTE: KINDERLEICHTER JS-VAULT LEITFADEN (GANZ OBEN ALS DROPDOWN) -->
    <div class="settings-card guide-accordion-card" style="${sourcePrefix === 'pc' ? 'grid-column: 1 / -1;' : ''}">
      <details id="${sourcePrefix}GuideMainDropdown" style="width: 100%;">
        <summary class="guide-main-summary" data-guide-main-toggle="${sourcePrefix}" style="cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-weight: 600; font-size: 14px; list-style: none; user-select: none;">
          <span style="display: flex; align-items: center; gap: 8px;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
            </svg>
            JS-Vault Anleitung (Hier klicken zum Aufklappen ▾)
          </span>
          <span class="id-badge guide-main-badge">HANDBUCH</span>
        </summary>

        <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--accent-border);">
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;">
            <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5; flex: 1; min-width: 240px;">
              <strong>Kurz gesagt:</strong> Lege jede echte Kiste oder Schublade einmal als <strong>digitale Aufbewahrungsbox</strong> an, trage deine Sachen ein und finde alles in 2 Sekunden wieder. <strong>Klicke auf ein Thema zum Direktsprung:</strong>
            </p>
            <button type="button" class="btn btn-sm btn-blue" data-action="print-user-guide">
              Anleitung öffnen
            </button>
          </div>

          <!-- SCHNELLWAHL-TABS ZUM DIREKTEN HINSPRINGEN -->
          <div class="guide-tab-strip" style="display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; background: var(--bg-base); border: 1px solid var(--accent-border); border-radius: 10px;">
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="ansicht">1. PC &amp; Handy-Ansicht</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="boxen">2. Digitale Aufbewahrungsboxen</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="artikel">3. Sachen einräumen &amp; suchen</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="kamera">4. Fotos ohne Galerie-Müll</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="scanner">5. CD-Sync &amp; Scanner</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="etiketten">6. Sticker &amp; Reifen-Tags</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="cloud">7. GitHub Cloud-Sync</button>
            <button type="button" class="btn btn-sm guide-tab-btn" data-action="jump-guide-section" data-source="${sourcePrefix}" data-section="backups">8. Backups &amp; Excel</button>
          </div>

          <div style="display: grid; grid-template-columns: ${sourcePrefix === 'pc' ? 'repeat(2, minmax(0, 1fr))' : '1fr'}; gap: 10px;">
            <details id="${sourcePrefix}GuideSec_ansicht" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                1. PC oder Handy? So bedienst du die Oberfläche
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Auto (ganz oben rechts):</strong> Einfach so lassen — das Programm merkt von selbst, ob du am großen PC oder am kleinen Handy bist.</li>
                <li><strong>PC-Ansicht:</strong> Links stehen deine Boxen wie ein Inhaltsverzeichnis, rechts siehst du die große Liste mit allen Gegenständen.</li>
                <li><strong>Handy-Ansicht:</strong> Unten am Bildschirm hast du 5 große Fingertasten: <em>Inventar</em> (alle Sachen), <em>Boxen</em> (alle Kisten), das weiße <strong>+</strong> (neues Teil), <em>Scan</em> (Kamera) und <em>Einstell.</em></li>
                <li><strong>Als App aufs Handy legen:</strong> Im Handy-Browser einfach im Menü auf <em>„Zum Startbildschirm hinzufügen“</em> tippen — schon startet JS-Vault mit eigenem Symbol im Vollbild.</li>
                <li><strong>Bank-Tresor Start-Animation:</strong> Beim Öffnen entriegelt sich die runde Tresortür mit geradem Logo &amp; Rainbow-Glow und gibt direkt den Blick auf deine App frei.</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_boxen" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                2. Digitale Aufbewahrungsboxen &amp; Farben anlegen
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Schritt 1 — Box erstellen:</strong> Klicke auf <strong>+ Neue Box</strong>. Die Nummer (z.&nbsp;B. <code>BOX-01</code>) steht schon fertig drin.</li>
                <li><strong>Schritt 2 — Ort &amp; Name:</strong> Schreib rein, wo die Kiste steht (z.&nbsp;B. <em>Kellerregal</em> — oder tippe einfach auf einen der Vorschlagsknöpfe) und gib ihr einen Namen wie <em>Kabel &amp; Adapter</em>.</li>
                <li><strong>Schritt 3 — Oberkategorie &amp; Farbe:</strong> Wähle z.&nbsp;B. <em>Technik &amp; Kabel</em> — dann wird die Box automatisch <strong>Blau</strong>. Oder wähle selbst eine von 20 Farben bzw. deine Wunschfarbe.</li>
                <li><strong>Automatische Farb-Übernahme:</strong> Alle Gegenstände, die du in diese Box legst, leuchten automatisch in der Farbe der Box!</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_artikel" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                3. Sachen (Artikel) einräumen, suchen &amp; umlagern
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Teil eintragen:</strong> Klicke auf <strong>+ Artikel erfassen</strong> (PC) bzw. auf das weiße <strong>+</strong> (Handy), wähle die Box und tippe den Namen ein.</li>
                <li><strong>Merkt sich deine letzte Wahl:</strong> Wenn du viele Sachen nacheinander einträgst, bleiben deine <strong>zuletzt benutzte Box &amp; Kategorie</strong> beim nächsten Mal einfach vorausgewählt.</li>
                <li><strong>Extra für Schallplatten (Vinyl):</strong> Wählst du als Kategorie <em>Vinyl</em>, taucht automatisch ein extra Feld für das <strong>Erscheinungsjahr</strong> (z.&nbsp;B. <code>1984</code>) auf.</li>
                <li><strong>Vier klare Status-Farben:</strong> <em>Eingelagert</em> (Blau = liegt in der Box — ersetzt automatisch altes „Verstaut“), <em>In Benutzung</em> (Grün = benutzt du gerade), <em>Verliehen</em> (Gelb = an Freunde verliehen) und <em>Aussortieren</em> (Rot = soll weg).</li>
                <li><strong>Sortieren &amp; Schnellfilter:</strong> Klicke am PC oben auf eine <strong>Spaltenüberschrift</strong> (z.&nbsp;B. <em>Name</em> oder <em>Menge</em>), um die Liste zu sortieren. Über der Liste hast du direkte Knöpfe für <em>Nur Verliehen</em>, <em>Ohne Foto</em> und <em>Aussortieren</em>.</li>
                <li><strong>Sekundenschnell umräumen:</strong> Wähle in der Liste einfach im Box-Feld eine andere Kiste aus — sofort ist das Teil umgelagert und übernimmt die neue Box-Farbe.</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_kamera" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                4. Fotos machen (ohne deine Handy-Galerie zuzumüllen)
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>So geht's:</strong> Klicke beim Eintragen auf <strong>Kamera öffnen</strong> und drücke den runden weißen Auslöser.</li>
                <li><strong>Kein Galerie-Chaos:</strong> Das Foto landet <strong>NICHT</strong> zwischen deinen normalen Handy-Fotos! Es wird automatisch winzig klein gerechnet (~20&nbsp;KB) und direkt in JS-Vault gespeichert.</li>
                <li><strong>Großansicht:</strong> Tippst du später in der Liste auf das kleine Vorschaubild, öffnet es sich groß.</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_scanner" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                5. Auto-Sync (Vinyl &amp; CD) sowie Barcode- &amp; QR-Scanner
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Neu — „↻ Sync“ für Platten &amp; CDs ohne Barcode:</strong> Wählst du die Kategorie <strong>Vinyl</strong> oder <strong>CD</strong>, erscheint neben dem Titel der Knopf <strong>↻ Sync</strong>. Tippe einfach <em>Interpret &amp; Albumtitel</em> ein → JS-Vault trägt den <strong>sauberen Albumtitel</strong> (ohne Zusätze wie <em>(Remastered)</em>), das echte <strong>Original-Erstveröffentlichungsjahr</strong> plus den passenden <strong>Barcode</strong> in die Notizen ein.</li>
                <li><strong>Auswahl-Liste bei mehreren Treffern:</strong> Findet das Programm mehrere passende Alben, erscheint direkt darunter eine kleine Auswahl-Liste — einfach das richtige Album antippen!</li>
                <li><strong>CDs &amp; Bücher per Kamera scannen:</strong> Tippe im Artikel-Fenster auf <strong>Barcode scannen (CD / EAN)</strong> und halte den Strichcode vor die Kamera. JS-Vault sucht über <em>MusicBrainz</em>, <em>iTunes</em> und <em>OpenLibrary</em> selbstständig <strong>Künstler, Albumtitel &amp; Jahr</strong> heraus!</li>
                <li><strong>Kisten-QR-Code scannen:</strong> Tippe unten auf <strong>Scan</strong> (Handy) bzw. <strong>QR &amp; Barcode</strong> (PC) und halte die Kamera auf dein Kisten-Etikett — sofort siehst du den gesamten Inhalt der Kiste.</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_etiketten" class="guide-sec-card">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                6. Standard-Sticker, Reifen-Tags &amp; A4-Sammeldruck
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Zwei Etiketten-Arten zur Wahl:</strong> Schalte im QR-Fenster oben einfach zwischen <strong>Standard-Sticker</strong> (quer, für Kisten &amp; Regale) und dem neuen <strong>Reifen- / Ersatzteil-Tag</strong> (hochkant mit gestrichelter <strong>Loch-Markierung</strong> für Kabelbinder oder Schnur) um.</li>
                <li><strong>A4-Sammeldruck für Reifen &amp; Ersatzteile:</strong> Mit dem blauen Knopf <strong>A4-Sammeldruck</strong> druckst du alle gefilterten Tags nebeneinander auf eine einzige A4-Seite — ideal zum Ausschneiden und Beschriften von 4 Reifen oder mehreren Ersatzteilen auf einmal.</li>
                <li><strong>Inhaltsliste an/aus:</strong> Über dem Etikett kannst du per Häkchen entscheiden, ob die komplette Artikelliste der Box mit auf den Aufkleber gedruckt wird oder nicht.</li>
                <li><strong>Druck-Tipp für Garage &amp; Reifen:</strong> Drucke das Tag auf <strong>160–250 g/m² Karton</strong>, laminiere es ein (5 mm Rand), loche oben durch die Markierung und befestige es mit einem Kabelbinder. Oder speichere es <strong>Als PNG</strong> (klappt jetzt auch im Tag-Format!) für Bluetooth-Thermodrucker (<em>Phomemo</em>, <em>Niimbot</em>, <em>Brother</em>).</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_cloud" class="guide-sec-card" style="${sourcePrefix === 'pc' ? 'grid-column: 1 / -1;' : ''}">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                7. GitHub Cloud-Sync (Handy &amp; Laptop automatisch verbinden)
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Einfach erklärt:</strong> Damit Handy und Laptop immer denselben Stand haben, nutzt JS-Vault ein kostenloses <strong>privates Schließfach bei GitHub</strong> (<em>privates Gist</em>). Niemand sonst kann deine Daten sehen.</li>
                <li><strong>Die zwei Schlüssel:</strong> Der <strong>Token</strong> (<code>ghp_...</code>) ist dein Schlüssel, die <strong>Gist-ID</strong> ist die Nummer deines Schließfachs.</li>
                <li><strong>1. Gerät einrichten (z.&nbsp;B. PC):</strong> Unter <code>github.com/settings/tokens</code> einen Token (classic) <strong>nur mit Haken bei <code>gist</code></strong> erstellen, unten einfügen und <strong>Gist-ID leer lassen</strong> → auf <em>Verbinden</em> klicken.</li>
                <li><strong>2. Gerät verbinden (z.&nbsp;B. Laptop oder Handy):</strong> Am 1. Gerät auf <em>Zugangsdaten für Handy kopieren</em> klicken und am 2. Gerät <strong>Token UND Gist-ID</strong> eintragen → fertig!</li>
                <li><strong>Danach läuft alles von selbst:</strong> Jede Änderung wird nach ca. 0,65&nbsp;Sek. automatisch hochgeladen und beim Öffnen auf dem anderen Gerät automatisch geladen (oder jederzeit per <code>↻ Sync</code>).</li>
              </ul>
            </details>

            <details id="${sourcePrefix}GuideSec_backups" class="guide-sec-card" style="${sourcePrefix === 'pc' ? 'grid-column: 1 / -1;' : ''}">
              <summary style="cursor: pointer; font-size: 13px; font-weight: 700; color: var(--text-primary);">
                8. Backups, Excel-Listen, Lagerorte &amp; Farben anpassen
              </summary>
              <ul class="guide-step-list" style="margin-top: 8px;">
                <li><strong>Lagerorte umbenennen:</strong> Stellst du ein Regal um, benennst du den Ort unter <em>Lagerorte der Boxen verwalten</em> einmal um — alle Boxen dort werden automatisch angepasst.</li>
                <li><strong>JSON-Backup &amp; Excel-CSV:</strong> Du kannst jederzeit eine Sicherheitskopie herunterladen (dein geheimer Token wird dabei automatisch entfernt) oder eine fertige Excel-Tabelle exportieren.</li>
                <li><strong>Eigene Farben &amp; Kürzel:</strong> Unter <em>App-Farbsystem</em> wählst du deine Lieblingsfarbe (inkl. animiertem <em>Rainbow-Modus</em>) — die Anleitung passt sich automatisch live an — und legst deine Kürzel (<code>ART-</code> / <code>BOX-</code>) fest.</li>
              </ul>
            </details>
          </div>
        </div>
      </details>
    </div>

    <!-- KARTE 0: GITHUB CLOUD-SYNC (PC & HANDY ECHTZEIT-DATENBANK) -->
    <div class="settings-card" style="${sourcePrefix === 'pc' ? 'grid-column: 1 / -1;' : ''} border-color: ${hasGist ? 'rgba(16, 185, 129, 0.5)' : 'var(--accent-border)'};">
      <div class="settings-card-title">
        <span style="display: flex; align-items: center; gap: 8px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
          </svg>
          GitHub Cloud-Sync (PC &amp; Handy ohne Downloads)
        </span>
        <span class="id-badge" style="${hasGist ? 'color: #34d399; border-color: rgba(16,185,129,0.4);' : ''}">
          ${hasGist ? 'VERBUNDEN ✓' : 'EMPFOHLEN'}
        </span>
      </div>

      <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.45;">
        Speichert deine Datenbank direkt in einem <strong>privaten GitHub Gist</strong>. Keine Downloads aufs Handy, keine doppelten Dateien – jede Änderung auf Handy oder PC wird sofort synchronisiert.
      </p>

      ${hasGist ? `
        <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.35); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px;">
          <div style="font-family: var(--font-mono); font-size: 11px; color: #34d399; word-break: break-all;">
            <strong>Gist-ID:</strong> ${esc(appState.settings.githubGistId)}
            ${cloudState.lastSyncedAt ? `<br/><strong>Letzter Sync:</strong> ${cloudState.lastSyncedAt} Uhr` : ''}
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button type="button" class="btn btn-sm btn-emerald" data-action="gist-sync-now">↓ Jetzt vom Cloud-Stand laden</button>
            <button type="button" class="btn btn-sm" data-action="gist-push-now">↑ Jetzt in Cloud speichern</button>
            <button type="button" class="btn btn-sm" data-action="gist-copy-pairing">Zugangsdaten für Handy kopieren</button>
            <button type="button" class="btn btn-sm btn-danger" data-action="gist-disconnect">Trennen</button>
          </div>
        </div>
      ` : `
        <div style="display: grid; grid-template-columns: ${sourcePrefix === 'pc' ? '1fr 1fr' : '1fr'}; gap: 10px;">
          <div>
            <span style="font-size: 11px; color: var(--text-secondary); display: block; margin-bottom: 4px;">1. GitHub Personal Access Token (nur Recht „gist“) *</span>
            <input type="password" id="${sourcePrefix}GithubToken" value="${esc(appState.settings.githubToken || '')}" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" autocomplete="off" spellcheck="false" style="font-family: var(--font-mono);" />
          </div>
          <div>
            <span style="font-size: 11px; color: var(--text-secondary); display: block; margin-bottom: 4px;">2. Gist-ID (Am PC leer lassen → wird erstellt! Am Handy vom PC einfügen)</span>
            <input type="text" id="${sourcePrefix}GithubGistId" value="${esc(appState.settings.githubGistId || '')}" placeholder="Am PC leer lassen / am Handy ID einfügen" style="font-family: var(--font-mono);" />
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <button type="button" class="btn btn-emerald" data-action="gist-connect" data-source="${sourcePrefix}">
            Verbinden &amp; Cloud-Sync starten
          </button>
        </div>

        <details style="background: var(--bg-base); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px 12px;">
          <summary style="cursor: pointer; font-size: 12px; font-weight: 600; color: var(--text-primary);">
            Kurzanleitung: So bekommst du den Token in 60 Sekunden
          </summary>
          <ol class="guide-step-list" style="margin-top: 8px;">
            <li>Öffne <strong>github.com/settings/tokens</strong> → Klicke auf <strong>Generate new token (classic)</strong>.</li>
            <li>Gib als Note z. B. <strong>JS-Vault</strong> ein, wähle bei Expiration <strong>No expiration</strong> und setze nur den Haken bei <strong>gist</strong>.</li>
            <li>Klicke unten auf <strong>Generate token</strong>, kopiere den Code (beginnt mit <code>ghp_...</code>) und füge ihn oben ein.</li>
            <li><strong>Am PC:</strong> Feld „Gist-ID“ leer lassen und auf <em>Verbinden</em> klicken → JS-Vault erstellt die Cloud-Datei automatisch und zeigt dir die Gist-ID.</li>
            <li><strong>Am Handy:</strong> Denselben Token + die Gist-ID vom PC eintragen und auf <em>Verbinden</em> tippen – fertig!</li>
          </ol>
        </details>
      `}
    </div>

    <!-- KARTE: RAWG SPIELE-DATENBANK -->
    <div class="settings-card" style="${sourcePrefix === 'pc' ? 'grid-column: 1 / -1;' : ''}">
      <div class="settings-card-title">
        <span>Spiele-Datenbank (RAWG)</span>
        <span class="id-badge" style="${appState.settings.rawgKey ? 'color: #34d399; border-color: rgba(16,185,129,0.4);' : ''}">${appState.settings.rawgKey ? 'AKTIV ✓' : 'OPTIONAL'}</span>
      </div>
      <span style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 8px;">
        Füllt bei Spielen Erscheinungsjahr, Plattform und Cover automatisch aus. Der Schlüssel bleibt nur auf diesem Gerät und kommt weder in den Export noch in die Cloud.
        Daten von <a href="https://rawg.io" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: underline;">RAWG</a>.
      </span>
      <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
        <input type="password" id="${sourcePrefix}RawgKey" value="${esc(appState.settings.rawgKey || '')}" placeholder="RAWG API-Schlüssel" autocomplete="off" spellcheck="false" style="flex: 1; min-width: 200px; font-family: var(--font-mono);" />
        <button type="button" class="btn btn-emerald" data-action="rawg-save" data-source="${sourcePrefix}">Speichern</button>
      </div>
    </div>

    <!-- KARTE 1: KATEGORIEN-MANAGER -->
    <div class="settings-card">
      <div class="settings-card-title">
        <span>Kategorien &amp; Badge-Farben</span>
        <span class="id-badge">${appState.categories.length} KAT</span>
      </div>

      <div style="background: var(--bg-base); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 10px;">
        <div style="font-size: 12px; font-weight: 500; color: var(--text-secondary);">Neue Kategorie anlegen</div>
        <input type="text" id="${sourcePrefix}NewCatName" placeholder="z. B. Camping, Musik-Equipment, Bücher..." />
        <div class="color-swatch-grid">${newCatSwatchesHtml}</div>
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
          <span class="cat-badge" style="--cat-color: ${previewTokens.text}; --cat-soft: ${previewTokens.soft}; --cat-border: ${previewTokens.border};">
            Vorschau-Badge
          </span>
          <button type="button" class="btn btn-sm btn-blue" data-action="create-category" data-source="${sourcePrefix}">
            + Kategorie erstellen
          </button>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 6px; max-height: 290px; overflow-y: auto;">
        ${catListHtml}
      </div>
    </div>

    <!-- RECHTE SPALTE: LAGERORTE, FARBSYSTEM & LOKALES BACKUP -->
    <div style="display: flex; flex-direction: column; gap: 16px;">
      <div class="settings-card">
        <div class="settings-card-title">
          <span>Lagerorte der Boxen verwalten</span>
          <span class="id-badge">${getUniqueLocations().length} ORTE</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px; max-height: 210px; overflow-y: auto;">
          ${getUniqueLocations().length === 0
            ? `<div style="font-size: 12px; color: var(--text-muted);">Noch keine Lagerorte hinterlegt.</div>`
            : getUniqueLocations().map(loc => {
                const boxCount = appState.boxes.filter(b => b.location === loc).length;
                return `
                  <div class="cat-manager-row">
                    <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                      <span style="font-size: 13px; font-weight: 500;">${esc(loc)}</span>
                      <span style="font-size: 11px; color: var(--text-muted);">${boxCount} Box(en)</span>
                    </div>
                    <button type="button" class="btn btn-sm" data-action="open-edit-location" data-location="${esc(loc)}">Umbenennen</button>
                  </div>
                `;
              }).join('')
          }
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-title">
          <span>App-Farbsystem &amp; Nummerierung</span>
        </div>

        <div>
          <span style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 8px;">Primäre Akzentfarbe</span>
          <div style="display: flex; flex-wrap: wrap; gap: 7px;">
            ${accentPresetsHtml}
          </div>
        </div>

        <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--text-secondary); cursor: pointer;">
          <input type="checkbox" data-action="toggle-qr-box-color" ${appState.settings.showBoxColorOnQr ? 'checked' : ''} style="width: auto;" />
          Box-Farbe als Markierungsstreifen auf druckbaren QR-Etiketten anzeigen
        </label>

        <div style="border-top: 1px solid var(--border-subtle); padding-top: 12px;">
          <span style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 8px;">Automatische ID-Präfixe</span>
          <div class="settings-prefix-grid">
            <div>
              <span style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Artikel-Präfix</span>
              <input type="text" id="${sourcePrefix}ItemPrefix" value="${esc(appState.settings.itemPrefix)}" style="font-family: var(--font-mono); text-transform: uppercase;" />
            </div>
            <div>
              <span style="font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 3px;">Box-Präfix</span>
              <input type="text" id="${sourcePrefix}BoxPrefix" value="${esc(appState.settings.boxPrefix)}" style="font-family: var(--font-mono); text-transform: uppercase;" />
            </div>
            <button type="button" class="btn btn-sm" data-action="save-prefix-settings" data-source="${sourcePrefix}">Speichern</button>
          </div>
        </div>
      </div>

      <div class="settings-card">
        <div class="settings-card-title">
          <span>Speicher &amp; Lokales Backup</span>
          <span id="${sourcePrefix}StorageText" style="font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary);">0 KB</span>
        </div>

        <div class="storage-bar-track" style="margin: 0;">
          <div id="${sourcePrefix}StorageFill" class="storage-bar-fill" style="width: 2%;"></div>
        </div>
        <span style="font-family: var(--font-mono); font-size: 10.5px; color: var(--text-muted);">JS Vault v__VERSION__ · Build __BUILD_ID__</span>

        ${sourcePrefix === 'pc' ? `
          <div style="background: var(--bg-base); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px;">
            <strong style="font-size: 12px;">Optional: Zusätzliche Kopie in PC-Ordner (z. B. Google Drive)</strong>
            ${cloudState.localFileHandle ? `
              <div style="font-family: var(--font-mono); font-size: 11px; color: #34d399;">Aktiv: ${esc(cloudState.localFileName)}</div>
              <button type="button" class="btn btn-sm btn-danger" style="align-self: flex-start;" data-action="disconnect-drive-file">Ordner-Kopie trennen</button>
            ` : `
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm" data-action="connect-drive-file-create">+ PC-Datei verknüpfen</button>
                <button type="button" class="btn btn-sm" data-action="connect-drive-file-open">Bestehende Datei öffnen</button>
              </div>
            `}
          </div>
        ` : ''}

        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          <button type="button" class="btn btn-primary" data-action="export-json">JSON-Backup speichern</button>
          <button type="button" class="btn" data-action="export-csv">Excel-CSV exportieren</button>
        </div>

        <div>
          <span style="font-size: 12px; color: var(--text-secondary); display: block; margin-bottom: 5px;">JSON-Backup wiederherstellen</span>
          <input type="file" id="${sourcePrefix}JsonImport" accept=".json" />
        </div>

        <div style="border-top: 1px solid var(--border-subtle); padding-top: 12px; display: flex; flex-wrap: wrap; gap: 8px;">
          <button type="button" class="btn btn-sm" data-action="confirm-strip-photos">Nur Fotos löschen</button>
          <button type="button" class="btn btn-sm" data-action="confirm-demo">Demo-Daten laden</button>
          <button type="button" class="btn btn-sm btn-danger" data-action="confirm-clear">Alles löschen</button>
        </div>
      </div>
    </div>
  `;
}

function renderSettingsViews() {
  const pcContainer = document.getElementById('pcSettingsContainer');
  const mobContainer = document.getElementById('mobileSettingsContainer');
  const active = document.activeElement;
  const keep = active?.id && active.closest('#pcSettingsContainer, #mobileSettingsContainer') && active.type !== 'file' ? { id: active.id, value: active.value } : null;
  if (pcContainer) pcContainer.innerHTML = buildSettingsMarkup('pc');
  if (mobContainer) mobContainer.innerHTML = buildSettingsMarkup('mob');
  const again = keep && document.getElementById(keep.id);
  if (again) { again.value = keep.value; again.focus(); }
  updateStorageMeters();
}

/* ========================================================================
   7. CRUD: ARTIKEL, BOXEN, KATEGORIEN & LAGERORTE
   ======================================================================== */