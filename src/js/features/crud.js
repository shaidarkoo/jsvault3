function getNextItemId(categoryName) {
  const cat = appState.categories.find(c => c.name === categoryName);
  const prefix = cat?.prefix || appState.settings.itemPrefix || 'ART-';
  const regex = new RegExp('^' + prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d+)$', 'i');
  let max = 0;
  appState.items.forEach(i => {
    const m = i.id.match(regex);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return prefix + String(max + 1).padStart(4, '0');
}

function getNextBoxId() {
  const prefix = appState.settings.boxPrefix || 'BOX-';
  const regex = new RegExp('^' + prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d+)$', 'i');
  let max = 0;
  appState.boxes.forEach(b => {
    const m = b.id.match(regex);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return prefix + String(max + 1).padStart(2, '0');
}

function quickMoveItem(itemId, newBoxId) {
  const item = appState.items.find(i => i.id === itemId);
  if (!item) return;
  item.boxId = newBoxId;
  saveStorage();
  renderAll();
  showToast(`${item.id} → ${newBoxId} umgelagert`);
}

function changeItemQty(itemId, delta) {
  const item = appState.items.find(i => i.id === itemId);
  if (!item) return;
  item.qty = Math.max(0, (Number(item.qty) || 0) + delta);
  saveStorage();
  renderAll();
}

function quickChangeStatus(itemId, newStatus) {
  const item = appState.items.find(i => i.id === itemId);
  if (!item) return;
  item.status = newStatus;
  saveStorage();
  renderAll();
  showToast(`${item.id} → ${newStatus}`);
}

function setItemFormPhoto(dataUrl) {
  document.getElementById('itemImageData').value = dataUrl || '';
  const img = document.getElementById('itemFormPhotoImg');
  const empty = document.getElementById('itemFormPhotoEmpty');
  const clearBtn = document.getElementById('btnClearItemPhoto');

  if (dataUrl) {
    img.src = dataUrl;
    img.style.display = 'block';
    empty.style.display = 'none';
    clearBtn.style.display = 'inline-flex';
  } else {
    img.src = '';
    img.style.display = 'none';
    empty.style.display = 'flex';
    clearBtn.style.display = 'none';
  }
}

function openItemModal(editId = null) {
  if (appState.boxes.length === 0) {
    showToast('Bitte lege zuerst mindestens eine Box an.');
    openBoxModal(null);
    return;
  }

  hideSyncCandidates();
  formSession += 1;

  const oldIdInput = document.getElementById('itemEditOldId');
  const idInput = document.getElementById('itemIdInput');
  const boxSelect = document.getElementById('itemBoxId');
  const nameInput = document.getElementById('itemName');
  const catSelect = document.getElementById('itemCategory');
  const qtyInput = document.getElementById('itemQty');
  const yearInput = document.getElementById('itemReleaseYear');
  const flockInput = document.getElementById('itemJerseyFlock');
  const sizeInput = document.getElementById('itemJerseySize');
  const statusSelect = document.getElementById('itemStatus');
  const notesInput = document.getElementById('itemNotes');
  const titleEl = document.getElementById('itemModalTitle');
  const delBtn = document.getElementById('btnDeleteItemInModal');

  boxSelect.innerHTML = appState.boxes.map(b =>
    `<option value="${b.id}">${esc(b.id)} — ${esc(b.name)} (${esc(b.location)})</option>`
  ).join('');
  catSelect.innerHTML = appState.categories.map(c =>
    `<option value="${esc(c.name)}">${esc(c.name)}</option>`
  ).join('');

  if (editId) {
    const item = appState.items.find(i => i.id === editId);
    if (!item) return;
    titleEl.textContent = 'Artikel bearbeiten';
    oldIdInput.value = item.id;
    idInput.value = item.id;
    boxSelect.value = item.boxId || appState.boxes[0].id;
    nameInput.value = item.name || '';
    catSelect.value = item.category || appState.categories[0]?.name || 'Sonstiges';
    qtyInput.value = item.qty ?? 1;
    yearInput.value = item.releaseYear || '';
    document.getElementById('itemDot').value = item.dot || '';
    document.getElementById('itemPlatform').value = item.platform || '';
    if (flockInput) flockInput.value = item.flock || '';
    if (sizeInput) sizeInput.value = item.size || '';
    runtime.itemExtraPhotos = Array.isArray(item.images) ? item.images.slice() : [];
    renderExtraPhotosList();
    statusSelect.value = normalizeItemStatus(item.status);
    notesInput.value = item.notes || '';
    setItemFormPhoto(item.image || '');
    if (delBtn) delBtn.style.display = 'inline-flex';
  } else {
    titleEl.textContent = 'Neuen Artikel erfassen';
    oldIdInput.value = '';
    const preferredBox = appState.filters.boxId || appState.settings.lastUsedBoxId;
    boxSelect.value = (preferredBox && appState.boxes.some(b => b.id === preferredBox))
      ? preferredBox
      : appState.boxes[0].id;
    const preferredCat = appState.filters.category || appState.settings.lastUsedCategory;
    catSelect.value = (preferredCat && appState.categories.some(c => c.name === preferredCat))
      ? preferredCat
      : (appState.categories[0]?.name || 'Sonstiges');
    idInput.value = runtime.autoItemId = getNextItemId(catSelect.value);
    document.getElementById('itemDot').value = '';
    document.getElementById('itemPlatform').value = '';
    nameInput.value = '';
    qtyInput.value = 1;
    yearInput.value = '';
    if (flockInput) flockInput.value = '';
    if (sizeInput) sizeInput.value = '';
    runtime.itemExtraPhotos = [];
    renderExtraPhotosList();
    statusSelect.value = 'Eingelagert';
    notesInput.value = '';
    setItemFormPhoto('');
    if (delBtn) delBtn.style.display = 'none';
  }

  toggleReleaseYearField(catSelect.value);
  updateDotInfo();
  openOverlay('itemModal');
  setTimeout(() => nameInput?.focus(), 60);
}

function saveItem(e) {
  e.preventDefault();
  const oldId = (document.getElementById('itemEditOldId').value || '').trim();
  const newId = (document.getElementById('itemIdInput').value || '').trim().toUpperCase();
  const boxId = document.getElementById('itemBoxId').value;
  let name = (document.getElementById('itemName').value || '').trim();
  const category = document.getElementById('itemCategory').value;
  const qty = Math.max(0, parseInt(document.getElementById('itemQty').value, 10) || 0);
  const releaseYear = (isVinylCategory(category) || isGameCategory(category)) ? (document.getElementById('itemReleaseYear').value || '').trim() : '';
  const rawDot = isTireCategory(category) ? (document.getElementById('itemDot').value || '').trim() : '';
  const dot = normalizeDot(rawDot);
  if (rawDot && !getDotInfo(rawDot)?.valid) {
    showToast('DOT-Nummer ungültig: vier Ziffern (Woche + Jahr), z. B. 2319.');
    return;
  }
  const platform = isGameCategory(category) ? (document.getElementById('itemPlatform').value || '').trim().replace(/[<>"'`]/g, '').slice(0, 30) : '';
  const isJersey = isJerseyCategory(category);
  const isMultiPhoto = isMultiPhotoCategory(category);
  const flock = isJersey ? (document.getElementById('itemJerseyFlock')?.value || '').trim() : '';
  const size = isJersey ? (document.getElementById('itemJerseySize')?.value || '').trim().toUpperCase() : '';
  const status = normalizeItemStatus(document.getElementById('itemStatus').value);
  const notes = (document.getElementById('itemNotes').value || '').trim();
  const image = document.getElementById('itemImageData').value || '';
  const images = (runtime.itemExtraPhotos || []).slice();
  if (isJersey && name) {
    const parts = [name];
    if (flock && !` ${name.toLowerCase()} `.includes(` ${flock.toLowerCase()} `)) parts.push(flock);
    if (size && !name.toUpperCase().split(/[\s,;\/()-]+/).includes(size)) parts.push(size);
    name = parts.join(' - ');
  }

  if (!newId || !name || !boxId) {
    showToast('Bitte Artikel-ID, Box und Bezeichnung ausfüllen.');
    return;
  }

  if (newId !== oldId && appState.items.some(i => i.id === newId)) {
    showToast(`Die Artikel-ID ${newId} existiert bereits.`);
    return;
  }

  const itemObj = { id: newId, boxId, name, category, releaseYear, dot, platform, flock, size, qty, status, notes, image, images };

  if (oldId) {
    const idx = appState.items.findIndex(i => i.id === oldId);
    if (idx !== -1) appState.items[idx] = itemObj;
    showToast(`${newId} aktualisiert`);
  } else {
    appState.items.unshift(itemObj);
    appState.settings.lastUsedBoxId = boxId;
    appState.settings.lastUsedCategory = category;
    showToast(`${newId} gespeichert`);
  }

  saveStorage();
  closeOverlay('itemModal');
  renderAll();
}

function deleteItem(itemId) {
  appState.items = appState.items.filter(i => i.id !== itemId);
  saveStorage();
  renderAll();
  showToast(`${itemId} gelöscht`);
}

function getUniqueLocations() {
  const set = new Set();
  appState.boxes.forEach(b => {
    if (b.location && b.location.trim()) set.add(b.location.trim());
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'de'));
}

function refreshLocationSuggestions() {
  const locs = getUniqueLocations();
  const dl = document.getElementById('locSuggestions');
  if (dl) dl.innerHTML = locs.map(l => `<option value="${esc(l)}"></option>`).join('');
  const chips = document.getElementById('boxLocationChips');
  if (chips) {
    const current = (document.getElementById('boxLocation')?.value || '').trim().toLowerCase();
    chips.innerHTML = locs.length === 0
      ? `<span style="font-size: 11px; color: var(--text-muted);">Noch keine Lagerorte angelegt.</span>`
      : locs.map(l => `
          <button type="button" class="loc-quick-chip ${l.toLowerCase() === current ? 'active' : ''}"
            data-action="pick-box-location" data-location="${esc(l)}">${esc(l)}</button>
        `).join('');
  }
}

function selectBoxColor(hex) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#3b82f6';
  document.getElementById('boxColorInput').value = valid;
  const container = document.getElementById('boxColorSwatches');
  if (container) container.innerHTML = buildColorPickerGridHtml(valid, 'select-box-color', 'boxCustomColorInput');
}

function openBoxModal(editId = null) {
  const oldIdInput = document.getElementById('boxEditOldId');
  const idInput = document.getElementById('boxIdInput');
  const locInput = document.getElementById('boxLocation');
  const nameInput = document.getElementById('boxName');
  const catSelect = document.getElementById('boxCategorySelect');
  const descInput = document.getElementById('boxDescription');
  const titleEl = document.getElementById('boxModalTitle');

  catSelect.innerHTML = `<option value="">— Keine feste Oberkategorie —</option>` +
    appState.categories.map(c => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('');

  if (editId) {
    const box = appState.boxes.find(b => b.id === editId);
    if (!box) return;
    titleEl.textContent = 'Box bearbeiten';
    oldIdInput.value = box.id;
    idInput.value = box.id;
    locInput.value = box.location || '';
    nameInput.value = box.name || '';
    catSelect.value = box.category || '';
    descInput.value = box.description || '';
    selectBoxColor(getEffectiveBoxColor(box));
  } else {
    titleEl.textContent = 'Neue Aufbewahrungsbox';
    oldIdInput.value = '';
    idInput.value = getNextBoxId();
    locInput.value = '';
    nameInput.value = '';
    catSelect.value = '';
    descInput.value = '';
    selectBoxColor('#3b82f6');
  }

  refreshLocationSuggestions();
  openOverlay('boxModal');
  setTimeout(() => nameInput?.focus(), 60);
}

function saveBox(e) {
  e.preventDefault();
  const oldId = (document.getElementById('boxEditOldId').value || '').trim();
  const newId = (document.getElementById('boxIdInput').value || '').trim().toUpperCase();
  const location = (document.getElementById('boxLocation').value || '').trim();
  const name = (document.getElementById('boxName').value || '').trim();
  const category = document.getElementById('boxCategorySelect').value || '';
  const color = document.getElementById('boxColorInput').value || '#3b82f6';
  const description = (document.getElementById('boxDescription').value || '').trim();

  if (!newId || !location || !name) {
    showToast('Bitte Box-ID, Lagerort und Box-Name angeben.');
    return;
  }

  if (newId !== oldId && appState.boxes.some(b => b.id === newId)) {
    showToast(`Die Box-ID ${newId} existiert bereits.`);
    return;
  }

  const boxObj = { id: newId, location, name, category, color, description };

  if (oldId) {
    const idx = appState.boxes.findIndex(b => b.id === oldId);
    if (idx !== -1) appState.boxes[idx] = boxObj;
    if (oldId !== newId) {
      appState.items.forEach(i => { if (i.boxId === oldId) i.boxId = newId; });
      if (appState.filters.boxId === oldId) appState.filters.boxId = newId;
    }
    showToast(`Box ${newId} gespeichert`);
  } else {
    appState.boxes.push(boxObj);
    showToast(`Box ${newId} angelegt`);
  }

  saveStorage();
  closeOverlay('boxModal');
  renderAll();
}

function tryDeleteBox(boxId) {
  const count = appState.items.filter(i => i.boxId === boxId).length;
  if (count > 0) {
    showToast(`In ${boxId} liegen noch ${count} Artikel — bitte zuerst umlagern oder löschen.`);
    return;
  }
  openConfirmDialog('Box löschen?', `Soll ${boxId} wirklich entfernt werden?`, () => {
    appState.boxes = appState.boxes.filter(b => b.id !== boxId);
    if (appState.filters.boxId === boxId) appState.filters.boxId = '';
    saveStorage();
    renderAll();
    showToast(`Box ${boxId} gelöscht`);
  });
}

function createCategoryFromInput(source) {
  const input = document.getElementById(`${source}NewCatName`);
  const name = (input?.value || '').trim();
  if (!name) {
    showToast('Bitte einen Kategorienamen eingeben.');
    return;
  }
  if (appState.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    showToast('Diese Kategorie gibt es bereits.');
    return;
  }
  input.value = '';
  appState.categories.push({
    id: 'cat-' + Math.random().toString(36).slice(2, 8),
    name,
    color: appState.newCatColor || '#3b82f6'
  });
  if (input) input.value = '';
  saveStorage();
  renderAll();
  showToast(`Kategorie "${name}" erstellt`);
}

function openCategoryEditModal(catId) {
  const cat = appState.categories.find(c => c.id === catId);
  if (!cat) return;
  document.getElementById('catEditId').value = cat.id;
  document.getElementById('catEditName').value = cat.name;
  document.getElementById('catEditPrefix').value = cat.prefix || '';
  document.getElementById('catEditType').value = CATEGORY_TYPES.includes(cat.type) ? cat.type : inferCategoryType(cat.name);
  selectEditCategoryColor(cat.color || '#3b82f6');
  openOverlay('categoryEditModal');
}

function selectEditCategoryColor(hex) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#3b82f6';
  document.getElementById('catEditColor').value = valid;
  const swatches = document.getElementById('catEditSwatches');
  if (swatches) swatches.innerHTML = buildColorPickerGridHtml(valid, 'select-edit-cat-color', 'catEditCustomColorInput');
  updateCatEditPreview();
}

function updateCatEditPreview() {
  const badge = document.getElementById('catEditPreviewBadge');
  if (!badge) return;
  const name = (document.getElementById('catEditName').value || '').trim() || 'Vorschau';
  const tokens = getColorTokens(document.getElementById('catEditColor').value || '#3b82f6');
  badge.textContent = name;
  badge.style.cssText = `--cat-color: ${tokens.text}; --cat-soft: ${tokens.soft}; --cat-border: ${tokens.border};`;
}

function saveEditedCategory(e) {
  e.preventDefault();
  const catId = document.getElementById('catEditId').value;
  const newName = (document.getElementById('catEditName').value || '').trim();
  const newColor = document.getElementById('catEditColor').value || '#3b82f6';
  const cat = appState.categories.find(c => c.id === catId);
  if (!cat || !newName) return;

  const prefix = normalizePrefix(document.getElementById('catEditPrefix').value);
  if (prefix && isPrefixTaken(prefix, cat)) {
    showToast(`Das Präfix ${prefix} ist bereits vergeben.`);
    return;
  }
  if (appState.categories.some(c => c !== cat && c.name.toLowerCase() === newName.toLowerCase())) {
    showToast('Diese Kategorie gibt es bereits.');
    return;
  }

  const oldName = cat.name;
  cat.prefix = prefix;
  const pickedType = document.getElementById('catEditType').value;
  if (CATEGORY_TYPES.includes(pickedType)) cat.type = pickedType;
  cat.name = newName;
  cat.color = newColor;

  if (oldName !== newName) {
    appState.items.forEach(i => { if (i.category === oldName) i.category = newName; });
    appState.boxes.forEach(b => { if (b.category === oldName) b.category = newName; });
  }
  saveStorage();
  closeOverlay('categoryEditModal');
  renderAll();
  showToast(`Kategorie "${newName}" aktualisiert`);
}

function tryDeleteCategory(catId) {
  const cat = appState.categories.find(c => c.id === catId);
  if (!cat) return;
  if (appState.categories.length <= 1) {
    showToast('Mindestens eine Kategorie muss erhalten bleiben.');
    return;
  }
  const inUse = appState.items.filter(i => i.category === cat.name).length;
  if (inUse > 0) {
    showToast(`"${cat.name}" wird noch von ${inUse} Artikel(n) genutzt.`);
    return;
  }
  openConfirmDialog('Kategorie löschen?', `Soll "${cat.name}" wirklich entfernt werden?`, () => {
    appState.categories = appState.categories.filter(c => c.id !== catId);
    appState.boxes.forEach(b => { if (b.category === cat.name) b.category = ''; });
    saveStorage();
    renderAll();
    showToast(`Kategorie "${cat.name}" gelöscht`);
  });
}

function openLocationEditModal(oldLoc) {
  const count = appState.boxes.filter(b => b.location === oldLoc).length;
  document.getElementById('locEditOldName').value = oldLoc;
  document.getElementById('locEditNewName').value = oldLoc;
  document.getElementById('locEditInfoText').textContent = `Betrifft ${count} Aufbewahrungsbox(en) an diesem Lagerort.`;
  openOverlay('locationEditModal');
}

function saveEditedLocation(e) {
  e.preventDefault();
  const oldLoc = document.getElementById('locEditOldName').value;
  const newLoc = (document.getElementById('locEditNewName').value || '').trim();
  if (!newLoc) return;
  appState.boxes.forEach(b => { if (b.location === oldLoc) b.location = newLoc; });
  saveStorage();
  closeOverlay('locationEditModal');
  renderAll();
  showToast(`Lagerort umbenannt zu "${newLoc}"`);
}

function savePrefixSettings(source) {
  const itemPrefix = (document.getElementById(`${source}ItemPrefix`)?.value || 'ART-').trim().toUpperCase();
  const boxPrefix = (document.getElementById(`${source}BoxPrefix`)?.value || 'BOX-').trim().toUpperCase();
  appState.settings.itemPrefix = itemPrefix || 'ART-';
  appState.settings.boxPrefix = boxPrefix || 'BOX-';
  saveStorage();
  showToast('ID-Präfixe gespeichert');
}

/* ========================================================================
   8. FOTO-KOMPRIMIERUNG, KAMERA & LIGHTBOX
   ======================================================================== */