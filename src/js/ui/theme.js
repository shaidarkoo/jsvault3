function applyAccentTheme() {
  const preset = ACCENT_PRESETS.find(p => p.id === appState.settings.accentId) || ACCENT_PRESETS[1];
  const root = document.documentElement;
  root.style.setProperty('--accent', preset.baseHex || preset.hex);
  root.style.setProperty('--accent-hover', preset.hover);
  root.style.setProperty('--accent-soft', preset.soft);
  root.style.setProperty('--accent-border', preset.border);
  root.classList.toggle('rainbow-mode', Boolean(preset.isRainbow));
}

function hexToRgba(hex, alpha) {
  const clean = (hex || '#3b82f6').replace('#', '').trim();
  if (clean.length !== 6) return `rgba(59, 130, 246, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return `rgba(59, 130, 246, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getColorTokens(hex) {
  const validHex = /^#[0-9a-fA-F]{6}$/.test(hex || '') ? hex : '#3b82f6';
  return {
    hex: validHex,
    text: validHex,
    soft: hexToRgba(validHex, 0.17),
    border: hexToRgba(validHex, 0.42)
  };
}

function getEffectiveBoxColor(box) {
  if (!box) return '#3b82f6';
  if (box.category) {
    const cat = appState.categories.find(c => c.name === box.category);
    if (cat && cat.color) return cat.color;
  }
  return box.color || '#3b82f6';
}

function buildColorPickerGridHtml(selectedHex, swatchAction, customInputId) {
  const normalized = (selectedHex || '#3b82f6').toLowerCase();
  const swatches = COLOR_PALETTE.map(c => `
    <button type="button" class="color-swatch-btn ${normalized === c.hex.toLowerCase() ? 'selected' : ''}"
      style="background-color: ${c.hex};"
      data-action="${swatchAction}"
      data-color="${c.hex}"
      title="${c.name}">
    </button>
  `).join('');

  return `
    ${swatches}
    <label style="display: inline-flex; align-items: center; gap: 6px; padding: 0 9px; height: 26px; border-radius: 999px; border: 1px solid var(--border-strong); background: var(--bg-elevated); font-size: 11px; color: var(--text-primary); cursor: pointer; margin: 0;" title="Beliebige Wunschfarbe wählen">
      <input type="color" id="${customInputId}" value="${normalized}" style="width: 15px; height: 15px; border: none; background: transparent; padding: 0; cursor: pointer;" />
      <span>Eigene</span>
    </label>
  `;
}

function getCategoryStyleAttr(categoryName, boxId = '') {
  if (boxId) {
    const box = appState.boxes.find(b => b.id === boxId);
    if (box) {
      const bt = getColorTokens(getEffectiveBoxColor(box));
      return `--cat-color: ${bt.text}; --cat-soft: ${bt.soft}; --cat-border: ${bt.border};`;
    }
  }
  const cat = appState.categories.find(c => c.name === categoryName);
  const t = getColorTokens(cat ? cat.color : '#71717a');
  return `--cat-color: ${t.text}; --cat-soft: ${t.soft}; --cat-border: ${t.border};`;
}

function getBoxStyleAttr(boxId) {
  const box = appState.boxes.find(b => b.id === boxId);
  const t = getColorTokens(getEffectiveBoxColor(box));
  return `--box-color: ${t.text}; --box-soft: ${t.soft}; --box-border: ${t.border};`;
}
