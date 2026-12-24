// Week 1 checks in desktop Chromium. They do not prove iPhone behavior.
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

test('saving an empty note does nothing', async () => {
  await tap('#start');
  await page.fill('#note', '   ');
  await tap('#save');
  assert.equal((await stored()).notes, 0);
});

test('saving before a trip asks for one and keeps the note', async () => {
  await page.fill('#note', 'Site 14');
  await addPhoto();
  await tap('#save');
  assert.match(await page.textContent('#message'), /Start trip/);
  assert.equal(await page.inputValue('#note'), 'Site 14');
  assert.deepEqual(await stored(), { notes: 0, draftPhoto: true });
});

test('a failed save keeps the text and photo, also after reopening', async () => {
  await tap('#start');
  await page.fill('#note', 'keep me');
  await addPhoto();
  await page.evaluate(() => { IDBObjectStore.prototype.add = () => { throw new Error('full'); }; });
  await tap('#save');
  assert.match(await page.textContent('#message'), /Not saved/);
  await open();
  assert.equal(await page.inputValue('#note'), 'keep me');
  assert.equal(await page.locator('#preview').isVisible(), true);
  assert.deepEqual(await stored(), { notes: 0, draftPhoto: true });
});

test('cancelling a second start keeps the current trip', async () => {
  await tap('#start');
  const trip = () => page.evaluate(async () => (await journal.activeTrip()).id);
  const first = await trip();
  page.once('dialog', (dialog) => dialog.dismiss());
  await tap('#start');
  assert.equal(await trip(), first);
});

test('a removed draft photo stays removed', async () => {
  await addPhoto();
  await tap('#remove-photo');
  assert.equal(await page.locator('#remove-photo').isVisible(), false);
  await open();
  assert.equal(await page.locator('#preview').isVisible(), false);
  assert.equal((await stored()).draftPhoto, false);
});

test('a saved note and photo survive reopening offline', async () => {
  await tap('#start');
  await page.fill('#note', 'Site 14');
  await addPhoto();
  await tap('#save');
  await context.setOffline(true);
  await open();
  assert.equal(await page.locator('#notes li img').count(), 1);
  assert.match(await page.textContent('#notes'), /Site 14/);
});
