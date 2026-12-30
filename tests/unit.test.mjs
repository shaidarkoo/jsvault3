import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers.mjs';

const { run } = loadApp();

test('DOT: Code erkennen und Alter bewerten', () => {
  assert.equal(run('normalizeDot("DOT 4B3X 2319")'), '2319');
  assert.equal(run('normalizeDot("23 19")'), '2319');
  assert.equal(run('normalizeDot("123")'), '');
  assert.equal(run('getDotInfo("9919").valid'), false, 'Woche 99 ist ungültig');
  assert.equal(run('getDotInfo("0000").valid'), false, 'Woche 0 ist ungültig');
  const year = new Date().getFullYear();
  const yy = (n) => String(year - n).slice(2);
  assert.equal(run(`getDotInfo("20${yy(2)}").level`), 'ok');
  assert.equal(run(`getDotInfo("20${yy(7)}").level`), 'warn');
  assert.equal(run(`getDotInfo("20${yy(11)}").level`), 'old');
  const info = run('getDotInfo("2319")');
  assert.equal(info.week, 23);
  assert.equal(info.year, 2019);
});

test('Spiele: Titel und Plattform aus Produkttiteln trennen', () => {
  const cases = [
    ['EA Sports FC 25 - PlayStation 5', 'EA Sports FC 25', 'PS5'],
    ['The Legend of Zelda: Tears of the Kingdom (Nintendo Switch)', 'The Legend of Zelda: Tears of the Kingdom', 'Switch'],
    ['Elden Ring PS4', 'Elden Ring', 'PS4'],
    ['Mario Kart 8 Deluxe [Nintendo Switch]', 'Mario Kart 8 Deluxe', 'Switch'],
    ['Halo Infinite Xbox Series X', 'Halo Infinite', 'Xbox Series X|S'],
    ['Stardew Valley', 'Stardew Valley', ''],
  ];
  for (const [raw, title, platform] of cases) {
    const r = run(`parseGameTitle(${JSON.stringify(raw)})`);
    assert.equal(r.title, title, raw);
    assert.equal(r.platform, platform, raw);
  }
});

test('Kategorie-Typen: Ableitung aus dem Namen und eigene Wahl', () => {
  const infer = (n) => run(`inferCategoryType(${JSON.stringify(n)})`);
  assert.equal(infer('Winterreifen'), 'tire');
  assert.equal(infer('Felgen'), 'tire');
  assert.equal(infer('PS5 Spiele'), 'game');
  assert.equal(infer('Vinyl'), 'vinyl');
  assert.equal(infer('CD'), 'cd');
  assert.equal(infer('Fußball Trikots'), 'jersey');
  assert.equal(infer('Kleidung'), 'apparel');
  assert.equal(infer('Haushalt'), 'standard');
  run(`appState.categories = [{ id: 'c1', name: 'Pneus', type: 'tire' }, { id: 'c2', name: 'Kram', type: 'game' }]`);
  assert.equal(run('isTireCategory("Pneus")'), true, 'Typ gewinnt über den Namen');
  assert.equal(run('isGameCategory("Kram")'), true);
  assert.equal(run('isGameCategory("Pneus")'), false);
});

test('Präfixe: Normalisierung und eindeutige Vergabe', () => {
  assert.equal(run('normalizePrefix("vin")'), 'VIN-');
  assert.equal(run('normalizePrefix("Ärger!!")'), 'AERGER-');
  assert.equal(run('normalizePrefix("")'), '');
  run(`appState.settings.boxPrefix = 'BOX-'; appState.categories = [{ id: 'a', name: 'Vinyl' }, { id: 'b', name: 'Vintage' }, { id: 'c', name: 'Boxen' }]; ensureCategoryPrefixes();`);
  const prefixes = run('appState.categories.map(c => c.prefix)');
  assert.equal(new Set(prefixes).size, 3, 'Präfixe sind eindeutig');
  assert.ok(!prefixes.includes('BOX-'), 'Box-Präfix bleibt frei');
});

test('Migration: alte Daten bekommen Schema-Version und Felder', () => {
  const d = run(`migrateVault({ items: [{ id: 'A' }], categories: [] })`);
  assert.equal(d.schemaVersion, 3);
  assert.equal(d.items[0].dot, '');
  assert.equal(d.items[0].platform, '');
});

test('Sanitizing: Schadcode in Importdaten wird entschärft', () => {
  run(`appState.categories = [{ id: 'c"><img src=x onerror=1>', name: 'K', color: 'red;background:url(x)' }];
       appState.boxes = [{ id: 'B"><script>', name: 'x', color: '#abc' }];
       appState.items = [{ id: 'I<b>', boxId: 'B', qty: '7abc', image: 'javascript:alert(1)', images: ['https://ok.example/a.png', 'x" onerror="y', 'data:image/png;base64,AAAA'], dot: '23x19', platform: '<i>PS5</i>' }];
       sanitizeVaultData();`);
  const s = run('({ c: appState.categories[0], b: appState.boxes[0], i: appState.items[0] })');
  assert.ok(!/[<>"']/.test(s.c.id) && !/[<>"']/.test(s.b.id) && !/[<>"']/.test(s.i.id));
  assert.equal(s.c.color, '#71717a');
  assert.equal(s.b.color, '#3b82f6');
  assert.equal(s.i.image, '');
  assert.deepEqual(s.i.images, ['https://ok.example/a.png', 'data:image/png;base64,AAAA']);
  assert.equal(s.i.dot, '2319');
  assert.ok(!/[<>]/.test(s.i.platform));
  assert.equal(s.i.qty, 0);
});

test('Foto-Schlüssel: stabil, eindeutig und nur für Verweise gültig', () => {
  const a = run('photoKey("data:image/png;base64,AAAA")');
  assert.equal(a, run('photoKey("data:image/png;base64,AAAA")'));
  assert.notEqual(a, run('photoKey("data:image/png;base64,AAAB")'));
  assert.equal(run(`isPhotoRef("idb:${a}")`), true);
  assert.equal(run('isPhotoRef("idb:../../x")'), false);
  assert.equal(run('isPhotoRef("https://x")'), false);
});

test('Export: Geheimnisse verlassen das Gerät nicht', () => {
  run(`appState.settings.githubToken = 'ghp_geheim'; appState.settings.githubGistId = 'gist1'; appState.settings.rawgKey = 'rawgsecret'; appState.items = []; appState.boxes = [];`);
  const safe = run('JSON.stringify(buildVaultExportPayload(false))');
  assert.ok(!safe.includes('ghp_geheim') && !safe.includes('rawgsecret') && !safe.includes('gist1'));
  assert.ok(safe.includes('"schemaVersion":3'));
});

test('HTML-Escaping', () => {
  assert.equal(run('esc(`<img src=x onerror="a">&\'`)').includes('<'), false);
});
