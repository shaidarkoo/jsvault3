function normalizeItemStatus(status) {
  return status === 'Verstaut' ? 'Eingelagert' : (status || 'Eingelagert');
}

function loadStorage() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      appState.settings = { ...INITIAL_DEMO_DATA.settings, ...(parsed.settings || {}) };
      appState.categories = Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.categories));
      appState.boxes = Array.isArray(parsed.boxes) ? parsed.boxes : [];
      appState.items = Array.isArray(parsed.items)
        ? parsed.items.map(it => ({ ...it, status: normalizeItemStatus(it.status) }))
        : [];
      migrateVault(parsed);
      sanitizeVaultData();
      ensureAllItemCategoriesExist();
      photoStore.ready = collectPhotoRefs(appState.items).size === 0;
      return;
    }
  } catch (e) {
    storageLocked = true;
    console.error('Lokale Daten nicht lesbar:', e);
    if (raw) downloadBlob(new Blob([raw], { type: 'application/json' }), `js-vault-defekt-${Date.now()}.json`);
    setTimeout(() => showToast('Lokale Daten defekt. Speichern ist gesperrt, bis du ein Backup importierst oder die Cloud lädst.'), 3300);
    return;
  }

  appState.settings = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.settings));
  appState.categories = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.categories));
  appState.boxes = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.boxes));
  appState.items = JSON.parse(JSON.stringify(INITIAL_DEMO_DATA.items));
  saveStorage(true);
}

function saveStorage(skipRemoteSync = false) {
  if (storageLocked || !photoStore.ready) return;
  ensureCategoryPrefixes();
  if (!skipRemoteSync) { changeSeq += 1; setSyncMeta({ dirty: true }); }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      settings: appState.settings,
      categories: appState.categories,
      boxes: appState.boxes,
      items: packPhotos(appState.items)
    }));
  } catch (e) {
    if (!(photoStore.active && photoStore.queue.size)) {
      showToast('Browser-Speicher voll! Letzte Änderung ist lokal NICHT gesichert. Bitte JSON exportieren.');
    }
  }

  updateStorageMeters();

  if (!skipRemoteSync) {
    if (cloudState.localFileHandle) writeToLocalDriveFile();
    if (isGistConfigured()) scheduleGistPush();
  }
}

function normalizePrefix(value) {
  const p = String(value || '').toUpperCase()
    .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE')
    .replace(/[^A-Z0-9-]/g, '').replace(/-+$/, '').slice(0, 9);
  return p ? p + '-' : '';
}

function isPrefixTaken(prefix, exceptCat) {
  return prefix === normalizePrefix(appState.settings.boxPrefix || 'BOX-') ||
    appState.categories.some(c => c !== exceptCat && c.prefix === prefix);
}

function ensureCategoryPrefixes() {
  appState.categories.forEach(c => { if (c && !CATEGORY_TYPES.includes(c.type)) c.type = inferCategoryType(c.name); });
  const seen = new Set([normalizePrefix(appState.settings.boxPrefix || 'BOX-')]);
  appState.categories.forEach(c => {
    let p = normalizePrefix(c.prefix);
    if (!p || seen.has(p)) {
      const base = normalizePrefix(c.name).replace(/-/g, '').slice(0, 3) || 'KAT';
      p = base + '-';
      for (let n = 2; seen.has(p) || appState.categories.some(o => o !== c && normalizePrefix(o.prefix) === p); n += 1) p = base + n + '-';
    }
    c.prefix = p;
    seen.add(p);
  });
}

function ensureAllItemCategoriesExist() {
  appState.items.forEach(item => {
    if (item.category && !appState.categories.some(c => c.name === item.category)) {
      appState.categories.push({
        id: 'cat-' + Math.random().toString(36).slice(2, 8),
        name: item.category,
        color: '#71717a'
      });
    }
  });
  appState.boxes.forEach(box => {
    if (box.category && !appState.categories.some(c => c.name === box.category)) {
      appState.categories.push({
        id: 'cat-' + Math.random().toString(36).slice(2, 8),
        name: box.category,
        color: box.color || '#3b82f6'
      });
    }
  });
  ensureCategoryPrefixes();
}

/* ========================================================================
   3. THEME, COLORS & STORAGE METERS
   ======================================================================== */