// Web server for heyrandy.ai: public site files, the sign-up/demo forms and a small admin page.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const leads = require('./leads.js');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
};
const PRIVATE = new Set(['server.js', 'leads.js', 'footer.partial.html']);
// Read once at startup: a new deploy restarts the server. Every page shares one footer.
const footer = fs.readFileSync(path.join(ROOT, 'footer.partial.html'), 'utf8').trim().replaceAll('{{year}}', String(new Date().getFullYear()));
const files = new Map();
for (const name of fs.readdirSync(ROOT)) {
  const type = TYPES[path.extname(name)];
  if (!type || name.startsWith('.') || PRIVATE.has(name)) continue;
  let body = fs.readFileSync(path.join(ROOT, name));
  if (name.endsWith('.html')) body = Buffer.from(body.toString('utf8').replace('<!--footer-->', () => footer));
  files.set('/' + name, { type, body });
}

const clientIp = (req) => req.headers['x-real-ip'] || (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
// In-memory limit per visitor. The address is only kept for the length of the window.
function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => { for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k); }, 60_000).unref();
  return {
    blocked: (ip) => { const h = hits.get(ip); return !!h && h.until > Date.now() && h.n >= max; },
    hit: (ip) => { const h = hits.get(ip); if (h && h.until > Date.now()) h.n++; else hits.set(ip, { n: 1, until: Date.now() + windowMs }); },
  };
}
const formLimit = limiter(5, 60_000);
const loginLimit = limiter(10, 10 * 60_000);

function readBody(req, max = 32_768) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= max) parts.push(c); });
    req.on('end', () => size > max ? reject(Object.assign(new Error('too large'), { status: 413 })) : resolve(Buffer.concat(parts).toString('utf8')));
    req.on('error', reject);
  });
}
const sha = (s) => crypto.createHash('sha256').update(s).digest();
function isAdmin(req) {
  const m = /^Basic (.+)$/i.exec(req.headers.authorization || '');
  if (!m) return false;
  const text = Buffer.from(m[1], 'base64').toString('utf8'), i = text.indexOf(':');
  const user = crypto.timingSafeEqual(sha(text.slice(0, i)), sha('admin'));
  const pass = crypto.timingSafeEqual(sha(text.slice(i + 1)), sha(ADMIN_PASSWORD));
  return user && pass;
}

async function handle(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  const send = (code, type, body, extra = {}) => {
    res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), ...extra });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  const json = (code, data, extra) => send(code, 'application/json; charset=utf-8', JSON.stringify(data), { 'Cache-Control': 'no-store', ...extra });
  const [pathname, query] = req.url.split(/\?(.*)/s);
  if (pathname === '/health') return send(200, 'text/plain', 'ok');

  if (pathname === '/api/leads') {
    if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' }, { Allow: 'POST' });
    const ip = clientIp(req);
    if (formLimit.blocked(ip)) return json(429, { ok: false, error: 'Too many requests. Please try again in a minute.' });
    formLimit.hit(ip);
    let body;
    try { body = JSON.parse(await readBody(req)); } catch (e) { return json(e.status || 400, { ok: false, error: 'Invalid request.' }); }
    const { lead, spam, error } = leads.check(body);
    if (spam) return json(200, { ok: true });
    if (error) return json(400, { ok: false, error });
    try { await leads.save(lead); } catch (e) {
      console.error('lead not saved:', e.code || '', e.message);
      return json(503, { ok: false, error: 'We could not save your details. Please try again, or write to dani@thelevel7.ai.' });
    }
    return json(200, { ok: true });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'Method not allowed', { Allow: 'GET, HEAD' });
  if ((req.headers.host || '').toLowerCase() === 'www.heyrandy.ai') {
    const target = '/' + pathname.replace(/^[/\\]+/, '') + (query ? '?' + query : '');
    return send(301, 'text/plain', '', { Location: 'https://heyrandy.ai' + target });
  }

  if (ADMIN_PASSWORD && (pathname === '/admin' || pathname === '/admin/leads.csv')) {
    const priv = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }, ip = clientIp(req);
    if (loginLimit.blocked(ip)) return send(429, 'text/plain', 'Too many attempts. Try again in 10 minutes.', priv);
    if (!isAdmin(req)) {
      if (req.headers.authorization) loginLimit.hit(ip);
      return send(401, 'text/plain', 'Sign in required', { ...priv, 'WWW-Authenticate': 'Basic realm="HeyRandy admin", charset="UTF-8"' });
    }
    try {
      const rows = await leads.list();
      if (pathname === '/admin') return send(200, TYPES['.html'], leads.page(rows), { ...priv, 'Content-Security-Policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'" });
      return send(200, 'text/csv; charset=utf-8', leads.csv(rows), { ...priv, 'Content-Disposition': 'attachment; filename="heyrandy-leads.csv"' });
    } catch (e) { console.error('admin list failed:', e.message); return send(503, 'text/plain', 'The database is not available right now.', priv); }
  }

  const file = files.get(pathname === '/' ? '/index.html' : pathname) || files.get(pathname + '.html');
  if (!file) return send(404, TYPES['.html'], '<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page not found | HeyRandy</title><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/site.css"><body><div class="pg sp"><main class="w"><h1>Page not found</h1><p>This page does not exist, or it has moved.</p><p><a class="demo hb" href="/">Go to HeyRandy</a></p></main></div></body></html>');
  send(200, file.type, file.body, { 'Cache-Control': /^text\//.test(file.type) ? 'no-cache' : 'public, max-age=86400' });
}

const server = http.createServer((req, res) => handle(req, res).catch((e) => {
  console.error('request failed:', e.message);
  if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
  res.end();
}));
leads.start();
server.listen(PORT, () => console.log(`HeyRandy site on port ${PORT}, ${files.size} files`));
process.on('SIGTERM', () => { server.close(() => leads.stop().finally(() => process.exit(0))); server.closeIdleConnections(); });
