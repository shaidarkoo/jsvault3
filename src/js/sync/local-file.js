function idbHandleStore(mode, value = null) {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open('js_vault_drive_handles', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('handles');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('handles', mode);
        const store = tx.objectStore('handles');
        if (mode === 'readwrite') {
          if (value === null) store.delete('primaryDriveFile');
          else store.put(value, 'primaryDriveFile');
          tx.oncomplete = () => resolve(true);
        } else {
          const getReq = store.get('primaryDriveFile');
          getReq.onsuccess = () => resolve(getReq.result || null);
          getReq.onerror = () => resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

async function restorePersistentDriveHandle() {
  if (!('showSaveFilePicker' in window)) return;
  const savedHandle = await idbHandleStore('readonly');
  if (savedHandle) {
    cloudState.localFileHandle = savedHandle;
    cloudState.localFileName = savedHandle.name || GIST_DB_FILENAME;
    updateStorageMeters();
    renderSettingsViews();
  }
}

async function connectLocalDriveFile(mode = 'create') {
  if (!('showSaveFilePicker' in window)) {
    showToast('Nur am PC-Browser verfügbar. Nutze GitHub Cloud-Sync oben!');
    return;
  }
  try {
    const handle = mode === 'open'
      ? (await window.showOpenFilePicker({
          types: [{ description: 'JS-Vault Datenbank (JSON)', accept: { 'application/json': ['.json'] } }],
          multiple: false
        }))[0]
      : await window.showSaveFilePicker({
          suggestedName: GIST_DB_FILENAME,
          types: [{ description: 'JS-Vault Datenbank (JSON)', accept: { 'application/json': ['.json'] } }]
        });

    cloudState.localFileHandle = handle;
    cloudState.localFileName = handle.name;
    await idbHandleStore('readwrite', handle);

    if (mode === 'open') {
      const text = await (await handle.getFile()).text();
      if (text.trim()) {
        applyImportedVaultPayload(JSON.parse(text), false);
        showToast(`Aus "${handle.name}" geladen & verknüpft!`);
      } else {
        await writeToLocalDriveFile();
      }
    } else {
      await writeToLocalDriveFile();
      showToast(`Lokale Drive-Datei "${handle.name}" verbunden!`);
    }
    renderSettingsViews();
    updateStorageMeters();
  } catch (err) {
    if (err && err.name !== 'AbortError') showToast('Verbindung abgebrochen.');
  }
}

function writeToLocalDriveFile() {
  driveQueue = driveQueue.then(writeDriveFileNow);
  return driveQueue;
}

async function writeDriveFileNow() {
  if (!cloudState.localFileHandle || photoStore.missingCount > 0) return;
  try {
    const perm = await cloudState.localFileHandle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted' && (await cloudState.localFileHandle.requestPermission({ mode: 'readwrite' })) !== 'granted') return;
    const writable = await cloudState.localFileHandle.createWritable();
    await writable.write(JSON.stringify(buildVaultExportPayload(false), null, 2));
    await writable.close();
  } catch (e) {
    showToast('Lokale Datei konnte nicht gespeichert werden.');
  }
}

async function disconnectLocalDriveFile() {
  cloudState.localFileHandle = null;
  cloudState.localFileName = '';
  await idbHandleStore('readwrite', null);
  updateStorageMeters();
  renderSettingsViews();
  showToast('Drive-Ordner-Verbindung getrennt');
}
