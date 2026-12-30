function compressImageDataUrl(dataUrl, maxDim = 720, quality = 0.80) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) { height = Math.round((height * maxDim) / width); width = maxDim; }
        else { width = Math.round((width * maxDim) / height); height = maxDim; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

function handleImageFileSelected(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!isValidImageFile(file)) { e.target.value = ''; return; }
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const compressed = await compressImageDataUrl(ev.target.result);
    if (!compressed) { showToast('Bild konnte nicht gelesen werden.'); return; }
    setItemFormPhoto(compressed);
    if (document.getElementById('cameraOverlay').classList.contains('open')) closeCameraOverlay();
    showToast('Foto übernommen & komprimiert');
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

async function openCameraOverlay() {
  runtime.pendingCapturedDataUrl = '';
  document.getElementById('liveCameraCapturedPreview').style.display = 'none';
  document.getElementById('cameraReviewControls').style.display = 'none';
  document.getElementById('cameraLiveControls').style.display = 'flex';
  document.getElementById('cameraFallbackOverlay').style.display = 'none';
  openOverlay('cameraOverlay');
  await startCameraStream();
}

async function startCameraStream() {
  stopCameraStream();
  const session = ++cameraSession;
  const video = document.getElementById('liveCameraVideo');
  const fallback = document.getElementById('cameraFallbackOverlay');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (fallback) fallback.style.display = 'flex';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: runtime.cameraFacingMode } },
      audio: false
    });
    if (session !== cameraSession) { stream.getTracks().forEach(t => t.stop()); return; }
    runtime.cameraStream = stream;
    video.srcObject = stream;
    video.style.display = 'block';
    if (fallback) fallback.style.display = 'none';
  } catch (err) {
    if (fallback) fallback.style.display = 'flex';
  }
}

function stopCameraStream() {
  cameraSession += 1;
  if (runtime.cameraStream) {
    runtime.cameraStream.getTracks().forEach(t => t.stop());
    runtime.cameraStream = null;
  }
}

function closeCameraOverlay() {
  stopCameraStream();
  closeOverlay('cameraOverlay');
}

async function switchCameraFacing() {
  runtime.cameraFacingMode = runtime.cameraFacingMode === 'environment' ? 'user' : 'environment';
  await startCameraStream();
}

async function captureCameraFrame() {
  const video = document.getElementById('liveCameraVideo');
  if (!video || !video.videoWidth) return;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  runtime.pendingCapturedDataUrl = await compressImageDataUrl(canvas.toDataURL('image/jpeg', 0.85));

  const preview = document.getElementById('liveCameraCapturedPreview');
  preview.src = runtime.pendingCapturedDataUrl;
  preview.style.display = 'block';
  video.style.display = 'none';
  document.getElementById('cameraLiveControls').style.display = 'none';
  document.getElementById('cameraReviewControls').style.display = 'flex';
}

function retakeCameraFrame() {
  runtime.pendingCapturedDataUrl = '';
  document.getElementById('liveCameraCapturedPreview').style.display = 'none';
  document.getElementById('liveCameraVideo').style.display = 'block';
  document.getElementById('cameraLiveControls').style.display = 'flex';
  document.getElementById('cameraReviewControls').style.display = 'none';
}

function confirmCameraFrame() {
  if (runtime.pendingCapturedDataUrl) setItemFormPhoto(runtime.pendingCapturedDataUrl);
  closeCameraOverlay();
}

function openPhotoLightbox(itemId) {
  const item = appState.items.find(i => i.id === itemId);
  if (!item) return;
  const allPhotos = [];
  if (item.image) allPhotos.push(item.image);
  if (Array.isArray(item.images)) {
    item.images.forEach(src => { if (src) allPhotos.push(src); });
  }
  if (allPhotos.length === 0) return;

  runtime.lightboxPhotos = allPhotos;
  runtime.lightboxIndex = 0;

  document.getElementById('lightboxTitle').textContent = item.name;
  document.getElementById('lightboxSub').textContent = `${item.id} · ${item.boxId}`;
  renderLightboxSlide();
  openOverlay('photoLightboxModal');
}

function renderLightboxSlide() {
  const photos = runtime.lightboxPhotos || [];
  if (!photos.length) return;
  const idx = Math.max(0, Math.min(photos.length - 1, runtime.lightboxIndex || 0));
  runtime.lightboxIndex = idx;

  const img = document.getElementById('lightboxImg');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');
  const counter = document.getElementById('lightboxCounter');
  const strip = document.getElementById('lightboxThumbStrip');

  if (img) img.src = photos[idx];

  const hasMany = photos.length > 1;
  if (prevBtn) prevBtn.style.display = hasMany ? 'inline-flex' : 'none';
  if (nextBtn) nextBtn.style.display = hasMany ? 'inline-flex' : 'none';
  if (counter) {
    counter.style.display = hasMany ? 'inline-flex' : 'none';
    counter.textContent = `${idx + 1} / ${photos.length}`;
  }
  if (strip) {
    if (!hasMany) {
      strip.style.display = 'none';
      strip.innerHTML = '';
    } else {
      strip.style.display = 'flex';
      strip.innerHTML = photos.map((src, i) => `
        <img src="${src}" data-action="lightbox-select" data-index="${i}"
          alt="Foto ${i + 1}"
          style="width: 52px; height: 52px; flex-shrink: 0; object-fit: cover; border-radius: 7px; cursor: pointer; border: 2px solid ${i === idx ? 'var(--accent)' : 'var(--border-subtle)'}; opacity: ${i === idx ? '1' : '0.6'};" />
      `).join('');
    }
  }
}

function stepLightboxPhoto(delta) {
  const photos = runtime.lightboxPhotos || [];
  if (photos.length <= 1) return;
  runtime.lightboxIndex = (runtime.lightboxIndex + delta + photos.length) % photos.length;
  renderLightboxSlide();
}

function setLightboxPhotoIndex(idx) {
  runtime.lightboxIndex = idx;
  renderLightboxSlide();
}

/* ========================================================================
   9. QR-ETIKETTEN, REIFEN-TAG, A4-SAMMELDRUCK, SCANNER & AUTO-SYNC
   ======================================================================== */