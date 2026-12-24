// Trips and notes, kept in IndexedDB on the phone.
const DB_NAME = 'camp-journal';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    // Each block runs once, so notes already on the phone are left alone.
    req.onupgradeneeded = (event) => {
      if (event.oldVersion < 1) {
        req.result.createObjectStore('trips', { keyPath: 'id' });
        req.result.createObjectStore('notes', { keyPath: 'id' });
      }
      if (event.oldVersion < 2) req.result.createObjectStore('drafts');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Open, run one transaction, close. A fresh connection each time avoids
// reusing one that iOS dropped while the app was in the background.
async function withTx(names, mode, run) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(names, mode, { durability: 'strict' });
      let req;
      // 'complete', not the request's success: only then is the write saved.
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
      try {
        req = run(tx);
      } catch (error) {
        // Without this, writes queued before the error would still be saved.
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

const withStore = (name, mode, run) => withTx(name, mode, (tx) => run(tx.objectStore(name)));

self.journal = {
  addTrip: () => withStore('trips', 'readwrite',
    (s) => s.add({ id: crypto.randomUUID(), startedAt: Date.now() })),
  // The active trip is the newest one.
  async activeTrip() {
    const trips = await withStore('trips', 'readonly', (s) => s.getAll());
    return trips.sort((a, b) => b.startedAt - a.startedAt)[0];
  },
  // A photo is { type, bytes }. Saving the note and dropping the draft photo
  // happen in one transaction: both or neither.
  addNote: (tripId, text, photo, site) => withTx(['notes', 'drafts'], 'readwrite', (tx) => {
    tx.objectStore('drafts').delete('photo');
    return tx.objectStore('notes').add(
      { id: crypto.randomUUID(), tripId, createdAt: Date.now(), text, photo, site });
  }),
  // Read and write in one transaction. Everything not edited (time, trip,
  // photo) is carried over; updatedAt will tell sync which copy is newer.
  updateNote: (id, text, site) => withTx('notes', 'readwrite', (tx) => {
    const store = tx.objectStore('notes');
    const read = store.get(id);
    read.onsuccess = () => {
      if (!read.result) tx.abort();
      else store.put({ ...read.result, text, site, updatedAt: Date.now() });
    };
    return read;
  }),
  // Replace the note with a bare record: text, site and photo are gone, and
  // deletedAt lets sync pass the deletion on instead of bringing the note back.
  deleteNote: (id) => withTx('notes', 'readwrite', (tx) => {
    const store = tx.objectStore('notes');
    const read = store.get(id);
    read.onsuccess = () => {
      if (!read.result) return tx.abort();
      const { tripId, createdAt } = read.result;
      store.put({ id, tripId, createdAt, deletedAt: Date.now() });
    };
    return read;
  }),
  setDraftPhoto: (photo) => withStore('drafts', 'readwrite', (s) => s.put(photo, 'photo')),
  removeDraftPhoto: () => withStore('drafts', 'readwrite', (s) => s.delete('photo')),
  draftPhoto: () => withStore('drafts', 'readonly', (s) => s.get('photo')),
  // Includes deleted records, for counting what changed since an export.
  everyNote: () => withStore('notes', 'readonly', (s) => s.getAll()),
  // All trips, newest first.
  async allNotes() {
    const notes = await withStore('notes', 'readonly', (s) => s.getAll());
    return notes.filter((n) => !n.deletedAt).sort((a, b) => b.createdAt - a.createdAt);
  },
};
