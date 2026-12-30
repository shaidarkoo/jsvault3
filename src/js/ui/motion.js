/* Bewegung und Lichteffekte. Rein optisch: ändert weder Daten noch IDs noch Layout. */

function prefersReducedMotion() {
  try { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}

/** Zeigt eine Zahl in einem KPI-Feld an und zählt sanft von der letzten Anzeige hoch oder runter. */
function setKpiNumber(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  const to = Math.max(0, Math.round(Number(value) || 0));
  const from = el.dataset && el.dataset.shown !== undefined ? Number(el.dataset.shown) : 0;
  if (el._countRaf) { cancelAnimationFrame(el._countRaf); el._countRaf = 0; }
  if (!isFinite(from) || from === to || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
    el.textContent = to;
    if (el.dataset) el.dataset.shown = String(to);
    return;
  }
  const duration = Math.min(800, 280 + Math.abs(to - from) * 24);
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (t < 1) el._countRaf = requestAnimationFrame(step);
    else { el._countRaf = 0; el.textContent = to; }
  };
  if (el.dataset) el.dataset.shown = String(to);
  el._countRaf = requestAnimationFrame(step);
}

/** Lichtkegel und leichte Neigung unter dem Mauszeiger (nur Maus, nicht Touch). */
function initCardLighting() {
  let raf = 0;
  let pending = null;
  const apply = () => {
    raf = 0;
    if (!pending) return;
    const { card, x, y } = pending;
    pending = null;
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = (x - r.left) / r.width;
    const py = (y - r.top) / r.height;
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    if (card.classList.contains('tilt-card')) {
      card.style.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((px - 0.5) * 6).toFixed(2) + 'deg');
    }
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const card = e.target && e.target.closest ? e.target.closest('.kpi-card, .sidebar-box-card, .mobile-item-card') : null;
    if (!card) return;
    pending = { card, x: e.clientX, y: e.clientY };
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const card = e.target && e.target.closest ? e.target.closest('.tilt-card') : null;
    if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  }, { passive: true });
}

/** Lässt Listen gestaffelt einblenden, aber nur wenn sich die Einträge selbst ändern (nicht bei +/- Menge oder Status). */
function initListStagger() {
  const targets = ['pcTableContainer', 'pcSidebarBoxes', 'mobileItemsList', 'mobileBoxesList'];
  const signature = (el) => Array.from(el.querySelectorAll('[data-action="edit-item"], [data-action="edit-box"], .mobile-item-card')).map((n) => n.getAttribute('data-id') || '').join('|');
  targets.forEach((id) => {
    const el = document.getElementById(id);
    if (!el || typeof MutationObserver !== 'function') return;
    let last = null;
    let timer = 0;
    new MutationObserver(() => {
      const sig = signature(el);
      if (sig === last) return;
      const first = last === null;
      last = sig;
      if (prefersReducedMotion() || (first && !sig)) return;
      el.classList.remove('stagger-in');
      void el.offsetWidth;
      el.classList.add('stagger-in');
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('stagger-in'), 900);
    }).observe(el, { childList: true });
  });
}

/** Zahlen im Dashboard einmal kurz "aufpoppen" lassen, wenn sich ihr Wert ändert. */
function initKpiPop() {
  ['pcKpiStatusSummary', 'pcKpiPositionsSub'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el || typeof MutationObserver !== 'function') return;
    let last = el.textContent;
    new MutationObserver(() => {
      if (el.textContent === last) return;
      last = el.textContent;
      if (prefersReducedMotion()) return;
      el.classList.remove('kpi-pop');
      void el.offsetWidth;
      el.classList.add('kpi-pop');
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
}

function initMotion() {
  try {
    document.querySelectorAll('.kpi-card').forEach((c) => c.classList.add('tilt-card'));
    initCardLighting();
    initListStagger();
    initKpiPop();
  } catch (e) { /* Optik darf die App nie blockieren */ }
}
