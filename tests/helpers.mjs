import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const distFile = join(root, 'dist', 'index.html');

/** Lädt alle JS-Module (ohne Start-Code) in eine Node-VM mit minimalen Browser-Attrappen. */
export function loadApp() {
  const modules = JSON.parse(readFileSync(join(root, 'src', 'modules.json'), 'utf8')).filter((m) => !['app/main.js', 'app/pwa.js'].includes(m));
  const store = new Map();
  const toasts = [];
  const el = () => ({ style: {}, classList: { add() {}, remove() {}, contains: () => false }, addEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {}, value: '', textContent: '' });
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, Math, Date, JSON, Promise, Map, Set, URL, Blob, AbortController, TextEncoder,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, body: el(), addEventListener() {}, activeElement: null },
    window: { indexedDB: undefined },
    navigator: {},
    fetch: async () => { throw new Error('kein Netz im Test'); },
  });
  ctx.window.window = ctx.window;
  const code = modules.map((m) => readFileSync(join(root, 'src', 'js', m), 'utf8')).join('\n');
  vm.runInContext(code.replaceAll('__VERSION__', 'test').replaceAll('__BUILD_ID__', 'test'), ctx, { filename: 'js-vault-modules.js' });
  vm.runInContext('showToast = (m) => { globalThis.__toasts.push(m); };', ctx);
  ctx.__toasts = toasts;
  const run = (expr) => {
    const v = vm.runInContext(expr, ctx);
    return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; // Objekte aus der VM in normale umwandeln
  };
  return { ctx, run, store, toasts };
}
