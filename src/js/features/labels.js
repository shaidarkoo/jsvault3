const LABEL_SIZES = {
  s: { scale: 1, name: 'Klein' },
  m: { scale: 1.5, name: 'Mittel' },
  l: { scale: 2, name: 'Groß' },
  xl: { scale: 2.5, name: 'XL' }
};
const LABEL_BASE_WIDTH_PX = { sticker: 400, tag: 260 };

function normalizeLabelSize(v) {
  return Object.prototype.hasOwnProperty.call(LABEL_SIZES, v) ? v : 's';
}

function getLabelScale() {
  return LABEL_SIZES[normalizeLabelSize(appState.settings.qrLabelSize)].scale;
}

/** Breite des gedruckten Etiketts in Zentimetern (CSS-Pixel bei 96 dpi). */
function getLabelPrintWidthCm(isTag, scale) {
  return (LABEL_BASE_WIDTH_PX[isTag ? 'tag' : 'sticker'] * scale * 2.54) / 96;
}

function updateLabelSizeUi(isTag) {
  const size = normalizeLabelSize(appState.settings.qrLabelSize);
  Object.keys(LABEL_SIZES).forEach((key) => {
    document.getElementById('btnLabelSize-' + key)?.classList.toggle('btn-primary', key === size);
  });
  const scale = LABEL_SIZES[size].scale;
  const hint = document.getElementById('qrLabelSizeHint');
  if (hint) {
    const w = getLabelPrintWidthCm(isTag, scale).toFixed(1).replace('.', ',');
    hint.textContent = `Gedruckt ca. ${w} cm breit` + (!isTag && scale >= 2 ? ' · Querformat (A4)' : '');
  }
  const labelEl = document.getElementById('print-label-area');
  if (labelEl) labelEl.style.setProperty('--label-print-zoom', String(scale));
  let pageStyle = document.getElementById('labelPageStyle');
  if (!pageStyle) {
    pageStyle = document.createElement('style');
    pageStyle.id = 'labelPageStyle';
    document.head.appendChild(pageStyle);
  }
  pageStyle.textContent = '@page { size: A4 ' + (!isTag && scale >= 2 ? 'landscape' : 'portrait') + '; margin: 10mm; }';
}

function openQrLabel(type, id) {
  runtime.currentQrType = type;
  runtime.currentQrId = id;
  const isTag = appState.settings.qrLabelStyle === 'tag';

  const baseUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
  runtime.currentQrTargetUrl = `${baseUrl}?${type}=${encodeURIComponent(id)}`;

  const labelEl = document.getElementById('print-label-area');
  const qrBox = document.getElementById('qrCodeRenderBox');
  const brandSeal = document.getElementById('qrLabelBrandLogo');
  const optionsBar = document.getElementById('qrLabelOptionsBar');
  const contentsArea = document.getElementById('qrBoxContentsArea');
  const toggleEl = document.getElementById('toggleBoxContentOnSticker');

  labelEl.classList.toggle('label-style-tag', isTag);
  updateLabelSizeUi(isTag);
  document.getElementById('btnLabelStyleSticker')?.classList.toggle('btn-primary', !isTag);
  document.getElementById('btnLabelStyleTag')?.classList.toggle('btn-primary', isTag);

  qrBox.innerHTML = '';
  if (brandSeal) brandSeal.innerHTML = createVaultLogoSVG({ theme: 'light', compact: true });

  let stripeColor = '#09090b';
  if (type === 'box') {
    const box = appState.boxes.find(b => b.id === id);
    if (!box) return;
    stripeColor = appState.settings.showBoxColorOnQr ? getEffectiveBoxColor(box) : '#09090b';
    document.getElementById('qrTypeTag').textContent = isTag ? 'BOX-ANHÄNGER' : 'LAGERBOX';
    document.getElementById('qrIdText').textContent = box.id;
    document.getElementById('qrTitleText').textContent = box.name;
    document.getElementById('qrMetaText').textContent = `Standort: ${box.location}`;

    if (optionsBar) optionsBar.style.display = 'flex';
    if (toggleEl) toggleEl.checked = Boolean(appState.settings.showBoxContentsOnQr);

    const boxItems = appState.items.filter(i => i.boxId === box.id);
    if (contentsArea && appState.settings.showBoxContentsOnQr && boxItems.length > 0) {
      const totalUnits = boxItems.reduce((s, i) => s + (Number(i.qty) || 0), 0);
      contentsArea.style.display = 'flex';
      contentsArea.innerHTML = `
        <div class="label-items-header"><span>Inhalt (${boxItems.length})</span><span>${totalUnits} Stk.</span></div>
        ${boxItems.slice(0, 12).map(it => `
          <div class="label-item-row">
            <span class="label-item-qty">${it.qty}×</span>
            <span class="label-item-name">${esc(it.name)}</span>
            <span class="label-item-id">${esc(it.id)}</span>
          </div>
        `).join('')}
        ${boxItems.length > 12 ? `<div class="label-item-row"><span class="label-item-name">+ ${boxItems.length - 12} weitere</span></div>` : ''}
      `;
    } else if (contentsArea) {
      contentsArea.style.display = 'none';
    }
  } else {
    const item = appState.items.find(i => i.id === id);
    if (!item) return;
    const box = appState.boxes.find(b => b.id === item.boxId);
    stripeColor = appState.settings.showBoxColorOnQr ? getEffectiveBoxColor(box) : '#09090b';
    document.getElementById('qrTypeTag').textContent = isTag ? 'ERSATZTEIL / REIFEN' : 'ARTIKEL';
    document.getElementById('qrIdText').textContent = item.id;
    document.getElementById('qrTitleText').textContent = item.name;
    document.getElementById('qrMetaText').textContent = `Box: ${item.boxId}${box ? ' · ' + box.location : ''}`;
    if (optionsBar) optionsBar.style.display = 'none';
    if (contentsArea) contentsArea.style.display = 'none';
  }

  labelEl.style.setProperty('--label-stripe', stripeColor);
  document.getElementById('qrUrlBox').textContent = runtime.currentQrTargetUrl;

  if (typeof QRCode !== 'undefined') {
    new QRCode(qrBox, {
      text: runtime.currentQrTargetUrl,
      width: 336,
      height: 336,
      colorDark: '#09090b',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  openOverlay('qrLabelModal');
}

function printQrSticker() {
  window.print();
}

function downloadStickerAsPng() {
  const qrCanvas = document.querySelector('#qrCodeRenderBox canvas');
  if (!qrCanvas) {
    showToast('QR-Code noch nicht bereit.');
    return;
  }
  const isTag = appState.settings.qrLabelStyle === 'tag';
  const idText = document.getElementById('qrIdText').textContent;
  const titleText = document.getElementById('qrTitleText').textContent;
  const metaText = document.getElementById('qrMetaText').textContent;
  const stripe = document.getElementById('print-label-area').style.getPropertyValue('--label-stripe') || '#09090b';

  const canvas = document.createElement('canvas');
  const px = Math.max(1, getLabelScale());
  canvas.width = Math.round((isTag ? 420 : 620) * px);
  canvas.height = Math.round((isTag ? 540 : 280) * px);
  const ctx = canvas.getContext('2d');
  ctx.scale(px, px);
  const W = canvas.width / px;
  const H = canvas.height / px;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  ctx.fillStyle = stripe;
  if (isTag) ctx.fillRect(0, 0, W, 18);
  else ctx.fillRect(0, 0, 16, H);

  ctx.fillStyle = '#09090b';
  if (isTag) {
    ctx.beginPath();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#71717a';
    ctx.lineWidth = 3;
    ctx.arc(W / 2, 48, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.drawImage(qrCanvas, (W - 200) / 2, 84, 200, 200);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(idText, W / 2, 336);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(titleText.slice(0, 28), W / 2, 380);
    ctx.fillStyle = '#3f3f46';
    ctx.font = '18px sans-serif';
    ctx.fillText(metaText.slice(0, 34), W / 2, 420);
  } else {
    ctx.drawImage(qrCanvas, 36, 40, 200, 200);
    ctx.textAlign = 'left';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(idText, 260, 96);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(titleText.slice(0, 28), 260, 142);
    ctx.fillStyle = '#3f3f46';
    ctx.font = '18px sans-serif';
    ctx.fillText(metaText.slice(0, 34), 260, 184);
  }

  const link = document.createElement('a');
  link.download = `js-vault-${isTag ? 'tag' : 'sticker'}-${normalizeLabelSize(appState.settings.qrLabelSize)}-${idText}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('Etikett als PNG gespeichert');
}

function printBatchTagsOnA4() {
  const items = getFilteredItems();
  if (items.length === 0) {
    showToast('Keine Artikel in der aktuellen Ansicht.');
    return;
  }
  const win = window.open('', '_blank', 'width=900,height=900');
  if (!win) {
    showToast('Pop-up blockiert — bitte für A4-Sammeldruck erlauben.');
    return;
  }
  const baseUrl = window.location.protocol + '//' + window.location.host + window.location.pathname;
  const cardsHtml = items.map(it => {
    const box = appState.boxes.find(b => b.id === it.boxId);
    const stripe = appState.settings.showBoxColorOnQr ? getEffectiveBoxColor(box) : '#09090b';
    return `
      <div class="tag-card" style="border-top: 8px solid ${stripe};">
        <div class="hole"></div>
        <div class="qr-slot" data-url="${esc(baseUrl + '?item=' + encodeURIComponent(it.id))}"></div>
        <div class="tag-id">${esc(it.id)}</div>
        <div class="tag-title">${esc(it.name)}</div>
        <div class="tag-meta">${esc(it.boxId)}${box ? ' · ' + esc(box.location) : ''}${it.dot ? ' · DOT ' + esc(it.dot) : ''}</div>
      </div>
    `;
  }).join('');

  win.document.open();
  win.document.write(`
    <!DOCTYPE html><html lang="de"><head><meta charset="UTF-8" />
    <title>JS-Vault A4-Sammeldruck (${items.length} Tags)</title>
    <script>${document.getElementById('qrLibSource').textContent}<\/script>
    <style>
      body { font-family: Inter, sans-serif; padding: 10mm; background: #fff; color: #09090b; }
      .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8mm; }
      .tag-card { border: 1.5px dashed #71717a; border-radius: 6px; padding: 12px; text-align: center; page-break-inside: avoid; }
      .hole { width: 18px; height: 18px; border-radius: 50%; border: 1.5px dashed #71717a; margin: 0 auto 8px; }
      .qr-slot { display: flex; justify-content: center; margin-bottom: 8px; }
      .tag-id { font-family: monospace; font-weight: 800; font-size: 16px; }
      .tag-title { font-weight: 700; font-size: 13px; margin-top: 3px; }
      .tag-meta { font-size: 11px; color: #52525b; margin-top: 3px; }
    </style></head><body>
    <div class="grid">${cardsHtml}</div>
    <script>
      document.querySelectorAll('.qr-slot').forEach(el => {
        new QRCode(el, { text: el.dataset.url, width: 96, height: 96 });
      });
      setTimeout(() => window.print(), 350);
    <\/script></body></html>
  `);
  win.document.close();
}
