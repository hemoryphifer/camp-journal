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
