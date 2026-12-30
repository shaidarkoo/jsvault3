function getSyncMeta() {
  try { return JSON.parse(localStorage.getItem(SYNC_META_KEY)) || {}; } catch (e) { return {}; }
}
function setSyncMeta(patch) {
  try { localStorage.setItem(SYNC_META_KEY, JSON.stringify({ ...getSyncMeta(), ...patch })); } catch (e) {}
}

let formSession = 0, scanSession = 0, cameraSession = 0, searchTimer = null, driveQueue = Promise.resolve();

function fetchT(url, opts = {}, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(t));
}
