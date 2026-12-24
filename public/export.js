// Builds one HTML file holding every note, readable without the app.
const escapeHtml = (s) => s.replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function base64(bytes) {
  const data = new Uint8Array(bytes);
  let binary = '';
  // In chunks: one call with every byte would overflow the stack.
  for (let i = 0; i < data.length; i += 0x8000) {
    binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

self.exportFile = (notes) => {
  const items = notes.map((n) => `<article>
<time>${escapeHtml(new Date(n.createdAt).toLocaleString())}</time>
${n.site ? `<h2>Site: ${escapeHtml(n.site)}</h2>` : ''}
<p>${escapeHtml(n.text)}</p>
${n.photo ? `<img alt="Photo" src="data:${n.photo.type};base64,${base64(n.photo.bytes)}">` : ''}
</article>`).join('\n');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>Camp journal</title>
<style>body{font-family:system-ui,sans-serif;margin:1rem}article{border-top:1px solid #ccc;padding:.5rem 0}p{white-space:pre-wrap}img{max-width:100%}</style>
</head><body><h1>Camp journal</h1>
${items}
</body></html>
`;
  const day = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
  return new File([html], `camp-journal-${day}.html`, { type: 'text/html' });
};
