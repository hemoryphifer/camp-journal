document.getElementById('version').textContent = self.APP_VERSION;

const status = document.getElementById('status');

// The draft is saved on every change. localStorage writes finish before the
// next line runs, so nothing is left pending if iOS closes the app.
const DRAFT_KEY = 'camp-journal-draft';
const note = document.getElementById('note');
const draftError = document.getElementById('draft-error');

try {
  note.value = localStorage.getItem(DRAFT_KEY) ?? '';
} catch {
  draftError.textContent = 'Could not load your draft.';
}

note.addEventListener('input', () => {
  try {
    localStorage.setItem(DRAFT_KEY, note.value);
    draftError.textContent = '';
  } catch {
    draftError.textContent = 'Draft not saved. Keep the app open and copy your text.';
  }
});

if ('serviceWorker' in navigator) {
  // updateViaCache 'none': always ask the server about sw.js and version.js.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .catch(() => { status.textContent = 'Offline setup failed. Reopen while online.'; });
  // ready resolves once a worker is active, which means every file is cached.
  navigator.serviceWorker.ready.then(() => { status.textContent = 'Ready to use offline.'; });
} else {
  status.textContent = 'This browser cannot work offline.';
}
