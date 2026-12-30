// Web server for heyrandy.ai. Serves only the public site files in this folder.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};
const PRIVATE = new Set(['server.js']);
// Read once at startup: a new deploy restarts the server.
const files = new Map();
for (const name of fs.readdirSync(ROOT)) {
  const type = TYPES[path.extname(name)];
  if (type && !name.startsWith('.') && !PRIVATE.has(name)) {
    files.set('/' + name, { type, body: fs.readFileSync(path.join(ROOT, name)) });
  }
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const send = (code, type, body, extra = {}) => {
    res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), ...extra });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const [pathname, query] = req.url.split(/\?(.*)/s);
  if (pathname === '/health') return send(200, 'text/plain', 'ok');
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Method not allowed', { Allow: 'GET, HEAD' });
  if ((req.headers.host || '').toLowerCase() === 'www.heyrandy.ai') {
    const target = '/' + pathname.replace(/^[/\\]+/, '') + (query ? '?' + query : '');
    return send(301, 'text/plain', '', { Location: 'https://heyrandy.ai' + target });
  }
  const file = files.get(pathname === '/' ? '/index.html' : pathname) || files.get(pathname + '.html');
  if (!file) return send(404, 'text/html; charset=utf-8', '<!doctype html><title>Page not found | HeyRandy</title><p>Page not found. <a href="/">Go to HeyRandy</a></p>');
  send(200, file.type, file.body, { 'Cache-Control': file.type.startsWith('text/') ? 'no-cache' : 'public, max-age=86400' });
});
server.listen(PORT, () => console.log(`HeyRandy site on port ${PORT}, ${files.size} files`));
process.on('SIGTERM', () => { server.close(() => process.exit(0)); server.closeIdleConnections(); });
