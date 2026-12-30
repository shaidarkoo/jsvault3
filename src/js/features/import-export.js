function exportJSON() {
  const blob = new Blob([JSON.stringify(buildVaultExportPayload(false), null, 2)], { type: 'application/json' });
  downloadBlob(blob, `js-vault-backup-${new Date().toISOString().slice(0, 10)}.json`);
  showToast('JSON-Backup heruntergeladen');
}

function importJSON(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 60 * 1024 * 1024) { showToast('Datei ist zu groß (max. 60 MB).'); e.target.value = ''; return; }
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!Array.isArray(data?.boxes) || !Array.isArray(data?.items)) throw new Error('Ungültiges Format');
      openConfirmDialog('Backup importieren?',
        `Der aktuelle Bestand wird durch ${data.boxes.length} Boxen und ${data.items.length} Artikel ersetzt. Vorher wird ein Backup heruntergeladen.`,
        () => {
          try {
            if (!storageLocked) backupLocalState();
            applyImportedVaultPayload(data, false);
            showToast(`Importiert: ${data.boxes.length} Boxen & ${data.items.length} Artikel`);
          } catch (err) {
            showToast('Fehler beim Importieren der JSON-Datei');
          }
        });
    } catch (err) {
      showToast('Fehler beim Importieren der JSON-Datei');
    } finally {
      e.target.value = '';
    }
  };
  reader.readAsText(file);
}

function exportCSV() {
  const header = ['Artikel-ID', 'Bezeichnung', 'Erscheinungsjahr', 'DOT', 'Plattform', 'Menge', 'Kategorie', 'Box-ID', 'Box-Name', 'Standort', 'Status', 'Notizen'];
  const rows = appState.items.map(item => {
    const box = appState.boxes.find(b => b.id === item.boxId);
    return [
      item.id, item.name, item.releaseYear || '', item.dot ? `DOT ${item.dot}` : '', item.platform || '', item.qty, item.category, item.boxId,
      box ? box.name : '', box ? box.location : '', item.status, item.notes || ''
    ].map(v => `"${String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`).join(';');
  });

  const csv = '\uFEFF' + [header.join(';'), ...rows].join('\r\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `js-vault-excel-${new Date().toISOString().slice(0, 10)}.csv`);
  showToast('CSV für Excel exportiert');
}

function stripAllPhotos() {
  appState.items.forEach(i => { i.image = ''; i.images = []; });
  saveStorage();
  renderAll();
  showToast('Alle Foto-Thumbnails entfernt');
}

function resetToDemoData() {
  const keepToken = appState.settings.githubToken;
  const keepGistId = appState.settings.githubGistId;
  const keepRawg = appState.settings.rawgKey;
  appState.settings = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.settings));
  appState.settings.githubToken = keepToken;
  appState.settings.githubGistId = keepGistId;
  appState.settings.rawgKey = keepRawg;
  appState.categories = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.categories));
  appState.boxes = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.boxes));
  appState.items = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.items));
  applyAccentTheme();
  saveStorage();
  renderAll();
  showToast('Beispieldaten wiederhergestellt');
}

function clearAllData() {
  appState.boxes = [];
  appState.items = [];
  saveStorage();
  renderAll();
  showToast('Alle Boxen und Artikel gelöscht');
}
