async function initApp() {
  const splash = document.getElementById('appBootSplash');
  const hideSplash = () => {
    if (!splash) return;
    splash.classList.add('hidden');
    setTimeout(() => { try { splash.remove(); } catch (e) {} }, 350);
  };

  document.addEventListener('pointerdown', hideSplash, { once: true });
  document.addEventListener('keydown', hideSplash, { once: true });

  try {
    mountBrandLogos();
    loadStorage();
    await hydratePhotos();
    ensureCategoryPrefixes();
    applyAccentTheme();
    bindGlobalEvents();
    parseUrlQuery();
    applyUiMode();
    renderAll();
    document.documentElement.dataset.appReady = '1';
    restorePersistentDriveHandle();
    window.addEventListener('storage', async (ev) => {
      if (ev.key !== STORAGE_KEY || !ev.newValue) return;
      loadStorage();
      await hydratePhotos();
      applyAccentTheme();
      renderAll();
    });
    if (isGistConfigured()) {
      pullFromGitHubGist(true);
    }
    window.addEventListener('resize', () => {
      if (appState.uiMode === 'auto') applyUiMode();
    });
  } catch (err) {
    console.error('JS-Vault Startfehler:', err);
    hideSplash();
    showToast('Fehler beim Starten: ' + (err?.message || err));
  }

  setTimeout(hideSplash, 3150);
}
