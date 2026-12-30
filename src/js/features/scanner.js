async function openScannerModal(mode = 'global') {
  closeScannerModal();
  const session = ++scanSession;
  runtime.scannerMode = mode;
  document.getElementById('scannerHeadingText').textContent = mode === 'item-fill' ? 'Barcode scannen (CD / EAN)' : 'QR- & Barcode-Scanner';
  document.getElementById('manualScanInput').value = '';
  document.getElementById('qrScannerFallback').style.display = 'none';
  const hintEl = document.getElementById('scannerHintText');
  if (hintEl) hintEl.innerHTML = 'Halte einen <strong>QR-Code</strong> oder <strong>Strichcode (CD, EAN, UPC, ISBN)</strong> in den Rahmen.';
  openOverlay('scannerModal');

  const video = document.getElementById('qrScannerVideo');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    document.getElementById('qrScannerFallback').style.display = 'flex';
    document.getElementById('qrScannerStatusText').textContent = 'Kamera wird hier nicht unterstützt — Code einfach unten eingeben oder Foto nutzen.';
    return;
  }

  let isHandled = false;
  const onCodeFound = (decodedText) => {
    if (session !== scanSession || isHandled || !decodedText) return;
    isHandled = true;
    const clean = String(decodedText).trim();
    closeScannerModal();
    if (runtime.scannerMode === 'item-fill') fillItemFormFromBarcode(clean);
    else handleDecodedQrText(clean);
  };

  // 1. Rückkamera sauber anfordern (mit Autofokus-Wunsch)
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    if (session !== scanSession) { stream.getTracks().forEach(t => t.stop()); return; }
    runtime.qrScannerStream = stream;
    video.srcObject = stream;
    video.setAttribute('playsinline', 'true');
    await video.play().catch(() => {});
  } catch (err) {
    if (session !== scanSession) return;
    document.getElementById('qrScannerFallback').style.display = 'flex';
    document.getElementById('qrScannerStatusText').textContent = 'Kamerazugriff verweigert — Code einfach unten eingeben oder Foto nutzen.';
    return;
  }

  // 2. Nativer BarcodeDetector (extrem schnell auf Chrome / Android / Samsung Internet)
  if (session !== scanSession) return;
  let detector = null;
  try {
    if ('BarcodeDetector' in window) detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] });
  } catch (e) {}

  // 3. ZXing zusätzlich vorbereiten (liest EAN/UPC auch auf Browsern ohne BarcodeDetector)
  if (typeof ZXing !== 'undefined' && ZXing.BrowserMultiFormatReader) {
    try {
      runtime.zxingReader = new ZXing.BrowserMultiFormatReader();
      runtime.zxingReader.decodeFromStream(runtime.qrScannerStream, video, (result) => {
        if (result && result.text) onCodeFound(result.text);
      });
    } catch (zxErr) {
      console.warn('ZXing parallel Start übersprungen:', zxErr);
    }
  }

  // 4. Live-Frame-Loop für BarcodeDetector + jsQR
  const scanCanvas = document.createElement('canvas');
  const scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });

  const loop = async () => {
    if (session !== scanSession || isHandled || !runtime.qrScannerStream) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      if (detector) {
        try {
          const codes = await detector.detect(video);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            onCodeFound(codes[0].rawValue);
            return;
          }
        } catch (e) {}
      }
      if (typeof jsQR === 'function') {
        try {
          scanCanvas.width = video.videoWidth;
          scanCanvas.height = video.videoHeight;
          scanCtx.drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);
          const imgData = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
          const qr = jsQR(imgData.data, imgData.width, imgData.height);
          if (qr && qr.data) {
            onCodeFound(qr.data);
            return;
          }
        } catch (e) {}
      }
    }
    if (session === scanSession) runtime.qrScanAnimId = requestAnimationFrame(loop);
  };
  runtime.qrScanAnimId = requestAnimationFrame(loop);
}

function closeScannerModal() {
  scanSession += 1;
  if (runtime.zxingReader) {
    try { runtime.zxingReader.reset(); } catch (e) {}
    runtime.zxingReader = null;
  }
  if (runtime.qrScannerStream) {
    runtime.qrScannerStream.getTracks().forEach(t => t.stop());
    runtime.qrScannerStream = null;
  }
  if (runtime.qrScanAnimId) {
    cancelAnimationFrame(runtime.qrScanAnimId);
    runtime.qrScanAnimId = null;
  }
  closeOverlay('scannerModal');
}

async function submitManualScan() {
  const val = (document.getElementById('manualScanInput')?.value || '').trim();
  if (!val) return;
  closeScannerModal();
  if (runtime.scannerMode === 'item-fill') await fillItemFormFromBarcode(val);
  else await handleDecodedQrText(val);
}

async function handleScannerPhotoSelected(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;

  const finish = async (rawCode) => {
    const clean = String(rawCode || '').trim();
    if (!clean) {
      showToast('Kein Barcode oder QR-Code auf dem Foto erkannt.');
      return;
    }
    closeScannerModal();
    if (runtime.scannerMode === 'item-fill') await fillItemFormFromBarcode(clean);
    else await handleDecodedQrText(clean);
  };

  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = async () => {
    try {
      const canvas = document.createElement('canvas');
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) { height = Math.round((height * maxDim) / width); width = maxDim; }
        else { width = Math.round((width * maxDim) / height); height = maxDim; }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, width, height);

      // 1. Nativer BarcodeDetector auf dem scharfen Foto
      if ('BarcodeDetector' in window) {
        try {
          const detector = new BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code']
          });
          const codes = await detector.detect(canvas);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            URL.revokeObjectURL(url);
            await finish(codes[0].rawValue);
            return;
          }
        } catch (err) {}
      }

      // 2. jsQR für QR-Codes
      if (typeof jsQR === 'function') {
        const imgData = ctx.getImageData(0, 0, width, height);
        const qr = jsQR(imgData.data, width, height);
        if (qr && qr.data) {
          URL.revokeObjectURL(url);
          await finish(qr.data);
          return;
        }
      }

      // 3. ZXing als Fallback
      if (typeof ZXing !== 'undefined' && ZXing.BrowserMultiFormatReader) {
        try {
          const reader = new ZXing.BrowserMultiFormatReader();
          const res = await reader.decodeFromImageElement(img);
          if (res && res.text) {
            URL.revokeObjectURL(url);
            await finish(res.text);
            return;
          }
        } catch (err) {}
      }

      URL.revokeObjectURL(url);
      showToast('Kein Code erkannt — bitte näher herangehen oder gerade fotografieren.');
    } catch (err) {
      URL.revokeObjectURL(url);
      showToast('Foto konnte nicht ausgewertet werden.');
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    showToast('Bild konnte nicht geladen werden.');
  };
  img.src = url;
}
