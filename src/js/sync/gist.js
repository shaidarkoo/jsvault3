function updateStorageMeters() {
  const bytes = new Blob([JSON.stringify(buildVaultExportPayload(false))]).size;
  const kb = (bytes / 1024).toFixed(1);
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  const hasCloud = isGistConfigured();
  const pct = hasCloud
    ? Math.min(100, Math.max(2, (bytes / (1024 * 1024 * 25)) * 100))
    : Math.min(100, Math.max(1, (bytes / 1024 / 4800) * 100));

  const pcTxt = document.getElementById('pcStorageText');
  const pcBar = document.getElementById('pcStorageFill');
  const mobTxt = document.getElementById('mobStorageText');
  const mobBar = document.getElementById('mobStorageFill');

  if (pcTxt) pcTxt.textContent = hasCloud ? `${mb} MB (GitHub Cloud)` : (photoStore.active ? `${mb} MB (Lokal, Fotos in IndexedDB)` : `${kb} KB / ~4.800 KB (Lokal)`);
  if (pcBar) pcBar.style.width = `${pct}%`;
  if (mobTxt) mobTxt.textContent = hasCloud ? `${mb} MB (Cloud)` : `${kb} KB`;
  if (mobBar) mobBar.style.width = `${pct}%`;

  updateGlobalCloudUi();
}

function updateGlobalCloudUi() {
  const pill = document.getElementById('globalDrivePill');
  const pillText = document.getElementById('globalDrivePillText');
  const pcSyncBtn = document.getElementById('pcQuickSyncBtn');
  const mobSyncBtn = document.getElementById('mobQuickSyncBtn');

  const hasGist = isGistConfigured();
  const hasDrive = Boolean(cloudState.localFileHandle);

  if (pcSyncBtn) pcSyncBtn.style.display = hasGist ? 'inline-flex' : 'none';
  if (mobSyncBtn) mobSyncBtn.style.display = hasGist ? 'inline-flex' : 'none';

  if (!pill || !pillText) return;
  if (hasGist) {
    pill.classList.add('connected');
    pillText.textContent = cloudState.isSyncing ? 'Sync...' : 'GitHub Sync ✓';
  } else if (hasDrive) {
    pill.classList.add('connected');
    pillText.textContent = 'Drive PC ✓';
  } else {
    pill.classList.remove('connected');
    pillText.textContent = 'Lokal';
  }
}

/* ========================================================================
   4. GITHUB GIST CLOUD-SYNC & LOCAL DRIVE SYNC
   ======================================================================== */
function isGistConfigured() {
  return Boolean((appState.settings.githubToken || '').trim() && (appState.settings.githubGistId || '').trim());
}

function scheduleGistPush() {
  clearTimeout(cloudState.pushDebounceTimer);
  cloudState.pushDebounceTimer = setTimeout(() => {
    pushToGitHubGist(false);
  }, 650);
}

function saveRawgKey(source) {
  const value = (document.getElementById(`${source}RawgKey`)?.value || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
  appState.settings.rawgKey = value;
  saveStorage(true);
  renderSettingsViews();
  showToast(value ? 'RAWG-Schlüssel gespeichert ✓' : 'RAWG-Schlüssel entfernt');
}

async function connectGitHubGist(source) {
  const tokenInput = document.getElementById(`${source}GithubToken`);
  const gistIdInput = document.getElementById(`${source}GithubGistId`);
  const token = (tokenInput?.value || '').trim();
  const existingGistId = (gistIdInput?.value || '').trim();

  if (!token) {
    showToast('Bitte zuerst deinen GitHub Token einfügen.');
    return;
  }

  try {
    cloudState.isSyncing = true;
    updateGlobalCloudUi();

    if (existingGistId) {
      const remote = await fetchGist(token, existingGistId);
      if (!remote.file) throw new Error('Keine JS-Vault Datei in diesem Gist gefunden');
      await readGistPayload(remote.file);

      appState.settings.githubToken = token;
      appState.settings.githubGistId = existingGistId;
      saveStorage(true);
      await pullFromGitHubGist(false);
      renderSettingsViews();
      showToast('Mit GitHub Gist verbunden');
    } else {
      appState.settings.githubToken = token;
      const payloadStr = JSON.stringify(buildVaultExportPayload(false), null, 2);
      const res = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: 'JS-Vault Inventar & Lagersystem Cloud-Datenbank',
          public: false,
          files: {
            [GIST_DB_FILENAME]: { content: payloadStr }
          }
        })
      });
      if (!res.ok) throw new Error(`GitHub Fehler (${res.status}) — Hat der Token die "gist" Berechtigung?`);
      const created = await res.json();
      appState.settings.githubGistId = created.id;
      saveStorage(true);
      setSyncMeta({ gistId: created.id, version: created.history?.[0]?.version || '', dirty: false });
      cloudState.lastSyncedAt = getNowTimeStr();
      renderSettingsViews();
      showToast(`Cloud-Tresor erstellt! Gist-ID: ${created.id}`);
    }
  } catch (err) {
    showToast(err.message || 'Verbindung zu GitHub fehlgeschlagen');
  } finally {
    cloudState.isSyncing = false;
    updateGlobalCloudUi();
  }
}

async function fetchGist(token, gistId) {
  const res = await fetchT(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/vnd.github+json' },
    cache: 'no-store'
  }, 20000);
  if (!res.ok) throw new Error(`Abruf-Fehler (${res.status})`);
  const gist = await res.json();
  return { version: gist.history?.[0]?.version || '', file: gist.files?.[GIST_DB_FILENAME] || null };
}

async function readGistPayload(file) {
  let content = file.content;
  if (file.truncated) {
    const res = await fetch(file.raw_url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Große Datei nicht ladbar (${res.status})`);
    content = await res.text();
  }
  const data = JSON.parse(content);
  if (!data || !Array.isArray(data.boxes) || !Array.isArray(data.items)) throw new Error('Ungültiges Format in der Cloud');
  return data;
}

function backupLocalState() {
  downloadBlob(new Blob([JSON.stringify(buildVaultExportPayload(false), null, 2)], { type: 'application/json' }),
    `js-vault-vor-cloud-${Date.now()}.json`);
}

async function pushToGitHubGist(silent = false, force = false) {
  if (!isGistConfigured() || storageLocked) return;
  if (pushRunning) { scheduleGistPush(); return; }
  const token = appState.settings.githubToken.trim();
  const gistId = appState.settings.githubGistId.trim();
  if (photoStore.missingCount > 0) {
    openConfirmDialog('Fotos fehlen auf diesem Gerät',
      `${photoStore.missingCount} Foto(s) sind hier nicht mehr vorhanden. Wenn du jetzt speicherst, werden sie auch in der Cloud gelöscht. Besser: Abbrechen und im Sync-Menü „Cloud laden“ wählen.`,
      () => { photoStore.missingCount = 0; pushToGitHubGist(false, force); });
    return;
  }
  pushRunning = true;
  try {
    cloudState.isSyncing = true;
    updateGlobalCloudUi();

    const remote = await fetchGist(token, gistId);
    const meta = getSyncMeta();
    if (!force && remote.file && (meta.gistId !== gistId || meta.version !== remote.version)) {
      openConfirmDialog('Sync-Konflikt',
        'Die Cloud wurde seit dem letzten Abgleich geändert. Mit „Ja“ überschreibst du sie mit dem Stand dieses Geräts. Mit „Abbrechen“ bleibt sie unverändert (Cloud laden: Sync-Button).',
        () => pushToGitHubGist(false, true));
      return;
    }

    const seq = changeSeq;
    const res = await fetchT(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ files: { [GIST_DB_FILENAME]: { content: JSON.stringify(buildVaultExportPayload(false), null, 2) } } })
    }, 30000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const saved = await res.json();
    setSyncMeta({ gistId, version: saved.history?.[0]?.version || '', dirty: seq !== changeSeq });
    cloudState.lastSyncedAt = getNowTimeStr();
    if (!silent) showToast('In GitHub Cloud gespeichert ✓');
    if (appState.pcTab === 'settings' || appState.mobileTab === 'settings') renderSettingsViews();
  } catch (err) {
    showToast('Gist-Speichern fehlgeschlagen: ' + (err.message || err));
  } finally {
    pushRunning = false;
    cloudState.isSyncing = false;
    updateGlobalCloudUi();
  }
}

async function pullFromGitHubGist(silent = false, force = false) {
  if (!isGistConfigured()) return;
  const token = appState.settings.githubToken.trim();
  const gistId = appState.settings.githubGistId.trim();

  try {
    cloudState.isSyncing = true;
    updateGlobalCloudUi();

    const seq = changeSeq;
    const remote = await fetchGist(token, gistId);
    if (!remote.file) throw new Error(`${GIST_DB_FILENAME} fehlt im Gist`);
    const data = await readGistPayload(remote.file);
    const meta = getSyncMeta();
    const same = meta.gistId === gistId && meta.version === remote.version;
    const unsaved = meta.dirty || seq !== changeSeq || meta.gistId !== gistId;

    if (!force && !storageLocked && unsaved) {
      if (same) { await pushToGitHubGist(silent); return; }
      openConfirmDialog('Cloud-Stand laden?',
        'Dieses Gerät hat evtl. nicht hochgeladene Änderungen. Mit „Ja“ wird zuerst ein lokales Backup heruntergeladen und dann die Cloud geladen.',
        () => { backupLocalState(); pullFromGitHubGist(false, true); });
      return;
    }

    applyImportedVaultPayload(data, true);
    setSyncMeta({ gistId, version: remote.version, dirty: false });
    cloudState.lastSyncedAt = getNowTimeStr();
    if (!silent) showToast('Aktueller Stand aus GitHub Cloud geladen ✓');
  } catch (err) {
    showToast('Cloud-Abruf fehlgeschlagen: ' + err.message);
  } finally {
    cloudState.isSyncing = false;
    updateGlobalCloudUi();
  }
}

function disconnectGitHubGist() {
  appState.settings.githubToken = '';
  appState.settings.githubGistId = '';
  cloudState.lastSyncedAt = '';
  saveStorage(true);
  renderSettingsViews();
  showToast('GitHub Cloud-Sync getrennt');
}

function copyGistPairingLink() {
  if (!isGistConfigured()) return;
  const info = `Token: ${appState.settings.githubToken}\nGist-ID: ${appState.settings.githubGistId}`;
  copyTextToClipboard(info, 'Token & Gist-ID kopiert — jetzt am Handy einfügen!');
}

function openDriveSettingsTab() {
  const effectiveMode = appState.uiMode === 'auto'
    ? (window.innerWidth <= 768 ? 'mobile' : 'pc')
    : appState.uiMode;
  if (effectiveMode === 'mobile') switchMobileTab('settings');
  else switchPcTab('settings');
}
