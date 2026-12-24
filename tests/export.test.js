// Export checks in desktop Chromium. They do not prove iPhone behavior.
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

// Stand in for the iPhone share sheet.
const shareSheet = (outcome) => page.evaluate((result) => {
  navigator.canShare = () => true;
  navigator.share = async ({ files }) => {
    if (result === 'cancel') throw new DOMException('', 'AbortError');
    self.shared = await files[0].text();
  };
}, outcome);

async function saveNote() {
  await tap('#start');
  await page.fill('#site', '14');
  await page.fill('#note', '<b>level</b> & dry');
  await addPhoto();
  await tap('#save');
}

test('the file holds each note with its site, text and photo', async () => {
  await saveNote();
  await shareSheet('ok');
  await tap('#export');
  await page.click('#share');
  await page.getByText('Exported.', { exact: true }).waitFor();
  const html = await page.evaluate(() => self.shared);
  assert.match(html, /Site: 14/);
  assert.match(html, /&lt;b&gt;level&lt;\/b&gt; &amp; dry/);
  assert.match(html, /src="data:image\/jpeg;base64,/);
  await open();
  assert.match(await page.textContent('#export-state'), /Last exported .* 0 notes changed/);
});

test('cancelling the share sheet does not count as an export', async () => {
  await saveNote();
  await shareSheet('cancel');
  await tap('#export');
  await page.click('#share');
  await page.getByText('Not exported.', { exact: true }).waitFor();
  assert.match(await page.textContent('#export-state'), /Not exported yet. 1 note changed/);
});

test('a failed export says so and changes nothing', async () => {
  await saveNote();
  const before = await stored();
  await page.evaluate(() => { self.exportFile = () => { throw new Error('too big'); }; });
  await tap('#export');
  assert.match(await page.textContent('#export-message'), /Could not make the file/);
  assert.equal(await page.locator('#share').isVisible(), false);
  assert.deepEqual(await stored(), before);
});

test('a deleted note is left out of the file', async () => {
  await saveNote();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await idle();
  await shareSheet('ok');
  await tap('#export');
  await page.click('#share');
  await page.getByText('Exported.', { exact: true }).waitFor();
  assert.doesNotMatch(await page.evaluate(() => self.shared), /<article>/);
});
