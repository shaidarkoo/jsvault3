/* ===== Foto-Speicher (IndexedDB) =====
   Im Arbeitsspeicher bleiben Fotos Data-URLs (Anzeige, Export, Cloud-Sync unverändert).
   Im localStorage steht nur ein Verweis „idb:<Schlüssel>“, sobald das Foto sicher in IndexedDB liegt. */
const photoStore = { ready: true, active: false, confirmed: new Set(), pending: new Set(), queue: new Map(), flushTimer: null, missingCount: 0 };
let photoDbPromise = null;
const photoKeyCache = new Map();

function openPhotoDb() {
  if (photoDbPromise) return photoDbPromise;
  photoDbPromise = new Promise((resolve) => {
    try {
      if (!window.indexedDB) return resolve(null);
      const req = indexedDB.open('js_vault_photos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch (e) { resolve(null); }
  });
  return photoDbPromise;
}

function photoDbReadAll(db) {
  return new Promise((resolve, reject) => {
    const map = new Map();
    const req = db.transaction('photos', 'readonly').objectStore('photos').openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (cur) { map.set(cur.key, cur.value); cur.continue(); } else resolve(map);
    };
    req.onerror = () => reject(req.error);
  });
}

function photoDbPut(db, entries) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readwrite');
    const st = tx.objectStore('photos');
    entries.forEach(([k, v]) => st.put(v, k));
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

function photoDbDelete(db, keys) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('photos', 'readwrite');
    const st = tx.objectStore('photos');
    keys.forEach(k => st.delete(k));
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

function photoKey(dataUrl) {
  const cached = photoKeyCache.get(dataUrl);
  if (cached) return cached;
  let h1 = 0xdeadbeef ^ dataUrl.length, h2 = 0x41c6ce57 ^ dataUrl.length;
  for (let i = 0; i < dataUrl.length; i += 1) {
    const ch = dataUrl.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const key = 'p' + (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + '-' + dataUrl.length.toString(36);
  if (photoKeyCache.size > 2000) photoKeyCache.clear();
  photoKeyCache.set(dataUrl, key);
  return key;
}

function isPhotoRef(v) {
  return typeof v === 'string' && /^idb:p[a-z0-9-]+$/.test(v);
}

function eachPhotoField(items, fn) {
  return items.map(it => {
    if (!it || typeof it !== 'object') return it;
    return { ...it, image: fn(it.image), images: Array.isArray(it.images) ? it.images.map(fn) : it.images };
  });
}

function packPhotos(items) {
  return eachPhotoField(items, (v) => {
    if (typeof v !== 'string' || !v.startsWith('data:image/')) return v;
    if (!photoStore.active) return v;
    const key = photoKey(v);
    if (photoStore.confirmed.has(key)) return 'idb:' + key;
    if (!photoStore.pending.has(key)) {
      photoStore.pending.add(key);
      photoStore.queue.set(key, v);
      schedulePhotoFlush();
    }
    return v;
  });
}

function schedulePhotoFlush() {
  if (photoStore.flushTimer) return;
  photoStore.flushTimer = setTimeout(flushPhotos, 50);
}

async function flushPhotos() {
  photoStore.flushTimer = null;
  if (!photoStore.queue.size) return;
  const db = await openPhotoDb();
  const batch = Array.from(photoStore.queue.entries());
  if (!db) { batch.forEach(([k]) => { photoStore.queue.delete(k); photoStore.pending.delete(k); }); return; }
  try {
    await photoDbPut(db, batch);
    batch.forEach(([k]) => { photoStore.confirmed.add(k); photoStore.queue.delete(k); photoStore.pending.delete(k); });
    saveStorage(true);
  } catch (e) {
    console.warn('Foto-Speicher nicht beschreibbar, Fotos bleiben im lokalen JSON:', e);
    batch.forEach(([k]) => { photoStore.queue.delete(k); photoStore.pending.delete(k); });
    photoStore.active = false;
  }
}

function collectPhotoRefs(items) {
  const refs = new Set();
  eachPhotoField(items, (v) => { if (isPhotoRef(v)) refs.add(v.slice(4)); return v; });
  return refs;
}

async function hydratePhotos() {
  const db = await openPhotoDb();
  photoStore.active = !!db;
  const refs = collectPhotoRefs(appState.items);
  if (!refs.size) { photoStore.ready = true; return; }
  let all = new Map();
  if (db) { try { all = await photoDbReadAll(db); } catch (e) { all = new Map(); } }
  let missing = 0;
  appState.items = eachPhotoField(appState.items, (v) => {
    if (!isPhotoRef(v)) return v;
    const data = all.get(v.slice(4));
    if (typeof data === 'string' && data.startsWith('data:image/')) { photoStore.confirmed.add(v.slice(4)); return data; }
    missing += 1;
    return '';
  });
  photoStore.missingCount = missing;
  photoStore.ready = true;
  if (missing) {
    showToast(`${missing} Foto(s) fehlen auf diesem Gerät. „Cloud laden“ holt sie zurück. Bis dahin wird nicht in die Cloud gespeichert.`);
    return;
  }
  if (db && !photoStore.cleaned) {
    photoStore.cleaned = true;
    try {
      const fresh = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const keep = collectPhotoRefs(Array.isArray(fresh.items) ? fresh.items : []);
      const stale = Array.from(all.keys()).filter(k => !keep.has(k) && !photoStore.queue.has(k));
      if (stale.length) await photoDbDelete(db, stale);
    } catch (e) {}
  }
}
