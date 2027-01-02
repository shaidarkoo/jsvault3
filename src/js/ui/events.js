function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('overlay-backdrop')) {
      const id = e.target.id;
      if (id === 'cameraOverlay') closeCameraOverlay();
      else if (id === 'scannerModal') closeScannerModal();
      else closeOverlay(id);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) {
      const guideCard = e.target.closest('details[id^="pcGuideSec_"], details[id^="mobGuideSec_"]');
      if (guideCard) {
        e.preventDefault();
        e.stopPropagation();
        const match = guideCard.id.match(/^(pc|mob)GuideSec_(.+)$/);
        if (match) jumpToGuideSection(match[1], match[2], false);
        return;
      }

      const mainGuideSummary = e.target.closest('summary[data-guide-main-toggle]');
      if (mainGuideSummary) {
        const sourcePrefix = mainGuideSummary.dataset.guideMainToggle;
        const mainDet = document.getElementById(`${sourcePrefix}GuideMainDropdown`);
        if (mainDet && !mainDet.open) {
          setTimeout(() => {
            const anyOpen = document.querySelector(`details[id^="${sourcePrefix}GuideSec_"][open]`);
            if (!anyOpen) jumpToGuideSection(sourcePrefix, 'ansicht', false);
          }, 0);
        }
      }
      return;
    }

    const action = actionEl.dataset.action;
    const id = actionEl.dataset.id || '';

    const actionHandlers = {
      'set-mode': () => setUiMode(actionEl.dataset.mode),
      'go-home': () => goToHomeScreen(),
      'open-drive-settings': () => openDriveSettingsTab(),
      'gist-connect': () => connectGitHubGist(actionEl.dataset.source),
      'rawg-save': () => saveRawgKey(actionEl.dataset.source),
      'gist-sync-now': () => pullFromGitHubGist(false),
      'gist-push-now': () => pushToGitHubGist(false),
      'gist-copy-pairing': () => copyGistPairingLink(),
      'gist-disconnect': () => disconnectGitHubGist(),
      'connect-drive-file-create': () => connectLocalDriveFile('create'),
      'connect-drive-file-open': () => connectLocalDriveFile('open'),
      'disconnect-drive-file': () => disconnectLocalDriveFile(),
      'switch-pc-tab': () => switchPcTab(actionEl.dataset.tab),
      'switch-mobile-tab': () => switchMobileTab(actionEl.dataset.tab),
      'new-item': () => openItemModal(null),
      'edit-item': () => openItemModal(id),
      'delete-item': () => openConfirmDialog('Artikel löschen?', `Soll ${id} wirklich aus dem Inventar entfernt werden?`, () => deleteItem(id)),
      'delete-item-from-modal': () => {
        const targetId = document.getElementById('itemEditOldId').value;
        if (!targetId) return;
        openConfirmDialog('Artikel löschen?', `Soll ${targetId} wirklich aus dem Inventar entfernt werden?`, () => {
          closeOverlay('itemModal');
          deleteItem(targetId);
        });
      },
      'qty-dec': () => changeItemQty(id, -1),
      'qty-inc': () => changeItemQty(id, 1),
      'new-box': () => openBoxModal(null),
      'edit-box': () => openBoxModal(id),
      'delete-box': () => tryDeleteBox(id),
      'open-edit-location': () => openLocationEditModal(actionEl.dataset.location || ''),
      'pick-box-location': () => {
        const locInput = document.getElementById('boxLocation');
        if (locInput) {
          locInput.value = actionEl.dataset.location || '';
          refreshLocationSuggestions();
        }
      },
      'select-box-color': () => selectBoxColor(actionEl.dataset.color),
      'set-accent-preset': () => {
        appState.settings.accentId = actionEl.dataset.preset;
        applyAccentTheme();
        saveStorage();
        renderSettingsViews();
        showToast('App-Akzentfarbe aktualisiert');
      },
      'select-new-cat-color': () => {
        const pcVal = document.getElementById('pcNewCatName')?.value || '';
        const mobVal = document.getElementById('mobNewCatName')?.value || '';
        appState.newCatColor = actionEl.dataset.color;
        renderSettingsViews();
        if (document.getElementById('pcNewCatName')) document.getElementById('pcNewCatName').value = pcVal;
        if (document.getElementById('mobNewCatName')) document.getElementById('mobNewCatName').value = mobVal;
      },
      'create-category': () => createCategoryFromInput(actionEl.dataset.source),
      'open-edit-category': () => openCategoryEditModal(id),
      'select-edit-cat-color': () => selectEditCategoryColor(actionEl.dataset.color),
      'delete-category': () => tryDeleteCategory(id),
      'save-prefix-settings': () => savePrefixSettings(actionEl.dataset.source),
      'sync-box-filter': () => syncBoxFilter(actionEl.dataset.box || ''),
      'open-box-mobile': () => {
        appState.filters.boxId = id;
        switchMobileTab('inventory');
        renderAll();
      },
      'set-quick-filter': () => setQuickFilter(actionEl.dataset.qf || ''),
      'toggle-mobile-quick-mode': () => {
        appState.settings.mobileQuickMode = !appState.settings.mobileQuickMode;
        saveStorage();
        renderMobileViews();
        showToast(appState.settings.mobileQuickMode ? 'Schnell-Modus aktiv (kompakte Liste)' : 'Normale Karten-Ansicht aktiv');
      },
      'toggle-sort': () => toggleTableSort(actionEl.dataset.sortKey || ''),
      'reset-filters': () => resetAllFilters(),
      'clear-url-filter': () => clearUrlFilter(),
      'open-qr': () => openQrLabel(actionEl.dataset.type, id),
      'set-label-style': () => {
        appState.settings.qrLabelStyle = actionEl.dataset.style === 'tag' ? 'tag' : 'sticker';
        saveStorage();
        if (runtime.currentQrId) openQrLabel(runtime.currentQrType, runtime.currentQrId);
      },
      'set-label-size': () => {
        appState.settings.qrLabelSize = normalizeLabelSize(actionEl.dataset.size);
        saveStorage();
        if (runtime.currentQrId) openQrLabel(runtime.currentQrType, runtime.currentQrId);
      },
      'copy-qr-link': () => copyTextToClipboard(runtime.currentQrTargetUrl, 'QR-Scan-Link kopiert'),
      'download-qr-png': () => downloadStickerAsPng(),
      'print-batch-tags': () => printBatchTagsOnA4(),
      'print-qr-label': () => printQrSticker(),
      'open-scanner': () => openScannerModal('global'),
      'scan-barcode-for-item': () => openScannerModal('item-fill'),
      'auto-sync-item-meta': () => autoSyncItemMetaByTitle(),
      'pick-sync-candidate': () => applySyncCandidate(Number(actionEl.dataset.index)),
      'close-sync-candidates': () => hideSyncCandidates(),
      'close-scanner': () => closeScannerModal(),
      'submit-manual-scan': () => submitManualScan(),
      'open-camera-overlay': () => openCameraOverlay(),
      'close-camera-overlay': () => closeCameraOverlay(),
      'switch-camera-facing': () => switchCameraFacing(),
      'capture-camera-frame': () => captureCameraFrame(),
      'retake-camera-frame': () => retakeCameraFrame(),
      'confirm-camera-frame': () => confirmCameraFrame(),
      'clear-item-photo': () => setItemFormPhoto(''),
      'remove-extra-photo': () => removeExtraPhoto(Number(actionEl.dataset.index)),
      'open-photo-lightbox': () => openPhotoLightbox(id),
      'lightbox-prev': () => stepLightboxPhoto(-1),
      'lightbox-next': () => stepLightboxPhoto(1),
      'lightbox-select': () => setLightboxPhotoIndex(Number(actionEl.dataset.index)),
      'export-json': () => exportJSON(),
      'export-csv': () => exportCSV(),
      'confirm-strip-photos': () => openConfirmDialog('Alle Fotos löschen?', 'Alle hinterlegten Mini-Fotos werden entfernt. Artikel und Boxen bleiben erhalten.', stripAllPhotos),
      'confirm-demo': () => openConfirmDialog('Demo-Daten laden?', 'Alle aktuellen Daten werden durch die Beispieldaten ersetzt.', resetToDemoData),
      'confirm-clear': () => openConfirmDialog('Alles unwiderruflich löschen?', 'Wirklich alle Boxen und Artikel löschen?', clearAllData),
      'jump-guide-section': () => jumpToGuideSection(actionEl.dataset.source, actionEl.dataset.section, false),
      'print-user-guide': () => printUserGuidePdf(),
      'close-overlay': () => closeOverlay(actionEl.dataset.target)
    };

    if (actionHandlers[action]) actionHandlers[action]();
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'boxCustomColorInput') document.getElementById('boxColorInput').value = el.value;
    else if (el.id === 'catEditCustomColorInput') { document.getElementById('catEditColor').value = el.value; updateCatEditPreview(); }
  });

  document.getElementById('pcSearchInput').addEventListener('input', (e) => syncSearch(e.target.value));
  document.getElementById('mobSearchInput').addEventListener('input', (e) => syncSearch(e.target.value));
  document.getElementById('mobFilterBox').addEventListener('change', (e) => syncBoxFilter(e.target.value));
  document.getElementById('pcFilterCategory').addEventListener('change', (e) => syncCategoryFilter(e.target.value));
  document.getElementById('mobFilterCategory').addEventListener('change', (e) => syncCategoryFilter(e.target.value));
  document.getElementById('pcFilterStatus').addEventListener('change', (e) => syncStatusFilter(e.target.value));
  document.getElementById('mobFilterStatus').addEventListener('change', (e) => syncStatusFilter(e.target.value));

  document.getElementById('itemForm').addEventListener('submit', saveItem);
  document.getElementById('boxForm').addEventListener('submit', saveBox);
  document.getElementById('boxLocation').addEventListener('input', refreshLocationSuggestions);
  document.getElementById('itemDot').addEventListener('input', updateDotInfo);
  document.getElementById('categoryEditForm').addEventListener('submit', saveEditedCategory);
  document.getElementById('catEditName').addEventListener('input', updateCatEditPreview);
  document.getElementById('locationEditForm').addEventListener('submit', saveEditedLocation);

  document.getElementById('itemDirectFileInput').addEventListener('change', handleImageFileSelected);
  document.getElementById('itemExtraPhotosInput')?.addEventListener('change', handleExtraPhotosSelected);
  document.getElementById('cameraFallbackFileInput').addEventListener('change', handleImageFileSelected);
  document.getElementById('cameraAltFileInput').addEventListener('change', handleImageFileSelected);
  document.getElementById('scannerPhotoInput')?.addEventListener('change', handleScannerPhotoSelected);
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'itemCategory') {
      toggleReleaseYearField(el.value);
      const idInput = document.getElementById('itemIdInput');
      if (!document.getElementById('itemEditOldId').value && idInput.value === runtime.autoItemId) {
        idInput.value = runtime.autoItemId = getNextItemId(el.value);
      }
    } else if (el.id === 'boxCategorySelect') {
      const cat = appState.categories.find(c => c.name === el.value);
      if (cat) selectBoxColor(cat.color);
    } else if (el.id === 'toggleBoxContentOnSticker') {
      appState.settings.showBoxContentsOnQr = el.checked;
      saveStorage();
      const boxId = document.getElementById('qrIdText')?.textContent;
      if (boxId) openQrLabel('box', boxId);
    } else if (el.dataset.action === 'quick-move-box') {
      quickMoveItem(el.dataset.id, el.value);
    } else if (el.dataset.action === 'quick-change-status') {
      quickChangeStatus(el.dataset.id, el.value);
    } else if (el.dataset.action === 'toggle-qr-box-color') {
      appState.settings.showBoxColorOnQr = el.checked;
      saveStorage();
    } else if (el.id === 'pcJsonImport' || el.id === 'mobJsonImport') {
      importJSON(e);
    } else if (el.id === 'pcNewCatCustomColor' || el.id === 'mobNewCatCustomColor') {
      const pcVal = document.getElementById('pcNewCatName')?.value || '';
      const mobVal = document.getElementById('mobNewCatName')?.value || '';
      appState.newCatColor = el.value;
      renderSettingsViews();
      if (document.getElementById('pcNewCatName')) document.getElementById('pcNewCatName').value = pcVal;
      if (document.getElementById('mobNewCatName')) document.getElementById('mobNewCatName').value = mobVal;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target.id === 'pcNewCatName' || e.target.id === 'mobNewCatName')) {
      e.preventDefault();
      createCategoryFromInput(e.target.id === 'pcNewCatName' ? 'pc' : 'mob');
    }
  });

  const lightbox = document.getElementById('photoLightboxModal');
  let swipeX = null;
  const img = document.getElementById('lightboxImg');
  img.style.touchAction = 'pan-y';
  img.draggable = false;
  img.addEventListener('pointerdown', (e) => { swipeX = e.clientX; });
  img.addEventListener('pointerup', (e) => {
    if (swipeX !== null && Math.abs(e.clientX - swipeX) > 40) stepLightboxPhoto(e.clientX < swipeX ? 1 : -1);
    swipeX = null;
  });

  document.addEventListener('keydown', (e) => {
    const open = Array.from(document.querySelectorAll('.overlay-backdrop.open'));
    const top = open.find(o => o.id === 'confirmModal') || open.find(o => o.classList.contains('overlay-stacked')) || open.pop();
    if (!top) return;
    if (e.key === 'Escape') {
      if (top.id === 'cameraOverlay') closeCameraOverlay();
      else if (top.id === 'scannerModal') closeScannerModal();
      else closeOverlay(top.id);
    } else if (top === lightbox && e.key === 'ArrowLeft') stepLightboxPhoto(-1);
    else if (top === lightbox && e.key === 'ArrowRight') stepLightboxPhoto(1);
    else if (e.key === 'Tab') {
      const f = Array.from(top.querySelectorAll('button, input:not([type="hidden"]), select, textarea')).filter(el => el.offsetParent && !el.disabled);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (i === -1 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0].focus();
      }
    }
  });

  document.getElementById('confirmOkBtn')?.addEventListener('click', () => {
    closeOverlay('confirmModal');
    if (typeof runtime.pendingConfirmCallback === 'function') {
      const cb = runtime.pendingConfirmCallback;
      runtime.pendingConfirmCallback = null;
      cb();
    }
  });
}
