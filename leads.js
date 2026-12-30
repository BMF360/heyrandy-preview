// Sign-ups and demo requests: validation, storage, and the admin list.
const { Pool } = require('pg');
const POLICY_VERSION = '2026-12-30';
const PLANS = { basic: 'Basic', premium: 'Premium', dialer: 'Premium + Dialer' };
const pool = process.env.DATABASE_URL ? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 }) : null;
if (pool) pool.on('error', (e) => console.error('database connection:', e.message));

let ready = false, timer;
async function start() {
  if (!pool) return console.error('DATABASE_URL is not set: forms cannot be saved');
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS leads (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      kind text NOT NULL CHECK (kind IN ('trial','demo')),
      name text NOT NULL, email text NOT NULL, phone text, plan text, message text,
      consent_version text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now())`);
    ready = true; console.log('database ready');
  } catch (e) { console.error('database not ready, retrying:', e.message); timer = setTimeout(start, 5000); }
}
const stop = async () => { clearTimeout(timer); if (pool) await pool.end(); };

const clean = (v, max) => typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '';
function check(b) {
  if (!b || typeof b !== 'object') return { error: 'Invalid request.' };
  if (clean(b.company, 200)) return { spam: true }; // hidden field that only bots fill in
  const kind = b.kind === 'demo' ? 'demo' : b.kind === 'trial' ? 'trial' : '';
  const lead = { kind, name: clean(b.name, 200), email: clean(b.email, 320), phone: clean(b.phone, 60), message: clean(b.message, 5000), plan: '' };
  if (!kind) return { error: 'Invalid request.' };
  if (!lead.name || !lead.email || (kind === 'demo' && !lead.phone)) return { error: 'Please complete all required fields.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return { error: 'Please enter a valid email address.' };
  if (kind === 'trial') { if (!Object.hasOwn(PLANS, b.plan)) return { error: 'Please choose a plan.' }; lead.plan = b.plan; }
  if (b.consent !== true) return { error: 'Please agree to the Privacy Policy to continue.' };
  return { lead };
}
const need = () => { if (!ready) throw new Error('database not ready'); };
async function save(l) {
  need();
  await pool.query('INSERT INTO leads (kind,name,email,phone,plan,message,consent_version) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [l.kind, l.name, l.email, l.phone || null, l.plan || null, l.message || null, POLICY_VERSION]);
}
async function list() { need(); return (await pool.query('SELECT * FROM leads ORDER BY id DESC')).rows; }

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const when = (d) => d.toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', dateStyle: 'medium', timeStyle: 'short' });
const kindName = { trial: 'Free trial', demo: 'Demo' };
function page(rows) {
  const n = (k) => rows.filter((r) => r.kind === k).length;
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Leads | HeyRandy admin</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/legal.css"></head><body><div class="pg adm"><header class="bar"><div class="hd"><a href="/" class="lg"><img src="/img1.svg" alt="HeyRandy" width="206" height="32"></a><a class="demo hb" href="/admin/leads.csv">Download CSV</a></div></header><main><h1>Leads</h1><p>${n('trial')} free trial requests, ${n('demo')} demo requests. Times are Israel time.</p>${rows.length ? `<div class="tb" tabindex="0" role="region" aria-label="Leads"><table><thead><tr><th>Received</th><th>Type</th><th>Name</th><th>Email</th><th>Plan</th><th>Phone</th><th>Message</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(when(r.created_at))}</td><td>${kindName[r.kind]}</td><td>${esc(r.name)}</td><td><a href="mailto:${esc(encodeURIComponent(r.email).replace('%40', '@'))}">${esc(r.email)}</a></td><td>${esc(PLANS[r.plan])}</td><td>${esc(r.phone)}</td><td class="ms">${esc(r.message)}</td></tr>`).join('')}</tbody></table></div>` : '<p>No one has signed up yet.</p>'}</main></div></body></html>`;
}
// A leading apostrophe stops spreadsheet programs from running a value as a formula.
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
const csv = (rows) => '\ufeff' + [['Received', 'Type', 'Name', 'Email', 'Plan', 'Phone', 'Message', 'Policy version'], ...rows.map((r) => [when(r.created_at), kindName[r.kind], r.name, r.email, PLANS[r.plan], r.phone, r.message, r.consent_version])].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';

module.exports = { start, stop, check, save, list, page, csv };
