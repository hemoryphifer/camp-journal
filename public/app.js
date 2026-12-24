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

const startButton = document.getElementById('start');
const saveButton = document.getElementById('save');
const message = document.getElementById('message');
const list = document.getElementById('notes');

async function showNotes() {
  const notes = await journal.allNotes();
  list.replaceChildren(...notes.map((n) => {
    const item = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = new Date(n.createdAt).toISOString();
    time.textContent = new Date(n.createdAt).toLocaleString([], {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
    item.append(time, n.text); // text, never HTML
    return item;
  }));
}

// One action at a time, so a double tap can't save or start twice.
async function run(action, failure) {
  startButton.disabled = saveButton.disabled = true;
  message.textContent = '';
  try {
    await action();
  } catch {
    message.textContent = failure;
  } finally {
    startButton.disabled = saveButton.disabled = false;
  }
}

startButton.addEventListener('click', () => run(async () => {
  if (await journal.activeTrip() && !confirm('You already have a trip. Start a new one?')) return;
  await journal.addTrip();
  message.textContent = 'Trip started.';
}, 'Could not start the trip. Try again.'));

saveButton.addEventListener('click', () => run(async () => {
  const text = note.value;
  if (!text.trim()) return;
  const trip = await journal.activeTrip();
  if (!trip) {
    message.textContent = 'Tap Start trip first. Your text is still here.';
    return;
  }
  await journal.addNote(trip.id, text);
  // Cleared only after the save succeeded.
  if (note.value === text) {
    note.value = '';
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* the note is saved */ }
  }
  message.textContent = 'Saved.';
  await showNotes().catch(() => { message.textContent = 'Saved, but the list could not load.'; });
}, 'Not saved. Your text is still here.'));

showNotes().catch(() => { message.textContent = 'Could not load your notes.'; });

// Ask the browser not to clear this app's data when space runs low.
navigator.storage?.persist?.().catch(() => {});
