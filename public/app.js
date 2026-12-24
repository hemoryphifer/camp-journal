document.getElementById('version').textContent = self.APP_VERSION;

const status = document.getElementById('status');

if ('serviceWorker' in navigator) {
  // updateViaCache 'none': always ask the server about sw.js and version.js.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .catch(() => { status.textContent = 'Offline setup failed. Reopen while online.'; });
  // ready resolves once a worker is active, which means every file is cached.
  navigator.serviceWorker.ready.then(() => { status.textContent = 'Ready to use offline.'; });
} else {
  status.textContent = 'This browser cannot work offline.';
}
