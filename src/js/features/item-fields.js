function isVinylCategory(catName) { return categoryTypeOf(catName) === 'vinyl'; }
function isMusicSyncCategory(catName) { return ['vinyl', 'cd'].includes(categoryTypeOf(catName)); }
function isJerseyCategory(catName) { return categoryTypeOf(catName) === 'jersey'; }
function isTireCategory(catName) { return categoryTypeOf(catName) === 'tire'; }
function isGameCategory(catName) { return categoryTypeOf(catName) === 'game'; }
function isMultiPhotoCategory(catName) { return ['apparel', 'jersey'].includes(categoryTypeOf(catName)); }

function normalizeDot(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 4 ? digits.slice(-4) : '';
}

function getDotInfo(value) {
  const code = normalizeDot(value);
  if (!code) return null;
  const week = parseInt(code.slice(0, 2), 10);
  const year = 2000 + parseInt(code.slice(2), 10);
  const now = new Date();
  if (week < 1 || week > 53 || year > now.getFullYear() + 1) return { code, valid: false };
  const made = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
  const age = Math.max(0, (now.getTime() - made.getTime()) / (365.25 * 86400000));
  const level = age >= 10 ? 'old' : age >= 6 ? 'warn' : 'ok';
  return { code, valid: true, week, year, age, level };
}

function dotBadgeHtml(item) {
  const info = getDotInfo(item?.dot);
  if (!info) return '';
  if (!info.valid) return `<span class="id-badge" style="font-size: 10.5px;">DOT ${esc(info.code)}</span>`;
  const color = info.level === 'old' ? '#ef4444' : info.level === 'warn' ? '#f59e0b' : 'var(--text-secondary)';
  return `<span class="id-badge" style="font-size: 10.5px; color: ${color};" title="Produziert KW ${info.week}/${info.year}">DOT ${esc(info.code)} · ${Math.floor(info.age)} J.</span>`;
}

function itemExtraBadgesHtml(item) {
  const platform = item?.platform ? `<span class="id-badge" style="font-size: 10.5px;">${esc(item.platform)}</span>` : '';
  return `${dotBadgeHtml(item)}${platform}`;
}

function updateDotInfo() {
  const el = document.getElementById('itemDotInfo');
  const raw = document.getElementById('itemDot')?.value || '';
  if (!el) return;
  const info = getDotInfo(raw);
  if (!raw.trim()) { el.style.color = ''; el.textContent = 'Die vierstellige Zahl am Ende des DOT-Codes: Woche + Jahr der Produktion.'; return; }
  if (!info || !info.valid) { el.style.color = '#ef4444'; el.textContent = 'Ungültig: vier Ziffern als Woche und Jahr, z. B. 2319.'; return; }
  const years = info.age.toFixed(1).replace('.', ',');
  const hint = info.level === 'old' ? 'Faustregel: ab 10 Jahren Austausch empfohlen.'
    : info.level === 'warn' ? 'Faustregel: ab 6 Jahren vom Fachmann prüfen lassen.' : 'Alter unkritisch.';
  el.style.color = info.level === 'old' ? '#ef4444' : info.level === 'warn' ? '#f59e0b' : '';
  el.textContent = `KW ${info.week}/${info.year} · ca. ${years} Jahre alt. ${hint}`;
}

function toggleReleaseYearField(catName) {
  const group = document.getElementById('itemReleaseYearGroup');
  if (group) group.style.display = (isVinylCategory(catName) || isGameCategory(catName)) ? 'block' : 'none';
  const jerseyGroup = document.getElementById('itemJerseyGroup');
  if (jerseyGroup) jerseyGroup.style.display = isJerseyCategory(catName) ? 'block' : 'none';
  const extraPhotosWrap = document.getElementById('itemExtraPhotosWrap');
  if (extraPhotosWrap) extraPhotosWrap.style.display = isMultiPhotoCategory(catName) ? 'flex' : 'none';
  const dotGroup = document.getElementById('itemDotGroup');
  if (dotGroup) dotGroup.style.display = isTireCategory(catName) ? 'block' : 'none';
  const platformGroup = document.getElementById('itemPlatformGroup');
  if (platformGroup) platformGroup.style.display = isGameCategory(catName) ? 'block' : 'none';
  const syncBtn = document.getElementById('btnAutoSyncMeta');
  if (syncBtn) syncBtn.style.display = (isMusicSyncCategory(catName) || isGameCategory(catName)) ? 'inline-flex' : 'none';
}

function renderExtraPhotosList() {
  const list = document.getElementById('itemExtraPhotosList');
  if (!list) return;
  if (!Array.isArray(runtime.itemExtraPhotos) || runtime.itemExtraPhotos.length === 0) {
    list.innerHTML = '<span style="font-size: 11px; color: var(--text-muted);">Noch keine weiteren Fotos hinzugefügt.</span>';
    return;
  }
  list.innerHTML = runtime.itemExtraPhotos.map((src, idx) => `
    <div style="position: relative; width: 58px; height: 58px;">
      <img src="${src}" alt="Zusatzfoto ${idx + 1}" style="width: 58px; height: 58px; object-fit: cover; border-radius: 7px; border: 1px solid var(--border-strong);" />
      <button type="button" data-action="remove-extra-photo" data-index="${idx}" title="Foto entfernen" style="position: absolute; top: -5px; right: -5px; width: 18px; height: 18px; border-radius: 50%; border: none; background: #ef4444; color: #fff; font-size: 11px; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center;">×</button>
    </div>
  `).join('');
}

function removeExtraPhoto(idx) {
  if (!Array.isArray(runtime.itemExtraPhotos)) return;
  runtime.itemExtraPhotos.splice(idx, 1);
  renderExtraPhotosList();
}

function isValidImageFile(file) {
  if (!/^image\/(jpeg|png|webp|gif|heic|heif|avif|bmp)$/i.test(file.type || '')) {
    showToast(`„${String(file.name).replace(/[<>]/g, '')}“ ist kein unterstütztes Bild.`);
    return false;
  }
  if (file.size > 15 * 1024 * 1024) {
    showToast('Bild ist größer als 15 MB.');
    return false;
  }
  return true;
}

async function handleExtraPhotosSelected(e) {
  const files = Array.from(e.target.files || []).filter(isValidImageFile);
  e.target.value = '';
  if (!files.length) return;
  for (const file of files) {
    const dataUrl = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = (ev) => resolve(ev.target.result);
      r.readAsDataURL(file);
    });
    const compressed = await compressImageDataUrl(dataUrl);
    if (!compressed) { showToast('Ein Bild konnte nicht gelesen werden.'); continue; }
    runtime.itemExtraPhotos.push(compressed);
  }
  renderExtraPhotosList();
  showToast('Foto(s) hinzugefügt');
}

/* ========================================================================
   6. VIEW RENDERING (PC, MOBILE & SETTINGS)
   ======================================================================== */