// Trips and notes, kept in IndexedDB on the phone.
const DB_NAME = 'camp-journal';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('trips', { keyPath: 'id' });
      req.result.createObjectStore('notes', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Open, run one transaction, close. A fresh connection each time avoids
// reusing one that iOS dropped while the app was in the background.
async function withStore(name, mode, run) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(name, mode, { durability: 'strict' });
      const req = run(tx.objectStore(name));
      // 'complete', not the request's success: only then is the write saved.
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

self.journal = {
  addTrip: () => withStore('trips', 'readwrite',
    (s) => s.add({ id: crypto.randomUUID(), startedAt: Date.now() })),
  // The active trip is the newest one.
  async activeTrip() {
    const trips = await withStore('trips', 'readonly', (s) => s.getAll());
    return trips.sort((a, b) => b.startedAt - a.startedAt)[0];
  },
  addNote: (tripId, text) => withStore('notes', 'readwrite',
    (s) => s.add({ id: crypto.randomUUID(), tripId, createdAt: Date.now(), text })),
  // All trips, newest first.
  async allNotes() {
    const notes = await withStore('notes', 'readonly', (s) => s.getAll());
    return notes.sort((a, b) => b.createdAt - a.createdAt);
  },
};
