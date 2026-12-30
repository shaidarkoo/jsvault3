function copyTextToClipboard(text, successMsg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopyText(text, successMsg));
  } else {
    fallbackCopyText(text, successMsg);
  }
}

function fallbackCopyText(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
  showToast(ok ? successMsg : 'Kopieren nicht möglich. Bitte manuell markieren.');
}

function getNowTimeStr() {
  return new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function buildBoxOptionsHtml(selectedBoxId) {
  const missing = appState.boxes.some(b => b.id === selectedBoxId) ? '' : '<option value="" selected disabled>— Box fehlt —</option>';
  return missing + appState.boxes.map(b =>
    `<option value="${b.id}" ${b.id === selectedBoxId ? 'selected' : ''}>${b.id} · ${esc(b.name)}</option>`
  ).join('');
}

function buildStatusOptionsHtml(selectedStatus) {
  const norm = normalizeItemStatus(selectedStatus);
  return ['Eingelagert', 'In Benutzung', 'Verliehen', 'Aussortieren'].map(s =>
    `<option value="${s}" ${s === norm ? 'selected' : ''}>${s}</option>`
  ).join('');
}

function statusClass(status) {
  const map = {
    'Eingelagert': 'status-Eingelagert',
    'Verstaut': 'status-Eingelagert',
    'In Benutzung': 'status-Benutzung',
    'Verliehen': 'status-Verliehen',
    'Aussortieren': 'status-Aussortieren'
  };
  return map[status] || 'status-Eingelagert';
}

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function showToast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.innerHTML = `
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
    <span>${esc(msg)}</span>
  `;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2800);
}