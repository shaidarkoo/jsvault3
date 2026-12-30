/* ===== Schema-Version & Kategorie-Typen ===== */
const SCHEMA_VERSION = 3;
const CATEGORY_TYPES = ['standard', 'vinyl', 'cd', 'game', 'tire', 'apparel', 'jersey'];

function inferCategoryType(name) {
  const n = String(name || '').trim();
  if (/(reifen|räder|raeder|kompletträder|komplettraeder|felgen|\btires?\b|\btyres?\b)/i.test(n)) return 'tire';
  if (/(spiel|games?\b|konsole|playstation|xbox|nintendo|\bps[1-5]\b|switch)/i.test(n)) return 'game';
  if (/(vinyl|schallplatte|\blp\b)/i.test(n)) return 'vinyl';
  if (/\bcd\b/i.test(n)) return 'cd';
  if (/(trikot|jersey|shirt|fußball|fussball)/i.test(n)) return 'jersey';
  if (/(kleidung|jacke|hose|hoodie|pullover|schuhe|sneaker|textil|mode|bekleidung)/i.test(n)) return 'apparel';
  return 'standard';
}

function categoryTypeOf(catName) {
  const cat = appState.categories.find(c => c.name === catName);
  return cat && CATEGORY_TYPES.includes(cat.type) ? cat.type : inferCategoryType(catName);
}

function migrateVault(data) {
  if (!data || typeof data !== 'object') return data;
  const version = Number(data.schemaVersion) || 1;
  if (version > SCHEMA_VERSION) {
    setTimeout(() => showToast('Die Daten stammen aus einer neueren JS-Vault-Version. Bitte diese Datei aktualisieren.'), 3300);
  }
  if (Array.isArray(data.items)) {
    data.items = data.items.map(it => (it && typeof it === 'object') ? { ...it, dot: it.dot || '', platform: it.platform || '' } : it);
  }
  data.schemaVersion = SCHEMA_VERSION;
  return data;
}
