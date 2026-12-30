/* PWA: Manifest-Datei (mit Icons) und Service Worker – nur auf http(s), nie auf file:// */
function registerPwa() {
  if (!/^https?:$/.test(location.protocol)) return;

  fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' })
    .then((res) => {
      const link = document.getElementById('appManifest');
      if (res.ok && link) link.setAttribute('href', 'manifest.webmanifest');
      const touch = document.getElementById('appTouchIcon');
      if (res.ok && touch) touch.setAttribute('href', 'icons/apple-touch-icon.png');
    })
    .catch(() => {});

  if (!('serviceWorker' in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service Worker nicht registriert:', err));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) showToast('Neue Version aktiv. Seite neu laden, um sie zu nutzen.');
  });
}
