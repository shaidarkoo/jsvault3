function openOverlay(id) {
  document.getElementById(id)?.classList.add('open');
  syncBodyScrollLock();
}

function closeOverlay(id) {
  document.getElementById(id)?.classList.remove('open');
  syncBodyScrollLock();
}

function syncBodyScrollLock() {
  const hasOpen = Boolean(document.querySelector('.overlay-backdrop.open'));
  document.documentElement.classList.toggle('modal-open', hasOpen);
  document.body.classList.toggle('modal-open', hasOpen);
}

function openConfirmDialog(title, message, onConfirm) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  runtime.pendingConfirmCallback = onConfirm;
  openOverlay('confirmModal');
}

function setUiMode(mode) {
  appState.uiMode = mode;
  applyUiMode();
}

function applyUiMode() {
  const effectiveMode = appState.uiMode === 'auto'
    ? (window.innerWidth <= 768 ? 'mobile' : 'pc')
    : appState.uiMode;

  const pcWs = document.getElementById('pcWorkspace');
  const mobWs = document.getElementById('mobileWorkspace');
  if (pcWs) pcWs.style.display = effectiveMode === 'pc' ? 'block' : 'none';
  if (mobWs) mobWs.style.display = effectiveMode === 'mobile' ? 'flex' : 'none';

  document.getElementById('btnModeAuto')?.classList.toggle('active', appState.uiMode === 'auto');
  document.getElementById('btnModePC')?.classList.toggle('active', appState.uiMode === 'pc');
  document.getElementById('btnModeMobile')?.classList.toggle('active', appState.uiMode === 'mobile');

  const indicator = document.getElementById('activeModeIndicator');
  if (indicator) indicator.textContent = effectiveMode === 'mobile' ? 'HANDY-MODUS' : 'PC-MODUS';
}

function goToHomeScreen() {
  switchPcTab('inventory');
  switchMobileTab('inventory');
  resetAllFilters();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const mobBody = document.getElementById('mobileTabInventory');
  if (mobBody) mobBody.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchPcTab(tab) {
  appState.pcTab = tab;
  document.getElementById('pcInventoryView').style.display = tab === 'inventory' ? 'block' : 'none';
  document.getElementById('pcSettingsView').style.display = tab === 'settings' ? 'block' : 'none';
  document.getElementById('pcTabInventoryBtn').classList.toggle('active', tab === 'inventory');
  document.getElementById('pcTabSettingsBtn').classList.toggle('active', tab === 'settings');
  if (tab === 'settings') renderSettingsViews();
}

function switchMobileTab(tab) {
  appState.mobileTab = tab;
  document.getElementById('mobileTabInventory').style.display = tab === 'inventory' ? 'flex' : 'none';
  document.getElementById('mobileTabBoxes').style.display = tab === 'boxes' ? 'flex' : 'none';
  document.getElementById('mobileTabSettings').style.display = tab === 'settings' ? 'flex' : 'none';

  document.getElementById('mobNavInventory').classList.toggle('active', tab === 'inventory');
  document.getElementById('mobNavBoxes').classList.toggle('active', tab === 'boxes');
  document.getElementById('mobNavSettings').classList.toggle('active', tab === 'settings');
  if (tab === 'settings') renderSettingsViews();
}

function parseUrlQuery() {
  const params = new URLSearchParams(window.location.search);
  const box = params.get('box');
  const item = params.get('item');
  if (box) applyScanFilter('box', box.trim().toUpperCase());
  else if (item) applyScanFilter('item', item.trim().toUpperCase());
}

function applyScanFilter(type, value) {
  appState.urlFilter = { type, value };
  document.getElementById('pcScanBanner').classList.add('active');
  document.getElementById('mobScanBanner').classList.add('active');
  document.getElementById('pcScanBannerText').textContent = type === 'box' ? 'QR-Scan Box:' : 'QR-Scan Artikel:';
  document.getElementById('pcScanBannerCode').textContent = value;
  document.getElementById('mobScanBannerCode').textContent = value;
  switchMobileTab('inventory');
  renderAll();
}

function clearUrlFilter() {
  appState.urlFilter = null;
  document.getElementById('pcScanBanner').classList.remove('active');
  document.getElementById('mobScanBanner').classList.remove('active');
  const cleanUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
  window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
  renderAll();
}

function syncSearch(val) {
  appState.filters.search = val;
  document.getElementById('pcSearchInput').value = val;
  document.getElementById('mobSearchInput').value = val;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderAll, 150);
}

function syncBoxFilter(boxId) {
  appState.filters.boxId = boxId;
  document.getElementById('mobFilterBox').value = boxId;
  renderAll();
}

function syncCategoryFilter(catName) {
  appState.filters.category = catName;
  document.getElementById('pcFilterCategory').value = catName;
  document.getElementById('mobFilterCategory').value = catName;
  renderAll();
}

function syncStatusFilter(status) {
  appState.filters.status = status;
  document.getElementById('pcFilterStatus').value = status;
  document.getElementById('mobFilterStatus').value = status;
  renderAll();
}

function setQuickFilter(qf) {
  appState.filters.quick = appState.filters.quick === qf ? '' : qf;
  if (qf === '') appState.filters.quick = '';
  renderAll();
}

function toggleTableSort(key) {
  if (!key) return;
  if (appState.sort.key === key) {
    appState.sort.dir = appState.sort.dir === 'asc' ? 'desc' : 'asc';
  } else {
    appState.sort.key = key;
    appState.sort.dir = 'asc';
  }
  renderPcTable();
}

function updateQuickFilterChipsUi() {
  const current = appState.filters.quick || '';
  document.querySelectorAll('[data-action="set-quick-filter"]').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.qf || '') === current);
  });
}

function resetAllFilters() {
  appState.filters = { search: '', boxId: '', category: '', status: '', quick: '' };
  appState.sort = { key: '', dir: 'asc' };
  ['pcSearchInput', 'mobSearchInput', 'pcFilterCategory', 'mobFilterCategory', 'pcFilterStatus', 'mobFilterStatus', 'mobFilterBox']
    .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  if (appState.urlFilter) clearUrlFilter();
  else renderAll();
}

function getFilteredItems() {
  const q = appState.filters.search.trim().toLowerCase();
  const filtered = appState.items.filter(item => {
    if (appState.urlFilter) {
      if (appState.urlFilter.type === 'box' && item.boxId !== appState.urlFilter.value) return false;
      if (appState.urlFilter.type === 'item' && item.id !== appState.urlFilter.value) return false;
    }
    if (appState.filters.boxId && item.boxId !== appState.filters.boxId) return false;
    if (appState.filters.category && item.category !== appState.filters.category) return false;
    if (appState.filters.status && item.status !== appState.filters.status) return false;

    if (appState.filters.quick === 'verliehen' && item.status !== 'Verliehen') return false;
    if (appState.filters.quick === 'aussortieren' && item.status !== 'Aussortieren') return false;
    if (appState.filters.quick === 'no-photo' && Boolean(item.image)) return false;

    if (q) {
      const box = appState.boxes.find(b => b.id === item.boxId);
      const hay = [
        item.id, item.name, item.category, item.releaseYear, item.dot, item.platform, item.boxId,
        box ? box.name : '', box ? box.location : '',
        item.notes, item.status
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const { key, dir } = appState.sort || {};
  if (!key) return filtered;

  const factor = dir === 'desc' ? -1 : 1;
  return filtered.slice().sort((a, b) => {
    if (key === 'qty') {
      return ((Number(a.qty) || 0) - (Number(b.qty) || 0)) * factor;
    }
    const valA = String(key === 'boxId' ? (a.boxId || '') : (a[key] || '')).toLowerCase();
    const valB = String(key === 'boxId' ? (b.boxId || '') : (b[key] || '')).toLowerCase();
    return valA.localeCompare(valB, 'de', { numeric: true }) * factor;
  });
}
