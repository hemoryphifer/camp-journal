// Run before every deploy: npm run release
// Bumps the version and records a fingerprint (SHA-256) of each app file, so
// the service worker can refuse a download that mixes old and new files.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.join(__dirname, '..', 'public');
const VERSION_FILE = path.join(ROOT, 'version.js');
// './' is index.html.
const FILES = ['./', 'styles.css', 'db.js', 'photo.js', 'export.js', 'app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

const hashes = () => Object.fromEntries(FILES.map((url) => [url, createHash('sha256')
  .update(fs.readFileSync(path.join(ROOT, url === './' ? 'index.html' : url)))
  .digest('hex')]));

function write(version) {
  fs.writeFileSync(VERSION_FILE, `// Written by scripts/release.js. Do not edit by hand.
self.APP_VERSION = '${version}';
self.FILE_HASHES = ${JSON.stringify(hashes(), null, 2)};
`);
}

module.exports = { hashes, write };

if (require.main === module) {
  const version = Number(/APP_VERSION = '(\d+)'/.exec(fs.readFileSync(VERSION_FILE, 'utf8'))[1]) + 1;
  write(version);
  console.log(`Version ${version}`);
}
