// Week 2 checks in desktop Chromium. They do not prove iPhone behavior.
const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let server, browser, context, page, url;

before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(ROOT, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    fs.readFile(file, (error, body) => {
      res.writeHead(error ? 404 : 200, { 'content-type': TYPES[path.extname(file)] ?? 'application/json' });
      res.end(body);
    });
  });
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser.close(); server.close(); });
beforeEach(async () => { context = await browser.newContext(); await open(); });
afterEach(() => context.close());

async function open() {
  await page?.close().catch(() => {});
  page = await context.newPage();
  await page.goto(url);
  await page.getByText('Ready to use offline.').waitFor();
  await idle();
}
// Buttons are disabled while an action runs.
const idle = () => page.locator('#save:enabled').waitFor();
async function tap(selector) { await page.click(selector); await idle(); }
async function addPhoto() {
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 20;
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.setInputFiles('#photo-input', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') });
  await page.locator('#preview').waitFor();
  await idle();
}
// What is really on disk, not only what the screen shows.
const stored = () => page.evaluate(async () => ({
  notes: (await journal.allNotes()).length,
  draftPhoto: Boolean(await journal.draftPhoto()),
}));

test('a saved note shows its site, and the box keeps it after reopening', async () => {
  await tap('#start');
  await page.fill('#site', ' 14 ');
  await page.fill('#note', 'level');
  await tap('#save');
  assert.equal(await page.inputValue('#site'), ' 14 ');
  await open();
  assert.equal(await page.inputValue('#site'), ' 14 ');
  assert.match(await page.textContent('#notes'), /Site: 14\n/);
});

test('only replacing a trip clears the site', async () => {
  await page.fill('#site', '14');
  await tap('#start');
  assert.equal(await page.inputValue('#site'), '14');
  page.once('dialog', (dialog) => dialog.dismiss());
  await tap('#start');
  assert.equal(await page.inputValue('#site'), '14');
  page.once('dialog', (dialog) => dialog.accept());
  await tap('#start');
  await open();
  assert.equal(await page.inputValue('#site'), '');
});

test('a site alone is not a note', async () => {
  await tap('#start');
  await page.fill('#site', '14');
  await tap('#save');
  assert.equal((await stored()).notes, 0);
});

test('a note saved before week 2 shows without a site', async () => {
  await page.evaluate(() => journal.addNote('old-trip', 'week 1 note'));
  await open();
  assert.match(await page.textContent('#notes'), /week 1 note/);
  assert.equal(await page.locator('#notes strong').count(), 0);
});

async function saveNote(text, site) {
  await page.fill('#site', site);
  await page.fill('#note', text);
  await tap('#save');
}
const notes = () => page.evaluate(() => journal.allNotes().then((all) =>
  all.map(({ photo, ...rest }) => ({ ...rest, hasPhoto: Boolean(photo) }))));
const click = async (name) => { await page.getByRole('button', { name, exact: true }).click(); await idle(); };
const editBox = (name) => page.locator('#notes li').getByLabel(name);

test('an edit changes text and site, keeps time and photo, and survives reopening', async () => {
  await tap('#start');
  await addPhoto();
  await saveNote('level', '14');
  const [before] = await notes();
  await click('Edit');
  await editBox('Site').fill('15');
  await editBox('Note').fill('sloped');
  await click('Save changes');
  await open();
  const [after] = await notes();
  const { updatedAt, ...rest } = after;
  assert.deepEqual(rest, { ...before, text: 'sloped', site: '15' });
  assert.ok(updatedAt >= before.createdAt);
});

test('cancelling or closing during an edit leaves the note as it was', async () => {
  await tap('#start');
  await saveNote('level', '14');
  const before = await notes();
  await click('Edit');
  await editBox('Note').fill('changed');
  await click('Cancel');
  await click('Edit');
  await editBox('Note').fill('changed again');
  await open();
  assert.deepEqual(await notes(), before);
});

test('an edit cannot empty a note that has no photo', async () => {
  await tap('#start');
  await saveNote('level', '14');
  const before = await notes();
  await click('Edit');
  await editBox('Note').fill('  ');
  await click('Save changes');
  assert.match(await page.textContent('#notes'), /needs text or a photo/);
  assert.deepEqual(await notes(), before);
});

test('a failed edit leaves the note unchanged and says so', async () => {
  await tap('#start');
  await saveNote('level', '14');
  const before = await notes();
  await click('Edit');
  await editBox('Note').fill('sloped');
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('full'); }; });
  await click('Save changes');
  assert.match(await page.textContent('#notes'), /not saved/);
  assert.equal(await editBox('Note').inputValue(), 'sloped');
  assert.deepEqual(await notes(), before);
});

test('saving a new note does not discard an open edit', async () => {
  await tap('#start');
  await saveNote('first', '14');
  await click('Edit');
  await editBox('Note').fill('half typed');
  await saveNote('second', '14');
  assert.equal(await editBox('Note').inputValue(), 'half typed');
});

const raw = () => page.evaluate(() => new Promise((resolve) => {
  indexedDB.open('camp-journal').onsuccess = (event) => {
    const all = event.target.result.transaction('notes').objectStore('notes').getAll();
    all.onsuccess = () => resolve(all.result.map((n) => Object.keys(n).sort()));
  };
}));
const answer = (yes) => page.once('dialog', (d) => (yes ? d.accept() : d.dismiss()));

test('a confirmed delete erases the content and stays gone', async () => {
  await tap('#start');
  await addPhoto();
  await saveNote('level', '14');
  answer(true);
  await click('Delete');
  await open();
  assert.equal(await page.locator('#notes li').count(), 0);
  assert.deepEqual(await raw(), [['createdAt', 'deletedAt', 'id', 'tripId']]);
});

test('a cancelled delete keeps the note', async () => {
  await tap('#start');
  await saveNote('level', '14');
  const before = await notes();
  answer(false);
  await click('Delete');
  assert.deepEqual(await notes(), before);
});

test('a failed delete leaves the note unchanged and says so', async () => {
  await tap('#start');
  await saveNote('level', '14');
  const before = await notes();
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new Error('full'); }; });
  answer(true);
  await click('Delete');
  assert.match(await page.textContent('#notes'), /Not deleted/);
  assert.deepEqual(await notes(), before);
});
