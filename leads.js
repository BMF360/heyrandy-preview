// Sign-ups and demo requests: validation and storage.
const { Pool } = require('pg');
const POLICY_VERSION = '2026-12-30';
const PLANS = ['basic', 'premium', 'dialer'];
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
  if (kind === 'trial') { if (!PLANS.includes(b.plan)) return { error: 'Please choose a plan.' }; lead.plan = b.plan; }
  if (b.consent !== true) return { error: 'Please agree to the Privacy Policy to continue.' };
  return { lead };
}
const need = () => { if (!ready) throw new Error('database not ready'); };
async function save(l) {
  need();
  await pool.query('INSERT INTO leads (kind,name,email,phone,plan,message,consent_version) VALUES ($1,$2,$3,$4,$5,$6,$7)',
    [l.kind, l.name, l.email, l.phone || null, l.plan || null, l.message || null, POLICY_VERSION]);
}

module.exports = { start, stop, check, save };
