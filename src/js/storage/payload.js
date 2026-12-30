function buildVaultExportPayload(includeSecrets = false) {
  const safeSettings = { ...appState.settings };
  if (!includeSecrets) {
    delete safeSettings.githubToken;
    delete safeSettings.githubGistId;
    delete safeSettings.rawgKey;
  }
  return {
    app: 'JS-Vault',
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    settings: safeSettings,
    categories: appState.categories,
    boxes: appState.boxes,
    items: appState.items
  };
}

function applyImportedVaultPayload(data, skipRemoteSync = false) {
  if (!data || !Array.isArray(data.boxes) || !Array.isArray(data.items)) {
    throw new Error('Ungültiges Format');
  }
  storageLocked = false;
  migrateVault(data);
  const keepToken = appState.settings.githubToken;
  const keepGistId = appState.settings.githubGistId;
  const keepRawg = appState.settings.rawgKey;
  if (data.settings) {
    appState.settings = { ...appState.settings, ...data.settings };
    if (keepToken) appState.settings.githubToken = keepToken;
    if (keepGistId) appState.settings.githubGistId = keepGistId;
    if (keepRawg) appState.settings.rawgKey = keepRawg;
  }
  if (Array.isArray(data.categories) && data.categories.length > 0) appState.categories = data.categories;
  appState.boxes = data.boxes.map(b => ({ ...b, category: b.category || '', color: b.color || '#3b82f6' }));
  appState.items = data.items.map(it => ({ ...it, status: normalizeItemStatus(it.status), releaseYear: it.releaseYear || '', dot: normalizeDot(it.dot), platform: String(it.platform || ''), image: it.image || it.photo || '' }));
  sanitizeVaultData();
  ensureAllItemCategoriesExist();
  photoStore.missingCount = 0;
  if (collectPhotoRefs(appState.items).size) { photoStore.ready = false; hydratePhotos().then(() => { saveStorage(true); renderAll(); }); }
  applyAccentTheme();
  saveStorage(skipRemoteSync);
  renderAll();
}

/* ========================================================================
   5. EVENT DELEGATION, NAVIGATION & FILTER LOGIC
   ======================================================================== */