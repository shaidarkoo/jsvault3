function sanitizeVaultData() {
  ['itemPrefix', 'boxPrefix', 'githubGistId', 'rawgKey'].forEach(k => {
    appState.settings[k] = String(appState.settings[k] || '').replace(/[<>"'`]/g, '');
  });
  const txt = v => String(v ?? '').replace(/[<>"'`]/g, '');
  appState.categories.forEach(c => { if (c) c.prefix = txt(c.prefix); });
  const color = (v, d) => /^#[0-9a-fA-F]{6}$/.test(v || '') ? v : d;
  const img = v => /^(data:image\/[a-z0-9.+-]+;base64,[a-z0-9+\/=\s]+|https:\/\/[^"'<>\s]+|idb:p[a-z0-9-]+)$/i.test(v || '') ? v : '';
  const isObj = o => o && typeof o === 'object';
  appState.categories = appState.categories.filter(isObj).map(c => ({ ...c, id: txt(c.id), color: color(c.color, '#71717a') }));
  appState.boxes = appState.boxes.filter(isObj).map(b => ({ ...b, id: txt(b.id), color: color(b.color, '#3b82f6') }));
  appState.items = appState.items.filter(isObj).map(it => ({
    ...it, id: txt(it.id), boxId: txt(it.boxId), dot: normalizeDot(it.dot), platform: txt(it.platform).slice(0, 30), qty: Math.max(0, Number(it.qty) || 0),
    image: img(it.image), images: Array.isArray(it.images) ? it.images.map(img).filter(Boolean) : []
  }));
}

/* ========================================================================
   2. BRANDING, INITIALIZATION & STORAGE
   ======================================================================== */