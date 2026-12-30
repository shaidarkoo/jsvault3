function hideSyncCandidates() {
  const wrap = document.getElementById('syncCandidatesWrap');
  if (wrap) {
    wrap.style.display = 'none';
    wrap.innerHTML = '';
  }
  runtime.syncCandidates = [];
}

function renderSyncCandidates(candidates) {
  const wrap = document.getElementById('syncCandidatesWrap');
  if (!wrap) return;
  runtime.syncCandidates = candidates;
  wrap.style.display = 'flex';
  wrap.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <span style="font-size:11px;color:var(--text-secondary);">${candidates.length} Treffer gefunden — wähle den richtigen Treffer:</span>
      <button type="button" class="btn btn-sm" style="width:auto;padding:2px 6px;" data-action="close-sync-candidates">✕</button>
    </div>
    ${candidates.map((c, idx) => `
      <button type="button" class="btn btn-sm" data-action="pick-sync-candidate" data-index="${idx}">
        ${esc(c.artist ? `${c.artist} – ${c.title}` : c.title)}${c.year ? ` (${esc(c.year)})` : ''}
      </button>
    `).join('')}
  `;
}

async function applySyncCandidate(index) {
  const cand = runtime.syncCandidates[index];
  if (!cand) return;
  const nameInput = document.getElementById('itemName');
  const yearInput = document.getElementById('itemReleaseYear');
  const notesInput = document.getElementById('itemNotes');

  if (nameInput) nameInput.value = cand.artist ? `${cand.artist} – ${cand.title}` : cand.title;
  if (yearInput && cand.year) yearInput.value = cand.year;
  if (cand.platform) {
    const platformInput = document.getElementById('itemPlatform');
    if (platformInput && !platformInput.value) platformInput.value = cand.platform;
  }
  if (cand.image) applyRawgToForm(cand, formSession);
  if (notesInput && cand.barcode && !(notesInput.value || '').includes(cand.barcode)) {
    notesInput.value = notesInput.value ? `${notesInput.value} | EAN: ${cand.barcode}` : `EAN: ${cand.barcode}`;
  }
  hideSyncCandidates();
}

function cleanAlbumTitle(rawTitle) {
  return String(rawTitle || '')
    .replace(/\s*[\(\[][^\)\]]*(remaster|deluxe|edition|reissue|bonus|expanded|anniversary|mono|stereo|live|version|explicit|clean|special|collector|import|lp|cd|ep|single)[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*-\s*(remaster|deluxe|edition|reissue|bonus|expanded|anniversary|single|ep).*$/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function lookupReleaseMetadataCandidates(query) {
  if (isGameCategory(document.getElementById('itemCategory')?.value || '')) {
    if (!(appState.settings.rawgKey || '').trim()) {
      showToast('Für Spiele bitte zuerst den RAWG-Schlüssel in den Einstellungen eintragen.');
      return [];
    }
    return (await lookupRawgCandidates(query, (document.getElementById('itemPlatform')?.value || '').trim())).slice(0, 4);
  }
  const results = [];
  try {
    const res = await fetchT(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=4`);
    if (res.ok) {
      const data = await res.json();
      (data.results || []).forEach(r => {
        results.push({
          artist: r.artistName || '',
          title: cleanAlbumTitle(r.collectionName || ''),
          year: (r.releaseDate || '').slice(0, 4),
          barcode: ''
        });
      });
    }
  } catch (e) {}
  return results.slice(0, 4);
}

const GAME_PLATFORMS = [
  [/playstation\s*5|\bps\s*5\b/i, 'PS5'], [/playstation\s*4|\bps\s*4\b/i, 'PS4'],
  [/playstation\s*3|\bps\s*3\b/i, 'PS3'], [/playstation\s*2|\bps\s*2\b/i, 'PS2'],
  [/xbox\s*series\s*[xs]?(\s*[|/&]\s*[xs])?/i, 'Xbox Series X|S'], [/xbox\s*one/i, 'Xbox One'], [/xbox\s*360/i, 'Xbox 360'],
  [/(nintendo\s*)?switch\s*2/i, 'Switch 2'], [/(nintendo\s*)?switch/i, 'Switch'],
  [/wii\s*u/i, 'Wii U'], [/\bwii\b/i, 'Wii'], [/\b3ds\b/i, '3DS'], [/nintendo\s*ds\b|\bnds\b/i, 'DS'],
  [/\bpc\b|windows|steam/i, 'PC']
];

function parseGameTitle(rawTitle) {
  let title = String(rawTitle || '').replace(/\s+/g, ' ').trim();
  let platform = '';
  for (const [re, name] of GAME_PLATFORMS) {
    if (re.test(title)) { platform = name; break; }
  }
  if (platform) {
    GAME_PLATFORMS.forEach(([re]) => {
      title = title.replace(new RegExp(`[\\[(]\\s*${re.source}[^\\])]*[\\])]`, 'gi'), ' ')
                   .replace(new RegExp(`\\s*[-–:|]\\s*${re.source}\\s*$`, 'i'), ' ')
                   .replace(new RegExp(`\\s+${re.source}\\s*$`, 'i'), ' ');
    });
  }
  title = title.replace(/\s*[-–:|,]\s*$/, '').replace(/\s+/g, ' ').trim();
  return { title: (title || String(rawTitle || '').trim()).slice(0, 90), platform };
}

function shortPlatformName(rawgName) {
  const hit = GAME_PLATFORMS.find(([re]) => re.test(String(rawgName || '')));
  return hit ? hit[1] : '';
}

function normalizeGameTitle(t) {
  return String(t || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
}

async function lookupRawgCandidates(title, platformHint = '') {
  const key = (appState.settings.rawgKey || '').trim();
  if (!key || !title) return [];
  try {
    const res = await fetchT(`https://api.rawg.io/api/games?key=${encodeURIComponent(key)}&search=${encodeURIComponent(title)}&search_precise=true&page_size=5`, {}, 10000);
    if (res.status === 401 || res.status === 403) { showToast('RAWG-Schlüssel ungültig. Bitte in den Einstellungen prüfen.'); return []; }
    if (res.status === 429) { showToast('RAWG-Limit für diesen Monat erreicht.'); return []; }
    if (!res.ok) return [];
    const data = await res.json();
    const list = (Array.isArray(data.results) ? data.results : []).filter(r => r && r.name).map(r => {
      const platforms = (r.platforms || []).map(x => shortPlatformName(x?.platform?.name)).filter(Boolean);
      return {
        artist: '',
        title: String(r.name),
        year: String(r.released || '').slice(0, 4),
        barcode: '',
        platform: platforms.includes(platformHint) ? platformHint : (platforms.length === 1 ? platforms[0] : ''),
        platforms,
        image: /^https:\/\//.test(r.background_image || '') ? r.background_image : ''
      };
    });
    const want = normalizeGameTitle(title);
    list.sort((a, b) => {
      const score = c => (normalizeGameTitle(c.title) === want ? 2 : 0) + (platformHint && c.platforms.includes(platformHint) ? 1 : 0);
      return score(b) - score(a);
    });
    return list;
  } catch (e) {
    return [];
  }
}

async function fetchCoverAsDataUrl(url) {
  try {
    const res = await fetchT(url, {}, 12000);
    if (!res.ok) return '';
    const blob = await res.blob();
    if (!/^image\//.test(blob.type) || blob.size > 15 * 1024 * 1024) return '';
    const dataUrl = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => resolve('');
      r.readAsDataURL(blob);
    });
    return dataUrl ? await compressImageDataUrl(dataUrl) : '';
  } catch (e) {
    return '';
  }
}

async function applyRawgToForm(cand, session) {
  if (!cand || session !== formSession) return;
  const yearInput = document.getElementById('itemReleaseYear');
  const platformInput = document.getElementById('itemPlatform');
  if (yearInput && cand.year && !yearInput.value) yearInput.value = cand.year;
  if (platformInput && cand.platform && !platformInput.value) platformInput.value = cand.platform;
  if (cand.image && !(document.getElementById('itemImageData')?.value)) {
    const cover = await fetchCoverAsDataUrl(cand.image);
    if (cover && session === formSession && !(document.getElementById('itemImageData')?.value)) setItemFormPhoto(cover);
  }
}

async function lookupProductByUpc(barcode) {
  try {
    const res = await fetchT(`https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(barcode)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const hit = (data.items || [])[0];
    return hit && hit.title ? { title: String(hit.title), brand: String(hit.brand || '') } : null;
  } catch (e) {
    return null;
  }
}

async function fillGameFromBarcode(barcode, session) {
  const product = await lookupProductByUpc(barcode);
  if (!product || session !== formSession) return false;
  const category = document.getElementById('itemCategory')?.value || '';
  const parsed = isGameCategory(category) ? parseGameTitle(product.title) : { title: product.title.trim().slice(0, 90), platform: '' };
  const nameInput = document.getElementById('itemName');
  const platformInput = document.getElementById('itemPlatform');
  let finalTitle = parsed.title;
  let rawgHit = null;
  if (isGameCategory(category) && (appState.settings.rawgKey || '').trim()) {
    const cands = await lookupRawgCandidates(parsed.title, parsed.platform);
    if (session !== formSession) return true;
    const a = normalizeGameTitle(cands[0]?.title), b = normalizeGameTitle(parsed.title);
    if (cands[0] && a && b && (a.includes(b) || b.includes(a))) { rawgHit = cands[0]; finalTitle = rawgHit.title.slice(0, 90); }
  }
  if (nameInput && !nameInput.value) nameInput.value = finalTitle;
  if (platformInput && parsed.platform && !platformInput.value && isGameCategory(category)) platformInput.value = parsed.platform;
  if (rawgHit) await applyRawgToForm(rawgHit, session);
  return true;
}

async function fillItemFormFromBarcode(rawText) {
  const barcode = String(rawText || '').trim();
  const nameInput = document.getElementById('itemName');
  const yearInput = document.getElementById('itemReleaseYear');
  const notesInput = document.getElementById('itemNotes');
  const session = formSession;
  const nameBefore = nameInput?.value || '', yearBefore = yearInput?.value || '';
  const fill = (name, year) => {
    if (session !== formSession) return;
    if (nameInput && !nameBefore && !nameInput.value) nameInput.value = name;
    if (yearInput && year && !yearBefore && !yearInput.value) yearInput.value = year;
  };

  if (notesInput && !(notesInput.value || '').includes(barcode)) {
    notesInput.value = notesInput.value ? `${notesInput.value} | EAN: ${barcode}` : `EAN: ${barcode}`;
  }

  // 0. Spiele: Produktdatenbank zuerst (iTunes/MusicBrainz kennen keine Spiele)
  if (isGameCategory(document.getElementById('itemCategory')?.value || '')) {
    if (await fillGameFromBarcode(barcode, session)) return;
    if (session !== formSession) return;
  }

  // 1. Apple iTunes Lookup (UPC / EAN)
  try {
    const res = await fetchT(`https://itunes.apple.com/lookup?upc=${encodeURIComponent(barcode)}&entity=album`);
    if (res.ok) {
      const data = await res.json();
      const hit = (data.results || [])[0];
      if (hit) {
        fill(`${hit.artistName || ''} – ${cleanAlbumTitle(hit.collectionName || '')}`.trim(), (hit.releaseDate || '').slice(0, 4));
        return;
      }
    }
  } catch (e) {}

  // 2. MusicBrainz Fallback (für CDs & Schallplatten, die iTunes nicht kennt)
  try {
    const mbRes = await fetchT(`https://musicbrainz.org/ws/2/release/?query=barcode:${encodeURIComponent(barcode)}&fmt=json&limit=1`);
    if (mbRes.ok) {
      const mbData = await mbRes.json();
      const rel = (mbData.releases || [])[0];
      if (rel) {
        const artist = (rel['artist-credit'] || []).map(a => a.name).join(', ');
        const title = cleanAlbumTitle(rel.title || '');
        fill(artist ? `${artist} – ${title}` : title, String(rel.date || '').slice(0, 4));
        return;
      }
    }
  } catch (e) {}

  // 3. OpenLibrary Fallback (für Bücher / ISBN)
  try {
    const olRes = await fetchT(`https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(barcode)}&format=json&jscmd=data`);
    if (olRes.ok) {
      const olData = await olRes.json();
      const book = olData[`ISBN:${barcode}`];
      if (book) {
        const author = (book.authors || []).map(a => a.name).join(', ');
        const ym = String(book.publish_date || '').match(/\d{4}/);
        fill(author ? `${author} – ${book.title}` : (book.title || barcode), ym ? ym[0] : '');
        return;
      }
    }
  } catch (e) {}

  // 4. Allgemeine Produktdatenbank als letzter Fallback (alle Kategorien)
  if (await fillGameFromBarcode(barcode, session)) return;

  if (session !== formSession) return;
  showToast('Kein Treffer oder Dienst nicht erreichbar. Bitte manuell eintragen.');
  fill(barcode, '');
}

async function autoSyncItemMetaByTitle() {
  const nameInput = document.getElementById('itemName');
  const query = (nameInput?.value || '').trim();

  if (!query) {
    nameInput?.focus();
    showToast('Bitte zuerst Interpret & Albumtitel in „Bezeichnung“ eingeben.');
    return;
  }

  hideSyncCandidates();
  const session = formSession;
  const candidates = await lookupReleaseMetadataCandidates(query);
  if (session !== formSession) return;

  if (candidates.length === 0) {
    showToast('Kein Treffer oder Dienst nicht erreichbar.');
    return;
  }

  if (candidates.length === 1) {
    runtime.syncCandidates = candidates;
    await applySyncCandidate(0);
    return;
  }

  renderSyncCandidates(candidates);
}

async function handleDecodedQrText(rawText) {
  try {
    const url = new URL(rawText);
    const boxParam = url.searchParams.get('box');
    const itemParam = url.searchParams.get('item');
    if (boxParam) { applyScanFilter('box', boxParam.trim().toUpperCase()); showToast(`Box ${boxParam} geladen`); return; }
    if (itemParam) { applyScanFilter('item', itemParam.trim().toUpperCase()); showToast(`Artikel ${itemParam} geladen`); return; }
  } catch (e) {}

  const clean = rawText.trim().toUpperCase();
  if (appState.boxes.some(b => b.id === clean)) { applyScanFilter('box', clean); showToast(`Box ${clean} geladen`); return; }
  if (appState.items.some(i => i.id === clean) || appState.categories.some(c => c.prefix && clean.startsWith(c.prefix) && /^\d+$/.test(clean.slice(c.prefix.length)))) {
    applyScanFilter('item', clean); showToast(`Artikel ${clean} geladen`); return;
  }
  if ((clean.startsWith((appState.settings.boxPrefix || 'BOX-').toUpperCase()) || clean.startsWith('BOX-'))) { applyScanFilter('box', clean); showToast(`Box ${clean} geladen`); return; }
  if ((clean.startsWith((appState.settings.itemPrefix || 'ART-').toUpperCase()) || clean.startsWith('ART-'))) { applyScanFilter('item', clean); showToast(`Artikel ${clean} geladen`); return; }

  const existingMatch = appState.items.find(it =>
    (it.notes || '').toLowerCase().includes(rawText.trim().toLowerCase()) ||
    (it.name || '').toLowerCase().includes(rawText.trim().toLowerCase())
  );

  if (existingMatch) {
    syncSearch(rawText.trim());
    showToast(`Gefunden in ${existingMatch.boxId}: ${existingMatch.name}`);
    return;
  }

  openItemModal(null);
  await fillItemFormFromBarcode(rawText.trim());
}

/* ========================================================================
   10. EXPORT, IMPORT, ANLEITUNG & HELPERS
   ======================================================================== */