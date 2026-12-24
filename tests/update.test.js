// Updating the app: a new version is used only when all its files match.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const { hashes } = require('../scripts/release.js');

const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const versionJs = fs.readFileSync(path.join(ROOT, 'version.js'), 'utf8');

test('version.js matches the files (if not, run: npm run release)', () => {
  const self = {};
  new Function('self', versionJs)(self);
  assert.deepEqual(self.FILE_HASHES, hashes());
});

test('a mixed download is refused, then accepted once complete', async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'camp-'));
  fs.cpSync(ROOT, site, { recursive: true });
  const server = http.createServer((req, res) => {
    const file = path.join(site, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    fs.readFile(file, (error, body) => {
      res.writeHead(error ? 404 : 200, { 'content-type': TYPES[path.extname(file)] ?? 'application/json' });
      res.end(body);
    });
  });
  await new Promise((resolve) => server.listen(0, resolve));
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    // Open the app, give any update time to install, then close it.
    const visit = async () => {
      const page = await context.newPage();
      await page.goto(`http://localhost:${server.address().port}/`);
      await page.getByText('Ready to use offline.').waitFor();
      const seen = {
        version: await page.textContent('#version'),
        newScript: await page.evaluate(() => Boolean(self.UPDATED)),
      };
      await page.waitForTimeout(2000);
      await page.close();
      return seen;
    };
    const first = await visit();

    // Deploy a new version whose app.js has not arrived yet.
    const app = `${fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8')}\nself.UPDATED = true;\n`;
    const hash = createHash('sha256').update(app).digest('hex');
    fs.writeFileSync(path.join(site, 'version.js'), versionJs
      .replace(/APP_VERSION = '\d+'/, "APP_VERSION = '999'")
      .replace(/("app\.js": ")[0-9a-f]+/, `$1${hash}`));
    await visit();
    assert.deepEqual(await visit(), first);

    // The rest of the deploy arrives.
    fs.writeFileSync(path.join(site, 'app.js'), app);
    await visit();
    assert.deepEqual(await visit(), { version: '999', newScript: true });
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(site, { recursive: true, force: true });
  }
});
