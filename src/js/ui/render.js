function renderAll() {
  populateFilterSelects();
  updateQuickFilterChipsUi();
  renderKpis();
  renderPcTable();
  renderPcSidebarBoxes();
  renderMobileViews();
  if (appState.pcTab === 'settings' || appState.mobileTab === 'settings') {
    renderSettingsViews();
  }
  updateStorageMeters();
}

function populateFilterSelects() {
  const catOptionsHtml = '<option value="">Alle Kategorien</option>' +
    appState.categories.map(c =>
      `<option value="${esc(c.name)}" ${appState.filters.category === c.name ? 'selected' : ''}>${esc(c.name)}</option>`
    ).join('');

  document.getElementById('pcFilterCategory').innerHTML = catOptionsHtml;
  document.getElementById('mobFilterCategory').innerHTML = catOptionsHtml;
  document.getElementById('mobFilterBox').innerHTML = '<option value="">Alle Boxen</option>' +
    appState.boxes.map(b => `<option value="${b.id}" ${appState.filters.boxId === b.id ? 'selected' : ''}>${b.id} — ${esc(b.name)}</option>`).join('');
}

function renderKpis() {
  const hasActiveFilter = Boolean(
    appState.urlFilter ||
    appState.filters.boxId ||
    appState.filters.category ||
    appState.filters.status ||
    appState.filters.quick ||
    (appState.filters.search || '').trim()
  );
  const sourceItems = hasActiveFilter ? getFilteredItems() : appState.items;

  const totalPos = sourceItems.length;
  const totalQty = sourceItems.reduce((acc, i) => acc + (Number(i.qty) || 0), 0);
  const eingelagertCount = sourceItems.filter(i => normalizeItemStatus(i.status) === 'Eingelagert').length;
  const inUseCount = sourceItems.filter(i => i.status === 'In Benutzung').length;
  const lentCount = sourceItems.filter(i => i.status === 'Verliehen').length;
  const sortOutCount = sourceItems.filter(i => i.status === 'Aussortieren').length;
  const visibleBoxCount = hasActiveFilter
    ? new Set(sourceItems.map(i => i.boxId).filter(Boolean)).size
    : appState.boxes.length;

  setKpiNumber('pcKpiPositions', totalPos);
  document.getElementById('pcKpiPositionsSub').textContent = `${eingelagertCount} eingelagert · ${inUseCount} in Benutzung`;
  setKpiNumber('pcKpiQty', totalQty);
  setKpiNumber('pcKpiBoxes', visibleBoxCount);
  document.getElementById('pcKpiStatusSummary').textContent = `${lentCount} / ${sortOutCount}`;
  document.getElementById('pcKpiStatusSub').textContent = `${lentCount} verliehen · ${sortOutCount} zum Aussortieren`;

  setKpiNumber('mobKpiCount', totalPos);
  setKpiNumber('mobKpiQty', totalQty);
  setKpiNumber('mobKpiBoxes', visibleBoxCount);
  document.getElementById('mobileHeaderBadge').textContent = `${totalPos} ART`;
}

function renderPcTable() {
  const container = document.getElementById('pcTableContainer');
  const items = getFilteredItems();

  if (items.length === 0) {
    container.innerHTML = `
      <div class="empty-box">
        <div class="empty-state-logo">${createVaultLogoSVG({ theme: 'dark', compact: true })}</div>
        <h3 style="color: var(--text-primary); margin-bottom: 6px;">Keine Artikel gefunden</h3>
        <p style="font-size: 13px; margin-bottom: 14px;">Passe deine Filter an oder erfasse einen neuen Artikel in JS-Vault.</p>
        <button type="button" class="btn btn-primary" data-action="new-item">+ Neuen Artikel erfassen</button>
      </div>
    `;
    return;
  }

  const rows = items.map(item => {
    const thumbHtml = item.image
      ? `<img src="${item.image}" class="item-thumb" loading="lazy" alt="Foto" data-action="open-photo-lightbox" data-id="${item.id}" title="Foto vergrößern" />`
      : `<div class="item-thumb-placeholder" data-action="edit-item" data-id="${item.id}" title="Foto hinzufügen">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
          </svg>
        </div>`;

    return `
      <tr style="${getBoxStyleAttr(item.boxId)}">
        <td>${thumbHtml}</td>
        <td><span class="box-badge">${esc(item.id)}</span></td>
        <td>
          <span class="item-name-main">
            ${esc(item.name)}
            ${item.releaseYear ? `<span class="id-badge" style="margin-left: 6px; font-size: 10.5px; color: var(--text-secondary);">${esc(item.releaseYear)}</span>` : ''}
            ${itemExtraBadgesHtml(item) ? `<span style="margin-left: 6px;">${itemExtraBadgesHtml(item)}</span>` : ''}
          </span>
          ${item.notes ? `<span class="item-note-sub" title="${esc(item.notes)}">${esc(item.notes)}</span>` : ''}
        </td>
        <td><span class="cat-badge" style="${getCategoryStyleAttr(item.category, item.boxId)}">${esc(item.category)}</span></td>
        <td>
          <div style="display: inline-flex; align-items: center; gap: 6px; ${getBoxStyleAttr(item.boxId)}">
            <span class="box-color-dot"></span>
            <select class="quick-box-dropdown" data-action="quick-move-box" data-id="${item.id}" title="Direkt in andere Box umlagern">
              ${buildBoxOptionsHtml(item.boxId)}
            </select>
          </div>
        </td>
        <td>
          <div class="qty-stepper">
            <button type="button" data-action="qty-dec" data-id="${item.id}" title="Menge -1">−</button>
            <span>${item.qty}</span>
            <button type="button" data-action="qty-inc" data-id="${item.id}" title="Menge +1">+</button>
          </div>
        </td>
        <td>
          <select class="quick-status-select ${statusClass(item.status)}" data-action="quick-change-status" data-id="${item.id}" title="Status direkt ändern">
            ${buildStatusOptionsHtml(item.status)}
          </select>
        </td>
        <td style="text-align: right; white-space: nowrap;">
          <button type="button" class="btn btn-icon" data-action="open-qr" data-type="item" data-id="${item.id}" title="QR-Etikett">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
          </button>
          <button type="button" class="btn btn-icon" data-action="edit-item" data-id="${item.id}" title="Bearbeiten">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button type="button" class="btn btn-icon" style="color: var(--danger-fg);" data-action="delete-item" data-id="${item.id}" title="Löschen">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  const sortArrow = (k) => {
    if (appState.sort.key !== k) return '<span style="opacity:0.35;margin-left:3px;">↕</span>';
    return `<span style="margin-left:3px;">${appState.sort.dir === 'asc' ? '▲' : '▼'}</span>`;
  };
  const sortCls = (k) => `sortable-th${appState.sort.key === k ? ' sort-active' : ''}`;

  container.innerHTML = `
    <div class="table-card">
      <table>
        <thead>
          <tr>
            <th style="width: 56px;">Foto</th>
            <th class="${sortCls('id')}" data-action="toggle-sort" data-sort-key="id">ID${sortArrow('id')}</th>
            <th class="${sortCls('name')}" data-action="toggle-sort" data-sort-key="name">Artikel / Notizen${sortArrow('name')}</th>
            <th class="${sortCls('category')}" data-action="toggle-sort" data-sort-key="category">Kategorie${sortArrow('category')}</th>
            <th class="${sortCls('boxId')}" data-action="toggle-sort" data-sort-key="boxId">Box (Umlagern)${sortArrow('boxId')}</th>
            <th class="${sortCls('qty')}" data-action="toggle-sort" data-sort-key="qty">Menge${sortArrow('qty')}</th>
            <th class="${sortCls('status')}" data-action="toggle-sort" data-sort-key="status">Status${sortArrow('status')}</th>
            <th style="text-align: right;">Aktionen</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderPcSidebarBoxes() {
  const container = document.getElementById('pcSidebarBoxes');
  if (appState.boxes.length === 0) {
    container.innerHTML = `<p style="font-size: 12px; color: var(--text-muted);">Keine Boxen vorhanden.</p>`;
    return;
  }

  container.innerHTML = appState.boxes.map(box => {
    const boxItems = appState.items.filter(i => i.boxId === box.id);
    const totalUnits = boxItems.reduce((s, i) => s + (Number(i.qty) || 0), 0);
    const isSelected = appState.filters.boxId === box.id;

    return `
      <div class="sidebar-box-card ${isSelected ? 'active-box' : ''}" style="${getBoxStyleAttr(box.id)}">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
          <span class="box-badge"><span class="box-color-dot"></span>${esc(box.id)}</span>
          <button type="button" class="location-pill-btn" data-action="edit-box" data-id="${box.id}" title="Lagerort dieser Box ändern">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            ${esc(box.location)}
          </button>
        </div>
        ${box.category ? `<div style="margin-bottom: 5px;"><span class="cat-badge" style="${getCategoryStyleAttr(box.category)}">${esc(box.category)}</span></div>` : ''}
        <div style="font-weight: 600; font-size: 13px; margin-bottom: 4px;">${esc(box.name)}</div>
        <div style="font-size: 11px; color: var(--text-secondary); margin-bottom: 10px;">
          ${boxItems.length} Einträge · <strong>${totalUnits}</strong> Stück gesamt
        </div>
        <div class="sidebar-box-actions">
          <button type="button" class="btn btn-sm btn-show-box" data-action="sync-box-filter" data-box="${isSelected ? '' : box.id}">
            ${isSelected ? 'Filter aktiv ✓' : 'Inhalt zeigen'}
          </button>
          <div class="sidebar-box-mini-btns">
            <button type="button" class="btn btn-icon btn-sm" data-action="open-qr" data-type="box" data-id="${box.id}" title="Box QR-Etikett">QR</button>
            <button type="button" class="btn btn-icon btn-sm" data-action="edit-box" data-id="${box.id}" title="Box bearbeiten">✎</button>
            <button type="button" class="btn btn-icon btn-sm" style="color: var(--danger-fg);" data-action="delete-box" data-id="${box.id}" title="Box löschen">✕</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderMobileViews() {
  const items = getFilteredItems();
  const itemsList = document.getElementById('mobileItemsList');
  const isQuick = Boolean(appState.settings.mobileQuickMode);
  const quickBtn = document.getElementById('mobQuickModeBtn');
  if (quickBtn) quickBtn.classList.toggle('active', isQuick);

  if (items.length === 0) {
    itemsList.innerHTML = `
      <div class="empty-box">
        <div class="empty-state-logo" style="width: 40px; height: 42px;">${createVaultLogoSVG({ theme: 'dark', compact: true })}</div>
        <p style="font-size: 13px; margin-bottom: 10px;">Keine Artikel für diese Auswahl gefunden.</p>
        <button type="button" class="btn btn-sm btn-primary" data-action="new-item">+ Artikel erfassen</button>
      </div>
    `;
  } else if (isQuick) {
    itemsList.innerHTML = items.map(item => `
      <div class="mobile-quick-row" style="${getBoxStyleAttr(item.boxId)}" data-action="edit-item" data-id="${item.id}">
        <div class="mobile-quick-info">
          <div class="mobile-quick-title">${esc(item.name)}</div>
          <div class="mobile-quick-meta">${esc(item.id)} · ${esc(item.boxId)} · ${esc(item.status)}</div>
        </div>
        <div class="qty-stepper" style="height: 30px; flex-shrink: 0;">
          <button type="button" style="width: 24px; height: 30px;" data-action="qty-dec" data-id="${item.id}">−</button>
          <span>${item.qty}</span>
          <button type="button" style="width: 24px; height: 30px;" data-action="qty-inc" data-id="${item.id}">+</button>
        </div>
      </div>
    `).join('');
  } else {
    itemsList.innerHTML = items.map(item => `
      <div class="mobile-item-card" style="border-left: 3px solid var(--box-color, var(--border-subtle)); ${getBoxStyleAttr(item.boxId)}">
        <div style="display: flex; gap: 11px; align-items: flex-start;">
          ${item.image
            ? `<img src="${item.image}" class="item-thumb" loading="lazy" style="width: 54px; height: 54px;" alt="Foto" data-action="open-photo-lightbox" data-id="${item.id}" />`
            : `<div class="item-thumb-placeholder" style="width: 54px; height: 54px;" data-action="edit-item" data-id="${item.id}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                </svg>
              </div>`
          }
          <div style="flex: 1; min-width: 0;">
            <div class="mobile-card-row" style="margin-bottom: 4px;">
              <span class="box-badge">${esc(item.id)}</span>
              <select class="quick-status-select ${statusClass(item.status)}" data-action="quick-change-status" data-id="${item.id}">
                ${buildStatusOptionsHtml(item.status)}
              </select>
            </div>
            <div style="font-weight: 600; font-size: 14px;">${esc(item.name)}</div>
            <div style="margin-top: 4px; display: flex; flex-wrap: wrap; align-items: center; gap: 5px;">
              <span class="cat-badge" style="${getCategoryStyleAttr(item.category, item.boxId)}">${esc(item.category)}</span>
              ${item.releaseYear ? `<span class="id-badge" style="font-size: 10.5px;">${esc(item.releaseYear)}</span>` : ''}
              ${itemExtraBadgesHtml(item)}
            </div>
            ${item.notes ? `<div style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">${esc(item.notes)}</div>` : ''}
          </div>
        </div>

        <div class="mobile-thumb-actions">
          <select class="quick-box-dropdown" style="max-width: 100%; height: 36px;" data-action="quick-move-box" data-id="${item.id}">
            ${buildBoxOptionsHtml(item.boxId)}
          </select>

          <div class="qty-stepper" style="height: 36px;">
            <button type="button" style="width: 28px; height: 36px;" data-action="qty-dec" data-id="${item.id}">−</button>
            <span>${item.qty}</span>
            <button type="button" style="width: 28px; height: 36px;" data-action="qty-inc" data-id="${item.id}">+</button>
          </div>

          <button type="button" class="mobile-thumb-btn" data-action="open-qr" data-type="item" data-id="${item.id}" title="QR-Etikett">QR</button>
          <button type="button" class="mobile-thumb-btn" data-action="edit-item" data-id="${item.id}" title="Bearbeiten">✎</button>
          <button type="button" class="mobile-thumb-btn" style="color: var(--danger-fg);" data-action="delete-item" data-id="${item.id}" title="Artikel löschen">✕</button>
        </div>
      </div>
    `).join('');
  }

  document.getElementById('mobileBoxesList').innerHTML = appState.boxes.map(box => {
    const bItems = appState.items.filter(i => i.boxId === box.id);
    const units = bItems.reduce((s, i) => s + (Number(i.qty) || 0), 0);

    return `
      <div class="mobile-item-card" style="border-left: 3px solid var(--box-color, var(--accent)); ${getBoxStyleAttr(box.id)}">
        <div class="mobile-card-row">
          <span class="box-badge"><span class="box-color-dot"></span>${esc(box.id)}</span>
          <button type="button" class="location-pill-btn" data-action="edit-box" data-id="${box.id}" title="Lagerort dieser Box ändern">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            ${esc(box.location)}
          </button>
        </div>
        <div>
          ${box.category ? `<div style="margin-bottom: 5px;"><span class="cat-badge" style="${getCategoryStyleAttr(box.category)}">${esc(box.category)}</span></div>` : ''}
          <div style="font-weight: 600; font-size: 15px;">${esc(box.name)}</div>
          <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">${esc(box.description || 'Keine Beschreibung')}</div>
        </div>
        <div class="mobile-card-row" style="font-size: 12px; color: var(--text-secondary); padding-top: 8px; border-top: 1px solid var(--border-subtle);">
          <span>${bItems.length} Einträge</span>
          <strong style="font-family: var(--font-mono); color: var(--text-primary);">${units} Stück</strong>
        </div>
        <div style="display: grid; grid-template-columns: 1fr auto auto auto; gap: 6px;">
          <button type="button" class="mobile-thumb-btn" style="background: var(--accent-soft); border-color: var(--accent-border); color: var(--text-primary);" data-action="open-box-mobile" data-id="${box.id}">Inhalt öffnen</button>
          <button type="button" class="mobile-thumb-btn" data-action="open-qr" data-type="box" data-id="${box.id}">QR</button>
          <button type="button" class="mobile-thumb-btn" data-action="edit-box" data-id="${box.id}">✎</button>
          <button type="button" class="mobile-thumb-btn" style="color: var(--danger-fg);" data-action="delete-box" data-id="${box.id}">✕</button>
        </div>
      </div>
    `;
  }).join('');
}
