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

// The site stays filled in between notes, so it is stored like the draft.
// Notes saved before week 2 have no site.
const SITE_KEY = 'camp-journal-site';
const site = document.getElementById('site');

function storeSite() {
  try {
    localStorage.setItem(SITE_KEY, site.value);
    draftError.textContent = '';
  } catch {
    draftError.textContent = 'Site not kept. Check it before you save.';
  }
}
try { site.value = localStorage.getItem(SITE_KEY) ?? ''; } catch { /* starts empty */ }
site.addEventListener('input', storeSite);

const startButton = document.getElementById('start');
const saveButton = document.getElementById('save');
const message = document.getElementById('message');
const list = document.getElementById('notes');
const photoButton = document.getElementById('add-photo');
const photoInput = document.getElementById('photo-input');
const preview = document.getElementById('preview');
const removeButton = document.getElementById('remove-photo');
let draftPhoto; // { type, bytes } or undefined

const photoUrl = (p) => URL.createObjectURL(new Blob([p.bytes], { type: p.type }));

function showPreview(photo) {
  if (preview.src) URL.revokeObjectURL(preview.src);
  draftPhoto = photo;
  preview.hidden = removeButton.hidden = !photo;
  if (photo) preview.src = photoUrl(photo);
  else preview.removeAttribute('src');
}

// The one edit in progress: { id, text, site, error }. It lives only in memory,
// so closing the app drops it and leaves the saved note as it was. Keeping it
// here means redrawing the list doesn't lose what has been typed.
let editing;

function makeButton(label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function field(tag, label, key) {
  const wrapper = document.createElement('label');
  const input = document.createElement(tag);
  input.value = editing[key];
  input.addEventListener('input', () => { editing[key] = input.value; });
  wrapper.append(label, input);
  return wrapper;
}

function editForm(n) {
  const error = document.createElement('p');
  error.setAttribute('role', 'alert');
  error.textContent = editing.error;
  const fail = (text) => { editing.error = error.textContent = text; };
  const save = makeButton('Save changes', () => run(async () => {
    const text = editing.text;
    const where = editing.site.trim();
    if (!text.trim() && !n.photo) return fail('A note needs text or a photo.');
    if (text !== n.text || where !== (n.site ?? '')) {
      try {
        await journal.updateNote(n.id, text, where);
      } catch {
        return fail('Change not saved. The note is as it was.');
      }
    }
    editing = undefined;
    await showNotes();
  }, 'Could not reload the list.'));
  const cancel = makeButton('Cancel', () => run(async () => {
    editing = undefined;
    await showNotes();
  }, 'Could not reload the list.'));
  return [field('input', 'Site', 'site'), field('textarea', 'Note', 'text'), save, cancel, error];
}

function noteItem(n) {
  const item = document.createElement('li');
  const time = document.createElement('time');
  time.dateTime = new Date(n.createdAt).toISOString();
  time.textContent = new Date(n.createdAt).toLocaleString([], {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
  item.append(time);
  const isEditing = editing?.id === n.id;
  if (isEditing) {
    item.append(...editForm(n));
  } else {
    if (n.site) {
      const where = document.createElement('strong');
      where.textContent = `Site: ${n.site}\n`;
      item.append(where);
    }
    item.append(n.text); // text, never HTML
  }
  if (n.photo) {
    const img = document.createElement('img');
    img.src = photoUrl(n.photo);
    img.alt = 'Photo';
    item.append(img);
  }
  // One edit at a time: the other Edit buttons are hidden until it ends.
  if (!editing) {
    item.append(makeButton('Edit', () => run(async () => {
      editing = { id: n.id, text: n.text, site: n.site ?? '', error: '' };
      await showNotes();
    }, 'Could not open the note.')));
    // The message sits on the note: the top of the screen may be out of view.
    const error = document.createElement('p');
    error.setAttribute('role', 'alert');
    item.append(makeButton('Delete', () => run(async () => {
      error.textContent = '';
      if (!confirm('Delete this note and its photo? This cannot be undone.')) return;
      try {
        await journal.deleteNote(n.id);
      } catch {
        error.textContent = 'Not deleted. The note is still here.';
        return;
      }
      await showNotes();
    }, 'Could not reload the list.')), error);
  }
  return item;
}

async function showNotes() {
  const notes = await journal.allNotes();
  list.querySelectorAll('img').forEach((img) => URL.revokeObjectURL(img.src));
  list.replaceChildren(...notes.map(noteItem));
  // A file prepared earlier may now be out of date.
  readyExport = undefined;
  shareButton.hidden = true;
  await showExportState();
}

// Export takes two taps: iOS opens the share sheet only straight from a tap,
// so the file is built first and shared by the second button.
const EXPORT_KEY = 'camp-journal-exported-at';
const exportButton = document.getElementById('export');
const shareButton = document.getElementById('share');
const exportState = document.getElementById('export-state');
const exportMessage = document.getElementById('export-message');
let readyExport; // { file, builtAt }

async function showExportState() {
  const last = Number(localStorage.getItem(EXPORT_KEY));
  const changed = (await journal.everyNote())
    .filter((n) => (n.deletedAt ?? n.updatedAt ?? n.createdAt) > last).length;
  const when = last ? `Last exported ${new Date(last).toLocaleString()}.` : 'Not exported yet.';
  exportState.textContent = `${when} ${changed} ${changed === 1 ? 'note' : 'notes'} changed since.`;
}

exportButton.addEventListener('click', () => run(async () => {
  exportMessage.textContent = '';
  try {
    const builtAt = Date.now();
    readyExport = { file: exportFile(await journal.allNotes()), builtAt };
    shareButton.hidden = false;
    exportMessage.textContent = 'File ready. Tap Save file.';
  } catch {
    exportMessage.textContent = 'Could not make the file. Your notes are unchanged.';
  }
}, ''));

function download(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

shareButton.addEventListener('click', async () => {
  const { file, builtAt } = readyExport;
  if (!navigator.canShare?.({ files: [file] })) {
    // The browser can't say whether a download was kept, so don't record it.
    download(file);
    exportMessage.textContent = 'Downloaded. Check that the file was saved.';
    return;
  }
  try {
    await navigator.share({ files: [file] });
  } catch (error) {
    exportMessage.textContent = error.name === 'AbortError'
      ? 'Not exported.' : 'Could not share the file. Your notes are unchanged.';
    return;
  }
  localStorage.setItem(EXPORT_KEY, String(builtAt));
  exportMessage.textContent = 'Exported.';
  shareButton.hidden = true;
  await showExportState();
});

// One action at a time, so a double tap can't save or start twice.
async function run(action, failure) {
  document.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  message.textContent = '';
  try {
    await action();
  } catch {
    message.textContent = failure;
  } finally {
    document.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  }
}

startButton.addEventListener('click', () => run(async () => {
  const previous = await journal.activeTrip();
  if (previous && !confirm('You already have a trip. Start a new one?')) return;
  await journal.addTrip();
  // A site from the last trip would mislabel new notes. Before the first trip
  // there is no last one, so anything typed stays.
  if (previous) {
    site.value = '';
    storeSite();
  }
  message.textContent = 'Trip started.';
}, 'Could not start the trip. Try again.'));

photoButton.addEventListener('click', () => photoInput.click());

// Delete from storage first, so the screen never claims more than is true.
removeButton.addEventListener('click', () => run(async () => {
  await journal.removeDraftPhoto();
  showPreview();
}, 'Could not remove the photo. Try again.'));

photoInput.addEventListener('change', () => run(async () => {
  const file = photoInput.files[0];
  photoInput.value = ''; // so the same photo can be chosen again
  if (!file) return;
  showPreview(await shrinkPhoto(file));
  await journal.setDraftPhoto(draftPhoto).catch(() => {
    message.textContent = 'Photo not kept in the draft. Tap Save before closing.';
  });
}, 'Could not add that photo.'));

saveButton.addEventListener('click', () => run(async () => {
  const text = note.value;
  if (!text.trim() && !draftPhoto) return;
  const trip = await journal.activeTrip();
  if (!trip) {
    message.textContent = 'Tap Start trip first. Your note is still here.';
    return;
  }
  await journal.addNote(trip.id, text, draftPhoto, site.value.trim());
  showPreview();
  // Cleared only after the save succeeded.
  if (note.value === text) {
    note.value = '';
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* the note is saved */ }
  }
  message.textContent = 'Saved.';
  await showNotes().catch(() => { message.textContent = 'Saved, but the list could not load.'; });
}, 'Not saved. Your note is still here.'));

run(async () => showPreview(await journal.draftPhoto()), 'Could not load your draft photo.')
  .then(showNotes)
  .catch(() => { message.textContent = 'Could not load your notes.'; });

// Ask the browser not to clear this app's data when space runs low.
navigator.storage?.persist?.().catch(() => {});
