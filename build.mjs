// JS Vault Build: fügt Quelltext, Styles und Bibliotheken zu EINER HTML-Datei zusammen.
// Aufruf: node build.mjs        (Ausgabe in dist/)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const read = (p) => readFileSync(join(src, p), 'utf8');
const indent = (text) => text.split('\n').map((l) => (l === '' ? l : '    ' + l)).join('\n');

export function buildHtml() {
  const modules = JSON.parse(read('modules.json'));
  const app = modules.map((m) => indent(read(`js/${m}`))).join('\n');
  const css = indent(read('styles/main.css'));
  let html = read('index.template.html');
  const vendor = {
    qrcode: `  <script id="qrLibSource">${read('vendor/qrcode.min.js')}</script>\n`,
    jsqr: `  <script>${read('vendor/jsqr.min.js')}</script>\n`,
    zxing: `  <script>${read('vendor/zxing.min.js')}</script>\n`,
  };
  for (const [k, v] of Object.entries(vendor)) html = html.replace(`  <!-- @vendor:${k} -->\n`, () => v);
  html = html.replace('/* @styles */\n', () => css).replace('/* @app */\n', () => app);
  const id = createHash('sha256').update(html).digest('hex').slice(0, 10);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  html = html.replaceAll('__BUILD_ID__', id).replaceAll('__VERSION__', pkg.version);
  return { html, id, version: pkg.version };
}

export function build() {
  const { html, id, version } = buildHtml();
  mkdirSync(dist, { recursive: true });
  writeFileSync(join(dist, 'index.html'), html);
  for (const f of ['manifest.webmanifest']) if (existsSync(join(src, 'pwa', f))) copyFileSync(join(src, 'pwa', f), join(dist, f));
  if (existsSync(join(src, 'pwa', 'sw.js'))) {
    writeFileSync(join(dist, 'sw.js'), readFileSync(join(src, 'pwa', 'sw.js'), 'utf8').replaceAll('__BUILD_ID__', id));
  }
  if (existsSync(join(src, 'pwa', 'icons'))) {
    mkdirSync(join(dist, 'icons'), { recursive: true });
    for (const f of readdirSync(join(src, 'pwa', 'icons'))) copyFileSync(join(src, 'pwa', 'icons', f), join(dist, 'icons', f));
  }
  console.log(`JS Vault ${version} (${id}) -> dist/index.html (${(html.length / 1024).toFixed(0)} KB)`);
  return id;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build();
