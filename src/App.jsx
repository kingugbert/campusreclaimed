import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from './supabaseClient';
import './App.css';
import AgreementPage from './pages/AgreementPage';
import ToteRequestPage from './pages/ToteRequestPage';
import DonorPortalPage from './pages/DonorPortalPage';

/* ─── helpers ─── */
const formatPhone = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
};

const daysSince = (dateStr) => {
  if (!dateStr) return 0;
  return Math.floor((Date.now() - new Date(dateStr + 'T00:00:00').getTime()) / 86400000);
};

/* ─── category images (Unsplash) ─── */
const CATEGORY_IMAGES = [
  { label: 'Furniture', src: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&h=400&fit=crop', alt: 'Modern sofa' },
  { label: 'Desk & Study', src: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&h=400&fit=crop', alt: 'Study desk setup' },
  { label: 'Kitchen', src: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=600&h=400&fit=crop', alt: 'Kitchen items' },
  { label: 'Electronics', src: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600&h=400&fit=crop', alt: 'Electronics' },
  { label: 'Bedding', src: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=600&h=400&fit=crop', alt: 'Bedroom furnishings' },
  { label: 'Books', src: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&h=400&fit=crop', alt: 'Stack of books' },
  { label: 'Headboards', src: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600&h=400&fit=crop', alt: 'Bed headboard' },
];

const HERO_IMAGE = 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&h=500&fit=crop';

/* ─── constants ─── */
const EMPTY_DONOR = { donorName: '', donorEmail: '', address: '', phoneNumber: '' };
const EMPTY_ITEM = { itemDescription: '', storageLocation: '', category: '', metadata: {}, agreementType: '', campusId: '' };

/* ─── Shopify-aligned category metadata options ─── */
const CLOTHING_SUBCATEGORIES = [
  'Tops & Shirts', 'Bottoms (Pants/Jeans/Shorts)', 'Dresses', 'Outerwear (Coats/Jackets)',
  'Activewear', 'Sweaters & Hoodies', 'Suits & Blazers', 'Sleepwear & Loungewear',
  'Swimwear', 'Underwear & Socks', 'One-Pieces & Jumpsuits', 'Skirts',
];
const CLOTHING_GENDERS  = ['Women', 'Men', 'Unisex', 'Girls', 'Boys'];
const CLOTHING_AGE_GROUPS = ['Adults', 'Teens', 'Kids', 'Toddlers', 'Babies'];
const CLOTHING_SIZES    = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL', '6XL', '0', '2', '4', '6', '8', '10', '12', '14', '16', '18', '20', '24', '25', '26', '27', '28', '29', '30', '31', '32', 'One Size', 'Other'];
const CLOTHING_FABRICS  = [
  'Cotton', 'Polyester', 'Wool', 'Silk', 'Denim', 'Linen', 'Rayon/Viscose',
  'Nylon', 'Cashmere', 'Fleece', 'Acrylic', 'Spandex/Lycra', 'Blend', 'Other',
];
const CLOTHING_CONDITIONS = ['New with tags', 'Like New', 'Good', 'Fair', 'Worn'];

const FURNITURE_SUBCATEGORIES = [
  'Chair', 'Sofa / Loveseat', 'Sectional', 'Table (Dining)', 'Table (Coffee/End)',
  'Desk / Desk Hutch', 'Dresser / Chest', 'Bed Frame', 'Headboard', 'Bookcase / Shelving', 'Cabinet / Storage',
  'Nightstand', 'Ottoman', 'Bench', 'Office Chair', 'Lamp', 'Other',
];
const FURNITURE_MATERIALS = [
  'Wood (Solid)', 'Wood (Engineered/MDF)', 'Metal', 'Upholstered (Fabric)',
  'Upholstered (Leather)', 'Upholstered (Faux Leather)', 'Upholstered (Velvet)',
  'Wicker / Rattan', 'Glass', 'Plastic', 'Mixed Materials',
];
const FURNITURE_STYLES = [
  'Modern', 'Mid-Century Modern', 'Traditional', 'Industrial', 'Rustic / Farmhouse',
  'Scandinavian / Minimalist', 'Bohemian', 'Coastal', 'Contemporary', 'Other',
];
const FURNITURE_CONDITIONS = ['Like New', 'Good — minor wear', 'Fair — visible wear', 'Poor — needs repair'];
const OTHER_CONDITIONS  = ['Like New', 'Good — minor wear', 'Fair — visible wear', 'Poor — needs repair'];
const HEADBOARD_TYPES = [
  'Panel / Flat', 'Tufted', 'Slatted / Wood', 'Upholstered', 'Bookcase / Storage',
  'Metal / Wrought Iron', 'Arched', 'Floating / Wall-Mounted', 'Other',
];
const HEADBOARD_MATERIALS = [
  'Wood (Solid)', 'Wood (Engineered/MDF)', 'Metal', 'Upholstered (Fabric)',
  'Upholstered (Leather)', 'Upholstered (Faux Leather)', 'Upholstered (Velvet)',
  'Wicker / Rattan', 'Mixed Materials',
];
const HEADBOARD_STYLES = [
  'Modern', 'Mid-Century Modern', 'Traditional', 'Industrial', 'Rustic / Farmhouse',
  'Scandinavian / Minimalist', 'Bohemian', 'Coastal', 'Contemporary', 'Other',
];
const HEADBOARD_CONDITIONS = ['Like New', 'Good — minor wear', 'Fair — visible wear', 'Poor — needs repair'];

/* ================================================================== */
/* ─── LOGIN SCREEN ─── */
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cr-app">
      <header className="cr-hero">
        <div className="cr-hero-bg">
          <img src={HERO_IMAGE} alt="" aria-hidden="true" />
          <div className="cr-hero-overlay"></div>
        </div>
        <div className="cr-hero-content">
          <div className="cr-hero-badge">Campus Sustainability</div>
          <h1>Campus <span>Reclaimed</span></h1>
          <p>Give campus items a second life. Track donations, manage inventory, and keep the cycle going.</p>
        </div>
      </header>

      <main className="cr-main">
        <div className="cr-login-wrapper">
          <div className="cr-login-card">
            <h2 className="cr-login-title">Staff Sign In</h2>
            <p className="cr-login-subtitle">Sign in to manage donations and inventory</p>

            {error && (
              <div className="cr-toast error" role="alert">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                  <path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="cr-login-form">
              <div className="cr-field">
                <label htmlFor="login-email">Email</label>
                <input type="email" id="login-email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@university.edu" required autoFocus />
              </div>
              <div className="cr-field">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <input type={showLoginPassword ? 'text' : 'password'} id="login-password" value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••" required minLength={6}
                    style={{ flex: 1, paddingRight: '2.5rem' }} />
                  <button type="button"
                    onClick={() => setShowLoginPassword(v => !v)}
                    title={showLoginPassword ? 'Hide password' : 'Show password'}
                    style={{ position: 'absolute', right: '0.6rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', color: '#6b7280', padding: '0.2rem', lineHeight: 1 }}>
                    {showLoginPassword ? '🙈' : '👁'}
                  </button>
                </div>
              </div>
              <button type="submit" className="cr-btn-primary cr-login-btn" disabled={loading}>
                {loading ? <><span className="cr-spinner"></span>Signing in…</> : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="cr-footer">
        <p>Campus Reclaimed &middot; Reduce, Reuse, Reclaim</p>
      </footer>
    </div>
  );
}

/* ================================================================== */
/* ─── PARTICIPATION BADGE ─── */
function ParticipationBadge({ status, large = false }) {
  const cfg = {
    pending:     { label: 'Pending Agreement', color: '#7a4800', bg: '#fff3e0', border: '#f5c48a' },
    donation:    { label: 'Donation',          color: '#1a3c34', bg: '#dceee6', border: '#5a9a82' },
    consignment: { label: 'Consignment',       color: '#1a2e4a', bg: '#dce8f5', border: '#6a9ec8' },
  };
  const key = status && cfg[status] ? status : 'pending';
  const { label, color, bg, border } = cfg[key];
  const icon = key === 'pending' ? '⏳' : key === 'donation' ? '🎁' : '🔄';
  return (
    <span className={`cr-participation-badge ${key} ${large ? 'lg' : ''}`}
      style={{ color, background: bg, borderColor: border }}>
      <span className="cr-badge-icon">{icon}</span>
      {label}
    </span>
  );
}

/* ================================================================== */
// Reference price list: admin imports an Excel/CSV of original retail prices.
// Look Up (edge function lookup-retail-price) matches items against it before searching the web.
const parsePriceCell = (v) => {
  if (typeof v === 'number') return v > 0 ? v : null;
  const n = parseFloat(String(v ?? '').replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const parseCsvText = (text) => {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
};
const PRICE_FIELDS = [
  { key: 'name',        label: 'Item name / description', re: /^(item|name|product|description|title)/i, required: true },
  { key: 'price',       label: 'Retail price',            re: /(retail|msrp|price|cost|\$)/i,           required: true },
  { key: 'category',    label: 'Category',                re: /^(category|dept|department)/i },
  { key: 'subcategory', label: 'Type / subcategory',      re: /^(type|subcat|sub-cat|kind)/i },
  { key: 'brand',       label: 'Brand',                   re: /^(brand|make|manufacturer)/i },
];

// Role lives in app_metadata (server-only). user_metadata is a temporary fallback for accounts not yet migrated.
const getUserRole = (user) => user?.app_metadata?.role || user?.user_metadata?.role || 'ambassador';

function ReferencePricesPanel({ supabase }) {
  const [open, setOpen]       = React.useState(false);
  const [count, setCount]     = React.useState(null);
  const [list, setList]       = React.useState([]);
  const [search, setSearch]   = React.useState('');
  const [file, setFile]       = React.useState(null);   // { name, headers, rows }
  const [map, setMap]         = React.useState({});     // field key -> column index (or '')
  const [defCat, setDefCat]   = React.useState('Furniture');
  const [replace, setReplace] = React.useState(false);
  const [busy, setBusy]       = React.useState(false);
  const [msg, setMsg]         = React.useState(null);

  const loadList = React.useCallback(async () => {
    if (!supabase) return;
    let q = supabase.from('reference_prices').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(100);
    if (search.trim()) q = q.ilike('name', `%${search.trim()}%`);
    const { data, count: c, error } = await q;
    if (error) { setMsg({ type: 'error', text: `Could not load price list: ${error.message} (has the reference_prices SQL been run?)` }); return; }
    setList(data || []);
    if (!search.trim()) setCount(c ?? (data || []).length);
  }, [supabase, search]);

  React.useEffect(() => { if (open) loadList(); }, [open, loadList]);

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg(null);
    try {
      let data;
      if (/\.csv$/i.test(f.name)) data = parseCsvText(await f.text());
      else if (/\.xlsx$/i.test(f.name)) {
        const { readSheet } = await import('read-excel-file/browser');
        data = await readSheet(f);
      } else { setMsg({ type: 'error', text: 'Please choose an .xlsx or .csv file (save older .xls files as .xlsx first).' }); return; }
      data = (data || []).filter(r => r.some(c => c !== null && c !== undefined && String(c).trim() !== ''));
      if (data.length < 2) { setMsg({ type: 'error', text: 'That file has no data rows.' }); return; }
      const headers = data[0].map(h => String(h ?? '').trim());
      const guess = {};
      PRICE_FIELDS.forEach(fl => {
        const idx = headers.findIndex((h, i) => fl.re.test(h) && !Object.values(guess).includes(i));
        guess[fl.key] = idx >= 0 ? idx : '';
      });
      setFile({ name: f.name, headers, rows: data.slice(1) });
      setMap(guess);
    } catch (err) { setMsg({ type: 'error', text: `Could not read file: ${err.message}` }); }
  };

  const cell = (r, key) => (map[key] === '' || map[key] === undefined) ? '' : String(r[map[key]] ?? '').trim();
  const prepared = file ? file.rows.map(r => ({
    name: cell(r, 'name'),
    price: parsePriceCell(map.price === '' ? null : r[map.price]),
    category: cell(r, 'category') || defCat,
    subcategory: cell(r, 'subcategory') || null,
    brand: cell(r, 'brand') || null,
  })) : [];
  const valid = prepared.filter(r => r.name && r.price);
  const skipped = prepared.length - valid.length;

  const doImport = async () => {
    if (map.name === '' || map.price === '') { setMsg({ type: 'error', text: 'Choose which columns hold the item name and the price.' }); return; }
    if (!valid.length) { setMsg({ type: 'error', text: 'No valid rows (each needs a name and a price above 0).' }); return; }
    if (replace && !window.confirm('Replace the whole existing price list with this file?')) return;
    setBusy(true); setMsg(null);
    try {
      if (replace) {
        const { error } = await supabase.from('reference_prices').delete().not('id', 'is', null);
        if (error) throw error;
      }
      const rows = valid.map(r => ({ ...r, source: file.name }));
      for (let i = 0; i < rows.length; i += 500) {
        const { error } = await supabase.from('reference_prices').insert(rows.slice(i, i + 500));
        if (error) throw error;
      }
      setMsg({ type: 'success', text: `Imported ${rows.length} prices${skipped ? ` (skipped ${skipped} rows without a name or valid price)` : ''}.` });
      setFile(null);
      loadList();
    } catch (err) {
      setMsg({ type: 'error', text: `Import failed: ${err.message}. If this says "row-level security", the admin write policies on reference_prices have not been created.` });
    } finally { setBusy(false); }
  };

  const del = async (id) => {
    const { error } = await supabase.from('reference_prices').delete().eq('id', id);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setList(l => l.filter(r => r.id !== id));
    setCount(c => (c == null ? c : c - 1));
  };

  const sel = { fontSize: '0.8rem', padding: '0.25rem 0.4rem', borderRadius: 4, border: '1px solid #d1d5db' };
  return (
    <div style={{ marginTop: '1.5rem', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#f9fafb', cursor: 'pointer', userSelect: 'none' }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>💲 Reference Retail Prices</span>
        <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{open ? '▲ Collapse' : '▼ Expand'}</span>
      </div>
      {open && (
        <div style={{ padding: '1rem' }}>
          <p style={{ fontSize: '0.8rem', color: '#6b7280', margin: '0 0 0.75rem' }}>
            Import a spreadsheet of original retail prices. New items are matched against this list first; items with no close match fall back to the web "Look Up" search.
          </p>
          {msg && <p style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem', borderRadius: 4, margin: '0 0 0.75rem', background: msg.type === 'error' ? '#fef2f2' : '#f0fdf4', color: msg.type === 'error' ? '#b91c1c' : '#15803d', border: `1px solid ${msg.type === 'error' ? '#fecaca' : '#bbf7d0'}` }}>{msg.text}</p>}

          {!file ? (
            <label style={{ display: 'inline-block', fontSize: '0.82rem', padding: '0.4rem 0.8rem', border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer', background: '#fff' }}>
              📂 Choose Excel (.xlsx) or CSV file…
              <input type="file" accept=".xlsx,.csv" onChange={onFile} style={{ display: 'none' }} />
            </label>
          ) : (
            <div style={{ border: '1px solid #e5e7eb', borderRadius: 6, padding: '0.75rem', marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 8 }}>{file.name} — {file.rows.length} rows</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.5rem', marginBottom: 8 }}>
                {PRICE_FIELDS.map(fl => (
                  <label key={fl.key} style={{ fontSize: '0.75rem', color: '#374151', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {fl.label}{fl.required && ' *'}
                    <select style={sel} value={map[fl.key] ?? ''} onChange={e => setMap(m => ({ ...m, [fl.key]: e.target.value === '' ? '' : Number(e.target.value) }))}>
                      <option value="">{fl.required ? '— choose column —' : '— none —'}</option>
                      {file.headers.map((h, i) => <option key={i} value={i}>{h || `(column ${i + 1})`}</option>)}
                    </select>
                  </label>
                ))}
                {map.category === '' && (
                  <label style={{ fontSize: '0.75rem', color: '#374151', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    Category for every row
                    <select style={sel} value={defCat} onChange={e => setDefCat(e.target.value)}>
                      {['Furniture', 'Clothing', 'Electronics', 'Books', 'Kitchen', 'Other'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </label>
                )}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginBottom: 8 }}>
                {valid.length} usable rows{skipped > 0 && `, ${skipped} will be skipped (no name or no valid price)`}.
                {valid[0] && <> First row: <strong>{valid[0].name}</strong> — ${valid[0].price.toFixed(2)} ({valid[0].category})</>}
              </div>
              <label style={{ fontSize: '0.78rem', display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
                <input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} />
                Replace the existing list (otherwise these rows are added to it)
              </label>
              <button onClick={doImport} disabled={busy} style={{ fontSize: '0.8rem', padding: '0.35rem 0.9rem', borderRadius: 6, border: 'none', background: '#16a34a', color: '#fff', cursor: 'pointer', marginRight: 8 }}>{busy ? 'Importing…' : `Import ${valid.length} prices`}</button>
              <button onClick={() => setFile(null)} disabled={busy} style={{ fontSize: '0.8rem', padding: '0.35rem 0.9rem', borderRadius: 6, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer' }}>Cancel</button>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', margin: '0.75rem 0', alignItems: 'center' }}>
            <input type="search" placeholder="Search the price list…" value={search} onChange={e => setSearch(e.target.value)} style={{ ...sel, flex: 1, maxWidth: 280 }} />
            <span style={{ fontSize: '0.78rem', color: '#6b7280', marginLeft: 'auto' }}>{count == null ? '' : `${count} price${count !== 1 ? 's' : ''} in list`}</span>
          </div>
          {list.length > 0 && (
            <table style={{ width: '100%', fontSize: '0.78rem', borderCollapse: 'collapse' }}>
              <thead><tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
                {['Item', 'Category', 'Type', 'Brand', 'Price', ''].map(h => <th key={h} style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>{h}</th>)}
              </tr></thead>
              <tbody>{list.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '0.3rem 0.5rem' }}>{r.name}</td>
                  <td style={{ padding: '0.3rem 0.5rem' }}>{r.category}</td>
                  <td style={{ padding: '0.3rem 0.5rem' }}>{r.subcategory || '—'}</td>
                  <td style={{ padding: '0.3rem 0.5rem' }}>{r.brand || '—'}</td>
                  <td style={{ padding: '0.3rem 0.5rem', whiteSpace: 'nowrap' }}>${Number(r.price).toFixed(2)}</td>
                  <td style={{ padding: '0.3rem 0.5rem' }}><button onClick={() => del(r.id)} style={{ fontSize: '0.72rem', color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Delete</button></td>
                </tr>))}</tbody>
            </table>
          )}
          {count > 100 && !search.trim() && <p style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Showing the 100 most recent. Use search to find others.</p>}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
function ReferenceTemplatesPanel({ supabase }) {
  const [open, setOpen] = React.useState(false);
  const [templates, setTemplates] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [catFilter, setCatFilter] = React.useState('');
  const [editId, setEditId] = React.useState(null);        // template whose measurements are being edited
  const [editDims, setEditDims] = React.useState({ w: '', d: '', h: '', lb: '' });
  const [editMsg, setEditMsg] = React.useState(null);

  const startEdit = (t) => {
    setEditId(t.id);
    setEditDims({ w: t.dim_w ?? '', d: t.dim_d ?? '', h: t.dim_h ?? '', lb: t.weight_lbs ?? '' });
    setEditMsg(null);
  };

  // Update the template's measurements (inches). Blank/0 clears a dimension.
  const saveDims = async (id) => {
    const toNum = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : null; };
    const updates = { dim_w: toNum(editDims.w), dim_d: toNum(editDims.d), dim_h: toNum(editDims.h), weight_lbs: toNum(editDims.lb) };
    const { data, error } = await supabase.from('item_templates').update(updates).eq('id', id).select();
    if (error) { setEditMsg(`Could not save: ${error.message}`); return; }
    // RLS blocks updates silently (0 rows, no error), so check that a row actually changed
    if (!data || data.length === 0) {
      setEditMsg('Not saved: your account is not allowed to update templates (an UPDATE policy on item_templates is needed).');
      return;
    }
    setTemplates(ts => ts.map(t => t.id === id ? { ...t, ...updates } : t));
    setEditId(null);
    setEditMsg(null);
  };

  const load = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      let q = supabase.from('item_templates').select('*').order('created_at', { ascending: false });
      if (catFilter) q = q.eq('category', catFilter);
      const { data } = await q;
      setTemplates(data || []);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  React.useEffect(() => { if (open) load(); }, [open, catFilter]);

  const del = async (id) => {
    if (!window.confirm('Delete this template?')) return;
    await supabase.from('item_templates').delete().eq('id', id);
    setTemplates(ts => ts.filter(t => t.id !== id));
  };

  return (
    <div style={{ marginTop: '1.5rem', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
      <div onClick={() => setOpen(o => !o)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: '#f9fafb', cursor: 'pointer', userSelect: 'none' }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>📋 Reference Item Templates</span>
        <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{open ? '▲ Collapse' : '▼ Expand'}</span>
      </div>
      {open && (
        <div style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'center' }}>
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={{ fontSize: '0.82rem', padding: '0.25rem 0.5rem', borderRadius: 4, border: '1px solid #d1d5db' }}>
              <option value="">All categories</option>
              <option>Furniture</option>
              <option>Clothing</option>
              <option>Electronics</option>
              <option>Books</option>
              <option>Kitchen</option>
              <option>Other</option>
            </select>
            <button onClick={load} style={{ fontSize: '0.78rem', padding: '0.25rem 0.6rem', borderRadius: 4, border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer' }}>↻ Refresh</button>
            <span style={{ fontSize: '0.78rem', color: '#6b7280', marginLeft: 'auto' }}>{templates.length} template{templates.length !== 1 ? 's' : ''}</span>
          </div>
          {editMsg && <p style={{ fontSize: '0.8rem', color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 4, padding: '0.4rem 0.6rem', margin: '0 0 0.6rem' }}>{editMsg}</p>}
          {loading ? <p style={{ fontSize: '0.82rem', color: '#6b7280' }}>Loading…</p> : templates.length === 0 ? (
            <p style={{ fontSize: '0.82rem', color: '#9ca3af', fontStyle: 'italic' }}>No templates saved yet. Check "Save as template" when adding items.</p>
          ) : (
            <table style={{ width: '100%', fontSize: '0.78rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f3f4f6', textAlign: 'left' }}>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>Category</th>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>Type</th>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>Description</th>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>Size / weight</th>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}>Added by</th>
                  <th style={{ padding: '0.3rem 0.5rem', borderBottom: '1px solid #e5e7eb' }}></th>
                </tr>
              </thead>
              <tbody>
                {templates.map(t => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '0.3rem 0.5rem' }}>{t.category}</td>
                    <td style={{ padding: '0.3rem 0.5rem' }}>{t.subcategory || '—'}{t.is_reference && <span style={{ marginLeft: 6, fontSize: '0.65rem', background: '#dbeafe', color: '#1d4ed8', borderRadius: 8, padding: '1px 6px' }}>Reference</span>}</td>
                    <td style={{ padding: '0.3rem 0.5rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description || '—'}</td>
                    <td style={{ padding: '0.3rem 0.5rem', whiteSpace: 'nowrap' }}>
                      {editId === t.id ? (
                        <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                          {[['w', 'W"'], ['d', 'D"'], ['h', 'H"']].map(([k, ph], i) => (
                            <React.Fragment key={k}>
                              {i > 0 && <span>×</span>}
                              <input type="number" step="0.5" min="0" placeholder={ph} value={editDims[k]}
                                onChange={e => setEditDims(p => ({ ...p, [k]: e.target.value }))}
                                style={{ width: 58, fontSize: '0.78rem', padding: '0.15rem 0.3rem', border: '1px solid #d1d5db', borderRadius: 4 }} />
                            </React.Fragment>
                          ))}
                          <span>·</span>
                          <input type="number" step="0.1" min="0" placeholder="lb" value={editDims.lb}
                            onChange={e => setEditDims(p => ({ ...p, lb: e.target.value }))}
                            style={{ width: 58, fontSize: '0.78rem', padding: '0.15rem 0.3rem', border: '1px solid #d1d5db', borderRadius: 4 }} />
                        </span>
                      ) : (
                        [(t.dim_w || t.dim_d || t.dim_h) ? [t.dim_w, t.dim_d, t.dim_h].filter(Boolean).join('×') + '"' : null,
                         t.weight_lbs ? `${t.weight_lbs} lb` : null].filter(Boolean).join(' · ') || '—'
                      )}
                    </td>
                    <td style={{ padding: '0.3rem 0.5rem', color: '#6b7280' }}>{t.created_by_name || '—'}</td>
                    <td style={{ padding: '0.3rem 0.5rem', whiteSpace: 'nowrap' }}>
                      {editId === t.id ? (
                        <>
                          <button onClick={() => saveDims(t.id)} style={{ fontSize: '0.72rem', color: '#16a34a', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginRight: 8, fontWeight: 600 }}>Save</button>
                          <button onClick={() => { setEditId(null); setEditMsg(null); }} style={{ fontSize: '0.72rem', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Cancel</button>
                        </>
                      ) : t.is_reference ? (
                        <span style={{ fontSize: '0.7rem', color: '#9ca3af' }}>read-only</span>
                      ) : (
                        <>
                          <button onClick={() => startEdit(t)} style={{ fontSize: '0.72rem', color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginRight: 8 }}>Edit size</button>
                          <button onClick={() => del(t.id)} style={{ fontSize: '0.72rem', color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
// Suggest a Shopify campus tag from a campus name: "Wake Forest University" -> "campus:wake-forest"
const suggestCampusTag = (name) => {
  const slug = (name || '').toLowerCase()
    .replace(/\b(the|university|college|of)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `campus:${slug}` : '';
};
const CAMPUS_TAG_RE = /^campus:[a-z0-9]+(-[a-z0-9]+)*$/;

/* ================================================================== */
// Admin panel: list campuses, add a new one, activate / deactivate.
// Writes go through RLS: requires the admin policies on `campuses` (see CLAUDE.md).
function CampusesPanel({ supabase, onChanged }) {
  const [list, setList]       = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [form, setForm]       = React.useState({ name: '', city: '', tag: '' });
  const [saving, setSaving]   = React.useState(false);
  const [msg, setMsg]         = React.useState(null); // { type: 'success' | 'error', text }

  const load = React.useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.from('campuses')
      .select('id, name, city, campus_tag, active').order('name');
    if (error) setMsg({ type: 'error', text: `Could not load campuses: ${error.message}` });
    else setList(data || []);
    setLoading(false);
  }, [supabase]);

  React.useEffect(() => { load(); }, [load]);

  const effectiveTag = (form.tag.trim() || suggestCampusTag(form.name)).toLowerCase();

  const addCampus = async () => {
    const name = form.name.trim();
    const city = form.city.trim();
    if (!name || !city) { setMsg({ type: 'error', text: 'Campus name and city are required.' }); return; }
    if (!CAMPUS_TAG_RE.test(effectiveTag)) {
      setMsg({ type: 'error', text: 'Tag must look like campus:elon (lowercase letters, numbers and hyphens after "campus:").' });
      return;
    }
    setSaving(true);
    setMsg(null);
    const { error } = await supabase.from('campuses').insert([{ name, city, campus_tag: effectiveTag }]);
    setSaving(false);
    if (error) {
      let text = `Could not add campus: ${error.message}`;
      if (error.code === '23505') text = `A campus with the tag ${effectiveTag} already exists.`;
      else if (/row-level security/i.test(error.message)) text = 'Not allowed: your account needs the admin role in app_metadata to add campuses.';
      setMsg({ type: 'error', text });
      return;
    }
    setForm({ name: '', city: '', tag: '' });
    setMsg({ type: 'success', text: `Added ${name}. Next: create a Shopify collection for tag ${effectiveTag} (product tag equals ${effectiveTag}).` });
    await load();
    onChanged && onChanged();
  };

  const toggleActive = async (c) => {
    if (c.active && !window.confirm(`Deactivate ${c.name}? It will no longer appear in the Add Item dropdown. Existing items keep their campus.`)) return;
    const { error } = await supabase.from('campuses').update({ active: !c.active }).eq('id', c.id);
    if (error) { setMsg({ type: 'error', text: `Could not update ${c.name}: ${error.message}` }); return; }
    setMsg(null);
    await load();
    onChanged && onChanged();
  };

  return (
    <div style={{ marginTop: '1.5rem' }}>
      <h2 className="cr-section-title">Campuses</h2>
      <p className="cr-section-desc">Each campus gets a Shopify tag (e.g. campus:elon) added to products at publish time. The tag cannot be changed after creation, because products already published carry it.</p>

      <div className="cr-users-create-card">
        <h3 className="cr-users-create-title">Add New Campus</h3>
        {msg && <div className={`cr-toast ${msg.type}`}>{msg.text}</div>}
        <div className="cr-field-grid">
          <div className="cr-field">
            <label>Campus Name <span className="cr-req">*</span></label>
            <input type="text" placeholder="Elon University" value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="cr-field">
            <label>City <span className="cr-req">*</span></label>
            <input type="text" placeholder="Elon" value={form.city}
              onChange={e => setForm(p => ({ ...p, city: e.target.value }))} />
          </div>
          <div className="cr-field">
            <label>Shopify Tag</label>
            <input type="text" placeholder={suggestCampusTag(form.name) || 'campus:elon'} value={form.tag}
              onChange={e => setForm(p => ({ ...p, tag: e.target.value }))} />
            <span className="cr-hint" style={{ fontSize: '.75rem' }}>Leave blank to use {effectiveTag || 'the suggested tag'}</span>
          </div>
          <div className="cr-field" style={{ justifyContent: 'flex-end' }}>
            <button className="cr-btn-primary" onClick={addCampus} disabled={saving}>
              {saving ? <><span className="cr-spinner"></span> Adding…</> : 'Add Campus'}
            </button>
          </div>
        </div>
      </div>

      <div className="cr-users-list" style={{ marginTop: '1rem' }}>
        <div className="cr-users-list-header">
          <h3>Existing Campuses</h3>
          <span className="cr-hint" style={{ fontSize: '.8rem' }}>{list.length} total</span>
        </div>
        {loading ? <p style={{ fontSize: '0.85rem', color: '#6b7280', padding: '0.5rem 1rem' }}>Loading…</p> : list.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: '#9ca3af', fontStyle: 'italic', padding: '0.5rem 1rem' }}>No campuses yet.</p>
        ) : list.map(c => (
          <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 1rem', borderTop: '1px solid #f3f4f6', opacity: c.active ? 1 : 0.6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{c.name} <span style={{ fontWeight: 400, color: '#6b7280' }}>· {c.city}</span></div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', fontFamily: 'monospace' }}>{c.campus_tag}</div>
            </div>
            <span style={{ fontSize: '0.78rem', color: c.active ? '#15803d' : '#9ca3af' }}>{c.active ? 'Active' : 'Inactive'}</span>
            <button className="cr-act edit" onClick={() => toggleActive(c)}>{c.active ? 'Deactivate' : 'Activate'}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
function App() {
  /* ── auth ── */
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userRole, setUserRole] = useState('admin'); // 'admin' | 'ambassador'
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryPasswordConfirm, setRecoveryPasswordConfirm] = useState('');
  const [recoveryShow, setRecoveryShow] = useState(false);
  const [recoverySaving, setRecoverySaving] = useState(false);
  const [recoveryDone, setRecoveryDone] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUserRole(getUserRole(session?.user));
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setSession(session);
      } else {
        setSession(session);
        setUserRole(getUserRole(session?.user));
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUserRole('admin');
  };

  /* ── navigation ── */
  const [tab, setTab] = useState('donate');

  /* ── donation form state ── */
  const [donorStep, setDonorStep] = useState('search'); // 'search' | 'selected' | 'new'
  const [donorSearch, setDonorSearch] = useState('');
  const [donorResults, setDonorResults] = useState([]);
  const [donorSearching, setDonorSearching] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [donorForm, setDonorForm] = useState({ ...EMPTY_DONOR });
  const [dateAccepted, setDateAccepted] = useState(new Date().toISOString().split('T')[0]);
  const [donationItems, setDonationItems] = useState([{ ...EMPTY_ITEM, _key: Date.now() }]);
  const [imageFiles, setImageFiles] = useState({});       // { key: [File, File, ...] }
  const [imagePreviews, setImagePreviews] = useState({}); // { key: [dataUrl, dataUrl, ...] }
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const searchTimeout = useRef(null);

  /* ── inventory state ── */
  const [rawItems, setRawItems] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedItem, setExpandedItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  /* ── donors tab state ── */
  const [donors, setDonors] = useState([]);
  const [donorsLoading, setDonorsLoading] = useState(false);
  const [donorSearchQuery, setDonorSearchQuery] = useState('');
  const [expandedDonor, setExpandedDonor] = useState(null);
  const [donorDonations, setDonorDonations] = useState({});
  const [editingDonor, setEditingDonor] = useState(null);
  const [editDonorForm, setEditDonorForm] = useState({ ...EMPTY_DONOR });

  /* ── inline editing ── */
  const [editingItem, setEditingItem] = useState(null);
  const [editItemForm, setEditItemForm] = useState({ ...EMPTY_ITEM });

  /* ── shopify publish ── */
  const [statusFilter, setStatusFilter]   = useState('all'); // 'all' | 'in_storage' | 'listed' | 'sold'
  const [categoryFilter, setCategoryFilter] = useState('all'); // 'all' | 'clothing' | 'other'
  const [publishingItem, setPublishingItem] = useState(null);
  const [publishForm, setPublishForm] = useState({ price: '', title: '', compareAtPrice: '' });
  const [publishLoading, setPublishLoading] = useState(false);
  const [unlistingItem, setUnlistingItem] = useState(null);
  const [priceSuggestion, setPriceSuggestion] = useState(null);   // { suggested_price, price_range, rationale, floor_price }
  const [priceLoading, setPriceLoading] = useState(false);
  const [retailLookup, setRetailLookup] = useState(null);  // { loading, forItem, productName, results, error }
  const [compareAtSaving, setCompareAtSaving] = useState(null); // itemId currently being saved

  /* ── tote nudge emails ── */
  const [nudgeSending, setNudgeSending] = useState(false);
  const [nudgeResult, setNudgeResult] = useState(null);   // { type: 'success'|'error', text }

  // Waiver tracking
  const [donorWaivers, setDonorWaivers] = useState({}); // { donorId: [{ id, waiver_url, signed_at }, ...] }

  /* ── agreements sub-tab state ── */
  const [donorSubTab, setDonorSubTab]             = useState('donors');
  const [agreements, setAgreements]               = useState([]);
  const [agreementsLoading, setAgreementsLoading] = useState(false);

  /* ── payouts sub-tab state ── */
  const [payouts, setPayouts]                     = useState([]);
  const [payoutsLoading, setPayoutsLoading]       = useState(false);
  const [payoutFilter, setPayoutFilter]           = useState('unpaid'); // 'all' | 'unpaid' | 'paid'
  const [payoutSearch, setPayoutSearch]           = useState('');
  const [savingPayout, setSavingPayout]           = useState(null); // item id being saved

  /* ── users tab state (admin only) ── */
  const [ambassadors, setAmbassadors]             = useState([]);
  const [ambassadorsLoading, setAmbassadorsLoading] = useState(false);
  const [newAmbForm, setNewAmbForm]               = useState({ name: '', email: '', password: '' });
  const [creatingAmb, setCreatingAmb]             = useState(false);
  const [ambMessage, setAmbMessage]               = useState(null);
  const [showAmbPassword, setShowAmbPassword]     = useState(false);
  const [resetLinks, setResetLinks]               = useState({});
  const [setPasswordFor, setSetPasswordFor]       = useState(null); // userId of amb being set
  const [setPasswordVal, setSetPasswordVal]       = useState('');
  const [setPasswordShow, setSetPasswordShow]     = useState(false);
  const [setPasswordSaving, setSetPasswordSaving] = useState(false);

  /* ── ambassador portal state ── */
  const [ambTab, setAmbTab]                       = useState('totes');
  const [totes, setTotes]                         = useState([]);
  const [totesLoading, setTotesLoading]           = useState(false);
  const [expandedTote, setExpandedTote]           = useState(null);
  const [showNewTote, setShowNewTote]             = useState(false);
  const [newToteForm, setNewToteForm]             = useState({ donorId: '', pickupDate: new Date().toISOString().split('T')[0] });
  const [creatingTote, setCreatingTote]           = useState(false);
  const [addingToTote, setAddingToTote]           = useState(null);
  const [toteItemForm, setToteItemForm]           = useState({ itemDescription: '', storageLocation: '', category: 'Clothing', agreementType: '', metadata: {} });
  const [toteItemFiles, setToteItemFiles]         = useState([]);
  const [toteItemPreviews, setToteItemPreviews]   = useState([]);
  const [toteAiStatus, setToteAiStatus]           = useState('idle');
  const [bgRemovingTote, setBgRemovingTote]       = useState(null); // null | index
  const [bgRemoving, setBgRemoving]               = useState({});  // { itemKey: bool }
  const [savingToteItem, setSavingToteItem]       = useState(false);
  const [editingToteItem, setEditingToteItem]     = useState(null);
  const [myItems, setMyItems]                     = useState([]);
  const [myItemsLoading, setMyItemsLoading]       = useState(false);
  const [myCommissions, setMyCommissions]         = useState([]);
  const [myCommissionsLoading, setMyCommissionsLoading] = useState(false);

  /* ── tote requests state (ambassador tasks + admin view) ── */
  const [toteRequests, setToteRequests]           = useState([]);
  const [toteRequestsLoading, setToteRequestsLoading] = useState(false);
  const [finishedToteRequests, setFinishedToteRequests]           = useState([]);
  const [finishedToteRequestsLoading, setFinishedToteRequestsLoading] = useState(false);
  const [reassigningId, setReassigningId]         = useState(null);
  const [agreementSearch, setAgreementSearch]     = useState('');
  const [agreementTypeFilter, setAgreementTypeFilter] = useState('all');
  const [aiStatus, setAiStatus] = useState({}); // { itemKey: 'analyzing' | 'done' | 'error' }
  /* ── pickup scheduling state ── */
  const [pickupWindowInputs, setPickupWindowInputs]     = useState({}); // { req.id: 'text...' }
  const [sendingPickupSchedule, setSendingPickupSchedule] = useState(null); // req.id being scheduled
  const [itemTemplates, setItemTemplates]               = useState([]); // templates matching current subcategory
  const [saveAsTemplate, setSaveAsTemplate]             = useState(false); // checkbox on save form
  const [campuses, setCampuses]                         = useState([]); // active campuses for campus selector
  const [allCampuses, setAllCampuses]                   = useState([]); // every readable campus (admins also see inactive) — filter + card names
  const [campusFilter, setCampusFilter]                 = useState('all'); // 'all' | campus id | 'none'

  /* ════════════════════════════════════════════════
     DONOR SEARCH (for donation form)
     ════════════════════════════════════════════════ */
  const searchDonors = useCallback(async (query) => {
    if (!supabase || !query.trim()) { setDonorResults([]); return; }
    setDonorSearching(true);
    try {
      const q = `%${query.trim()}%`;
      const { data, error } = await supabase
        .from('donors')
        .select('*')
        .or(`donor_name.ilike.${q},donor_email.ilike.${q},phone_number.ilike.${q}`)
        .order('donor_name')
        .limit(8);
      if (error) throw error;
      setDonorResults(data || []);
    } catch (err) { console.error('Donor search error:', err); }
    finally { setDonorSearching(false); }
  }, []);

  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (donorSearch.trim().length >= 2) {
      searchTimeout.current = setTimeout(() => searchDonors(donorSearch), 300);
    } else { setDonorResults([]); }
    return () => { if (searchTimeout.current) clearTimeout(searchTimeout.current); };
  }, [donorSearch, searchDonors]);

  /* ════════════════════════════════════════════════
     ITEM TEMPLATES
     ════════════════════════════════════════════════ */
  const fetchItemTemplates = useCallback(async (category, subcategory) => {
    if (!supabase || !category) { setItemTemplates([]); return; }
    try {
      let q = supabase.from('item_templates').select('*').eq('category', category).order('created_at', { ascending: false });
      if (subcategory) q = q.eq('subcategory', subcategory);
      const { data, error } = await q;
      if (error) throw error;
      setItemTemplates(data || []);
    } catch (err) { console.error('fetchItemTemplates error:', err); setItemTemplates([]); }
  }, [supabase]);

  const applyItemTemplate = (template, setForm) => {
    setForm(p => ({
      ...p,
      itemDescription: template.description || p.itemDescription,
      metadata: {
        ...p.metadata,
        subcategory: template.subcategory || p.metadata.subcategory,
        dim_w: template.dim_w != null ? String(template.dim_w) : p.metadata.dim_w,
        dim_d: template.dim_d != null ? String(template.dim_d) : p.metadata.dim_d,
        dim_h: template.dim_h != null ? String(template.dim_h) : p.metadata.dim_h,
        weight_lbs: template.weight_lbs != null ? String(template.weight_lbs) : p.metadata.weight_lbs,
        color: template.color || p.metadata.color,
        material: template.material || p.metadata.material,
        style: template.style || p.metadata.style,
        // condition and storage_location intentionally excluded — user must set these fresh each time
      }
    }));
  };

  const saveItemTemplate = async (form) => {
    if (!supabase) return;
    try {
      const dimW = parseFloat(form.metadata.dim_w) || null;
      const dimD = parseFloat(form.metadata.dim_d) || null;
      const dimH = parseFloat(form.metadata.dim_h) || null;
      await supabase.from('item_templates').insert({
        category: form.category,
        subcategory: form.metadata.subcategory || null,
        description: form.itemDescription ? form.itemDescription.trim() || null : null,
        dim_w: dimW, dim_d: dimD, dim_h: dimH,
        weight_lbs: parseFloat(form.metadata.weight_lbs) || null,
        color: form.metadata.color || null,
        material: form.metadata.material || null,
        style: form.metadata.style || null,
        condition: form.metadata.condition || null,
        created_by: session?.user?.id,
        created_by_name: session?.user?.user_metadata?.full_name || session?.user?.email || null,
      });
    } catch (err) { console.error('saveItemTemplate error:', err); }
  };

  /* ════════════════════════════════════════════════
     INVENTORY FETCH (joined query)
     ════════════════════════════════════════════════ */
  const fetchItems = useCallback(async () => {
    if (!supabase) return;
    setListLoading(true);
    try {
      const { data, error } = await supabase
        .from('donation_items')
        .select(`*, item_images(id, image_url, display_order), donation:donations!inner(id, date_accepted, notes, tote_number, donor:donors!inner(id, donor_name, donor_email, address, phone_number, participation_status))`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRawItems(data || []);
    } catch (err) { console.error('Fetch error:', err); }
    finally { setListLoading(false); }
  }, []);

  useEffect(() => { if (tab === 'inventory') fetchItems(); }, [tab, fetchItems]);

  // Load campuses for the Add Item selector, the inventory campus filter and item cards.
  // Reload after sign-in: RLS lets admins read inactive campuses too; everyone else gets active only.
  const fetchCampuses = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('campuses').select('id, name, active').order('name');
    if (data) {
      setAllCampuses(data);
      setCampuses(data.filter(c => c.active));
    }
  }, [supabase]);
  useEffect(() => { fetchCampuses(); }, [fetchCampuses, session]);

  /* ── derived: filtered + sorted inventory view (client-side, no refetch per keystroke) ── */
  const items = useMemo(() => {
    let filtered = rawItems;

    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => (item.status || 'in_storage') === statusFilter);
    }

    if (campusFilter !== 'all') {
      filtered = filtered.filter(item =>
        campusFilter === 'none' ? !item.campus_id : item.campus_id === campusFilter
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(item =>
        categoryFilter === 'clothing'
          ? item.category === 'Clothing'
          : item.category !== 'Clothing'
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      filtered = filtered.filter(item =>
        item.item_description?.toLowerCase().includes(q) ||
        item.storage_location?.toLowerCase().includes(q) ||
        item.donation?.donor?.donor_name?.toLowerCase().includes(q) ||
        item.donation?.donor?.donor_email?.toLowerCase().includes(q)
      );
    }

    const sorted = [...filtered];
    if (sortField === 'donor_name') {
      sorted.sort((a, b) => {
        const aName = a.donation?.donor?.donor_name || '';
        const bName = b.donation?.donor?.donor_name || '';
        return sortDir === 'asc' ? aName.localeCompare(bName) : bName.localeCompare(aName);
      });
    } else if (sortField === 'date_accepted') {
      sorted.sort((a, b) => {
        const aD = a.donation?.date_accepted || '';
        const bD = b.donation?.date_accepted || '';
        return sortDir === 'asc' ? aD.localeCompare(bD) : bD.localeCompare(aD);
      });
    } else {
      sorted.sort((a, b) => {
        const aC = a.created_at || '';
        const bC = b.created_at || '';
        return sortDir === 'asc' ? aC.localeCompare(bC) : bC.localeCompare(aC);
      });
    }
    return sorted;
  }, [rawItems, searchQuery, statusFilter, categoryFilter, campusFilter, sortField, sortDir]);

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const uniqueDonors = new Set(rawItems.map(i => i.donation?.donor?.id).filter(Boolean));
    return {
      total: rawItems.length,
      thisMonth: rawItems.filter(i => i.donation?.date_accepted >= monthStart).length,
      donors: uniqueDonors.size,
      pendingNotify: rawItems.filter(i =>
        !i.notification_sent && daysSince(i.donation?.date_accepted) >= 30 && i.donation?.donor?.donor_email
      ).length,
      inStorage: rawItems.filter(i => (i.status || 'in_storage') === 'in_storage').length,
      listed: rawItems.filter(i => i.status === 'listed').length,
      sold: rawItems.filter(i => i.status === 'sold').length,
    };
  }, [rawItems]);

  /* ════════════════════════════════════════════════
     DONORS LIST FETCH
     ════════════════════════════════════════════════ */
  const fetchDonors = useCallback(async () => {
    if (!supabase) return;
    setDonorsLoading(true);
    try {
      const { data, error } = await supabase
        .from('donors')
        .select(`*, donations(id, date_accepted, donation_items(id)), donor_waivers(id, waiver_url, signed_at)`)
        .order('created_at', { ascending: false });
      if (error) throw error;

      let filtered = data || [];

      // Build waiver lookup from the joined data
      const waiverMap = {};
      filtered.forEach(d => {
        if (d.donor_waivers && d.donor_waivers.length > 0) {
          waiverMap[d.id] = d.donor_waivers;
        }
      });
      setDonorWaivers(prev => ({ ...prev, ...waiverMap }));

      if (donorSearchQuery.trim()) {
        const q = donorSearchQuery.trim().toLowerCase();
        filtered = filtered.filter(d =>
          d.donor_name?.toLowerCase().includes(q) ||
          d.donor_email?.toLowerCase().includes(q) ||
          d.phone_number?.includes(q)
        );
      }
      setDonors(filtered);
    } catch (err) { console.error('Fetch donors error:', err); }
    finally { setDonorsLoading(false); }
  }, [donorSearchQuery]);

  useEffect(() => { if (tab === 'donors') fetchDonors(); }, [tab, fetchDonors]);

  /* ── fetch participation agreements ── */
  const fetchAgreements = useCallback(async () => {
    if (!supabase) return;
    setAgreementsLoading(true);
    try {
      const { data, error } = await supabase
        .from('participation_agreements')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (error) throw error;
      setAgreements(data || []);
    } catch (err) { console.error('Fetch agreements error:', err); }
    finally { setAgreementsLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'donors' && donorSubTab === 'agreements') fetchAgreements();
  }, [tab, donorSubTab, fetchAgreements]);

  /* ── fetch payouts (sold consignment items with donor + venmo) ── */
  const fetchPayouts = useCallback(async () => {
    if (!supabase) return;
    setPayoutsLoading(true);
    try {
      // Fetch all sold items
      const { data: soldItems, error: itemsErr } = await supabase
        .from('donation_items')
        .select(`
          id, item_description, shopify_payout, payout_percentage,
          payout_paid, payout_paid_date, payout_override, sold_at, buyer_name,
          agreement_type, price,
          donation:donations(
            donor:donors(id, donor_name, donor_email)
          )
        `)
        .eq('status', 'sold')
        .order('sold_at', { ascending: false });
      if (itemsErr) throw itemsErr;

      // Fetch all participation agreements to get Venmo handles
      const { data: agmts } = await supabase
        .from('participation_agreements')
        .select('first_name, last_name, email, venmo_handle');

      // Build a Venmo lookup by email and name
      const venmoByEmail = {};
      const venmoByName  = {};
      (agmts || []).forEach(a => {
        const name = `${a.first_name} ${a.last_name}`.toLowerCase().trim();
        if (a.email)        venmoByEmail[a.email.toLowerCase()] = a.venmo_handle;
        if (name)           venmoByName[name]                   = a.venmo_handle;
      });

      // Attach Venmo to each sold item
      const enriched = (soldItems || []).map(item => {
        const donor = item.donation?.donor;
        const email = donor?.donor_email?.toLowerCase();
        const name  = donor?.donor_name?.toLowerCase().trim();
        const venmo = (email && venmoByEmail[email]) || (name && venmoByName[name]) || null;
        return { ...item, venmo_handle: venmo };
      });

      setPayouts(enriched);
    } catch (err) { console.error('Fetch payouts error:', err); }
    finally { setPayoutsLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'donors' && donorSubTab === 'payouts') fetchPayouts();
  }, [tab, donorSubTab, fetchPayouts]);

  /* ── ambassador portal: fetch totes + donors on mount ── */
  useEffect(() => {
    if ((userRole === 'ambassador' || userRole === 'admin') && session) {
      fetchTotes();
      fetchDonors();
    }
  }, [userRole, session]);

  /* ── ambassador portal: fetch my items / commissions when tab switches ── */
  useEffect(() => {
    if (userRole === 'ambassador' && ambTab === 'my-items') fetchMyItems();
    if (userRole === 'ambassador' && ambTab === 'commissions') fetchMyCommissions();
  }, [userRole, ambTab]);

  /* ── tote requests: fetch when tasks tab opens (also totes tab, so donor filter works) ── */
  useEffect(() => {
    if (userRole === 'ambassador' && (ambTab === 'tasks' || ambTab === 'totes')) fetchToteRequests();
    if (userRole === 'ambassador' && ambTab === 'finished') fetchFinishedToteRequests();
  }, [userRole, ambTab]);

  useEffect(() => {
    if (userRole === 'admin' && tab === 'users') { fetchAmbassadors(); fetchToteRequests(); }
  }, [userRole, tab]);

  /* ── save payout changes (percentage, paid status, paid date) ── */
  const savePayoutRecord = async (itemId, updates) => {
    if (!supabase) return;
    setSavingPayout(itemId);
    try {
      const { error } = await supabase
        .from('donation_items')
        .update(updates)
        .eq('id', itemId);
      if (error) throw error;
      setPayouts(prev => prev.map(p => p.id === itemId ? { ...p, ...updates } : p));
      // Email 6: notify consignor when payout is marked paid
      if (updates.payout_paid === true) {
        supabase.functions.invoke('notify-payout-sent', { body: { itemId } })
          .catch(err => console.error('Payout notification email failed:', err));
      }
    } catch (err) { console.error('Save payout error:', err); }
    finally { setSavingPayout(null); }
  };

  const exportPayoutsCSV = () => {
    const headers = ['Agreement Type','Donor Name','Email','Venmo Handle','Item Description','Sold Date','Buyer','Sale Amount','Consignor %','Calculated Payout','Override Payout','Effective Payout','Paid','Paid Date'];
    const rows = payouts.map(p => {
      const donor = p.donation?.donor;
      const isDonation = p.agreement_type === 'donation';
      const saleAmt = parseFloat(p.shopify_payout || p.price || 0);
      const pct = parseFloat(p.payout_percentage || 20);
      const calculated = isDonation ? 'N/A' : (saleAmt * pct / 100).toFixed(2);
      const override = isDonation ? 'N/A' : (p.payout_override != null ? parseFloat(p.payout_override).toFixed(2) : '');
      const effective = isDonation ? 'N/A' : (p.payout_override != null ? parseFloat(p.payout_override).toFixed(2) : (saleAmt * pct / 100).toFixed(2));
      const agreementLabel = isDonation ? 'Donation' : 'Consignment';
      return [agreementLabel,donor?.donor_name||'',donor?.donor_email||'',p.venmo_handle||'',p.item_description||'',p.sold_at?p.sold_at.split('T')[0]:'',p.buyer_name||'',saleAmt.toFixed(2),isDonation?'N/A':pct+'%',calculated,override,effective,p.payout_paid?'Yes':'No',p.payout_paid_date||''].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',');
    });
    const csv = [headers.join(','),...rows].join('\n');
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href=url; a.download=`campus-reclaimed-payouts-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  /* ════════════════════════════════════════════════
     ADMIN — AMBASSADOR USER MANAGEMENT
     ════════════════════════════════════════════════ */
  const fetchAmbassadors = async () => {
    if (!supabase) return;
    setAmbassadorsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: { action: 'list' },
      });
      if (error) throw error;
      setAmbassadors(data.ambassadors || []);
    } catch (err) { console.error('Fetch ambassadors error:', err); }
    finally { setAmbassadorsLoading(false); }
  };

  const createAmbassador = async () => {
    if (!newAmbForm.name || !newAmbForm.email || !newAmbForm.password) {
      setAmbMessage({ type: 'error', text: 'Name, email and password are all required.' });
      return;
    }
    setCreatingAmb(true);
    setAmbMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: { action: 'create', ...newAmbForm },
      });
      if (error) throw error;
      setAmbMessage({ type: 'success', text: `Ambassador ${newAmbForm.email} created.` });
      setNewAmbForm({ name: '', email: '', password: '' });
      fetchAmbassadors();
    } catch (err) {
      setAmbMessage({ type: 'error', text: err.message || 'Failed to create ambassador.' });
    } finally { setCreatingAmb(false); }
  };

  const removeAmbassador = async (userId, email) => {
    if (!window.confirm(`Remove ambassador ${email}? This cannot be undone.`)) return;
    try {
      const { error } = await supabase.functions.invoke('manage-users', {
        body: { action: 'remove', userId },
      });
      if (error) throw error;
      setAmbassadors(prev => prev.filter(a => a.id !== userId));
    } catch (err) { console.error('Remove ambassador error:', err); }
  };

  const resetAmbassadorPassword = async (userId, email) => {
    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: { action: 'reset_password', userId, email },
      });
      if (error) throw error;
      setResetLinks(prev => ({ ...prev, [userId]: data.reset_link }));
    } catch (err) { console.error('Reset password error:', err); }
  };

  const setAmbassadorPassword = async (userId) => {
    if (!setPasswordVal || setPasswordVal.length < 8) return;
    setSetPasswordSaving(true);
    try {
      const { error } = await supabase.functions.invoke('manage-users', {
        body: { action: 'set_password', userId, password: setPasswordVal },
      });
      if (error) throw error;
      setSetPasswordFor(null);
      setSetPasswordVal('');
      setSetPasswordShow(false);
      alert('Password updated successfully.');
    } catch (err) {
      console.error('Set password error:', err);
      alert('Failed to set password: ' + (err.message || err));
    } finally { setSetPasswordSaving(false); }
  };

  /* ════════════════════════════════════════════════
     AMBASSADOR PORTAL — TOTES & ITEMS
     ════════════════════════════════════════════════ */
  const fetchTotes = async () => {
    if (!supabase) return;
    setTotesLoading(true);
    try {
      let totesQuery = supabase
        .from('totes')
        .select(`*, donor:donors(id, donor_name, donor_email, phone_number),
                 items:donation_items(id, sku, item_description, metadata, status, storage_location, item_images(id, image_url, display_order))`);
      // Ambassadors only see totes they created
      if (userRole === 'ambassador' && session) {
        totesQuery = totesQuery.eq('created_by', session.user.id);
      }
      const { data, error } = await totesQuery.order('created_at', { ascending: false });
      if (error) throw error;
      // Sort: most recently requested first
      const sorted = (data || []).slice().sort((a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
      );
      setTotes(sorted);
    } catch (err) { console.error('Fetch totes error:', err); }
    finally { setTotesLoading(false); }
  };

  const fetchMyItems = async () => {
    if (!supabase || !session) return;
    setMyItemsLoading(true);
    try {
      const { data, error } = await supabase
        .from('donation_items')
        .select(`*, tote:totes(tote_label, donor:donors(donor_name))`)
        .eq('uploaded_by', session.user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setMyItems(data || []);
    } catch (err) { console.error('Fetch my items error:', err); }
    finally { setMyItemsLoading(false); }
  };

  const fetchMyCommissions = async () => {
    if (!supabase || !session) return;
    setMyCommissionsLoading(true);
    try {
      const { data, error } = await supabase
        .from('donation_items')
        .select('id, sku, item_description, shopify_payout, ambassador_commission, ambassador_commission_paid, ambassador_commission_paid_date, sold_at, status')
        .eq('uploaded_by', session.user.id)
        .not('ambassador_commission', 'is', null)
        .order('sold_at', { ascending: false });
      if (error) throw error;
      setMyCommissions(data || []);
    } catch (err) { console.error('Fetch my commissions error:', err); }
    finally { setMyCommissionsLoading(false); }
  };

  const createTote = async () => {
    if (!newToteForm.donorId || !newToteForm.pickupDate) return;
    setCreatingTote(true);
    try {
      const { data, error } = await supabase
        .from('totes')
        .insert({ donor_id: newToteForm.donorId, pickup_date: newToteForm.pickupDate, created_by: session?.user?.id })
        .select(`*, donor:donors(donor_name)`)
        .single();
      if (error) throw error;
      setTotes(prev => [{ ...data, items: [] }, ...prev]);
      setShowNewTote(false);
      setNewToteForm({ donorId: '', pickupDate: new Date().toISOString().split('T')[0] });
      setExpandedTote(data.id);
    } catch (err) { console.error('Create tote error:', err); }
    finally { setCreatingTote(false); }
  };

  const analyzeToteItemImage = async (file) => {
    setToteAiStatus('analyzing');
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise(resolve => { reader.onloadend = () => resolve(reader.result); reader.readAsDataURL(file); });
      const base64 = String(dataUrl).split(',')[1];
      const mediaType = String(dataUrl).split(';')[0].split(':')[1] || 'image/jpeg';
      const { data, error } = await supabase.functions.invoke('analyze-item', { body: { base64, mediaType } });
      if (error) throw error;
      setToteItemForm(prev => ({
        ...prev,
        itemDescription: prev.itemDescription.trim() || data.description || prev.itemDescription,
        category: data.category || prev.category,
        metadata: { ...prev.metadata, ...(data.metadata || {}) },
      }));
      setToteAiStatus('done');
    } catch (err) {
      console.error('Tote AI error:', err);
      setToteAiStatus('error');
    }
  };

  const handleToteItemPhoto = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const existing = toteItemFiles;
    const remaining = 5 - existing.length;
    if (remaining <= 0) { setMessage({ type: 'error', text: 'Maximum 5 photos per item.' }); return; }
    const toAdd = files.slice(0, remaining);
    const isFirst = existing.length === 0;
    setToteItemFiles(prev => [...prev, ...toAdd]);
    toAdd.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setToteItemPreviews(prev => [...prev, String(reader.result)]);
        if (isFirst && idx === 0) analyzeToteItemImage(file);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const saveToteItem = async (toteId) => {
    if (!toteItemForm.itemDescription.trim()) return;
    if (!toteItemForm.agreementType) return;
    setSavingToteItem(true);
    try {
      // Get next SKU via RPC — pass category so the right prefix is used
      const itemCategory = toteItemForm.category || 'Clothing';
      const { data: skuData, error: skuErr } = await supabase.rpc('generate_next_sku', { category: itemCategory });
      if (skuErr) throw skuErr;
      const sku = skuData;

      // Get the tote's donation_id (or create a donation for this tote if needed)
      const tote = totes.find(t => t.id === toteId);
      if (!tote) throw new Error('Tote not found');

      // Find or create a donation record for this tote's donor + pickup date
      let donationId;
      const { data: existingDonation } = await supabase
        .from('donations')
        .select('id')
        .eq('donor_id', tote.donor_id)
        .eq('date_accepted', tote.pickup_date)
        .maybeSingle();

      if (existingDonation) {
        donationId = existingDonation.id;
      } else {
        const { data: newDonation, error: donErr } = await supabase
          .from('donations')
          .insert({ donor_id: tote.donor_id, date_accepted: tote.pickup_date })
          .select('id').single();
        if (donErr) throw donErr;
        donationId = newDonation.id;
      }

      // Upload all photos
      const imageUrls = [];
      for (let idx = 0; idx < toteItemFiles.length; idx++) {
        const file = toteItemFiles[idx];
        const ext  = file.name.split('.').pop();
        const path = `${tote.donor_id}/${toteId}/${sku}-${idx}.${ext}`;
        const { error: upErr } = await supabase.storage.from('inventory').upload(path, file);
        if (!upErr) {
          const { data: urlData } = supabase.storage.from('inventory').getPublicUrl(path);
          imageUrls.push(urlData.publicUrl);
        }
      }
      const primaryImageUrl = imageUrls.length > 0 ? imageUrls[0] : null;

      // Insert item
      const { data: newItem, error: itemErr } = await supabase
        .from('donation_items')
        .insert({
          donation_id: donationId,
          tote_id: toteId,
          sku,
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          agreement_type: toteItemForm.agreementType || 'donation',
          storage_location: toteItemForm.storageLocation.trim() || 'Tote Intake',
          metadata: (() => {
            const meta = { ...toteItemForm.metadata };
            if (meta.dim_w || meta.dim_d || meta.dim_h) {
              const parts = [[meta.dim_w, 'W'], [meta.dim_d, 'D'], [meta.dim_h, 'H']].map(([v, l]) => v ? `${v}" ${l}` : `?" ${l}`);
              meta.dimensions = parts.join(' x ');
            }
            return meta;
          })(),
          item_image_url: primaryImageUrl,
          uploaded_by: session?.user?.id,
          status: 'in_storage',
        })
        .select('id, sku, item_description, metadata, status')
        .single();
      if (itemErr) throw itemErr;

      // Insert into item_images table
      if (imageUrls.length > 0) {
        const imageRows = imageUrls.map((url, i) => ({ item_id: newItem.id, image_url: url, display_order: i }));
        await supabase.from('item_images').insert(imageRows);
      }
      autoFillRetailPrice(newItem.id);

      // Save as template if checked
      if (saveAsTemplate) {
        const meta = { ...toteItemForm.metadata };
        if (meta.dim_w || meta.dim_d || meta.dim_h) {
          meta.dimensions = [[meta.dim_w, 'W'], [meta.dim_d, 'D'], [meta.dim_h, 'H']].map(([v, l]) => v ? `${v}" ${l}` : `?" ${l}`).join(' x ');
        }
        await saveItemTemplate({ ...toteItemForm, metadata: meta });
        setSaveAsTemplate(false);
      }

      // Update totes state
      setTotes(prev => prev.map(t => t.id === toteId
        ? { ...t, items: [...(t.items || []), newItem] }
        : t
      ));

      // Reset form
      setToteItemForm({ itemDescription: '', storageLocation: '', category: 'Clothing', agreementType: '', metadata: {} });
      setToteItemFiles([]);
      setToteItemPreviews([]);
      setToteAiStatus('idle');
      setItemTemplates([]);
      setAddingToTote(null);
    } catch (err) { console.error('Save tote item error:', err); }
    finally { setSavingToteItem(false); }
  };

  const deleteToteItem = async (itemId, toteId) => {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    try {
      await supabase.from('item_images').delete().eq('item_id', itemId);
      const { error } = await supabase.from('donation_items').delete().eq('id', itemId);
      if (error) throw error;
      setTotes(prev => prev.map(t => t.id === toteId
        ? { ...t, items: (t.items || []).filter(i => i.id !== itemId) }
        : t
      ));
    } catch (err) { console.error('Delete tote item error:', err); alert('Failed to delete item.'); }
  };

  const updateToteItem = async (toteId) => {
    if (!toteItemForm.itemDescription.trim()) return;
    if (!toteItemForm.agreementType) return;
    setSavingToteItem(true);
    try {
      const { error } = await supabase
        .from('donation_items')
        .update({
          item_description: toteItemForm.itemDescription.trim(),
          category: toteItemForm.category || 'Clothing',
          agreement_type: toteItemForm.agreementType,
          storage_location: toteItemForm.storageLocation.trim() || 'Tote Intake',
          metadata: toteItemForm.metadata,
        })
        .eq('id', editingToteItem.id);
      if (error) throw error;
      setTotes(prev => prev.map(t => t.id === toteId
        ? { ...t, items: (t.items || []).map(i => i.id === editingToteItem.id
            ? { ...i, item_description: toteItemForm.itemDescription.trim(), category: toteItemForm.category || 'Clothing', agreement_type: toteItemForm.agreementType, storage_location: toteItemForm.storageLocation.trim() || 'Tote Intake', metadata: toteItemForm.metadata }
            : i)
          }
        : t
      ));
      setEditingToteItem(null);
      setAddingToTote(null);
      setToteItemForm({ itemDescription: '', storageLocation: '', category: 'Clothing', agreementType: '', metadata: {} });
      setToteItemFiles([]);
      setToteItemPreviews([]);
      setToteAiStatus('idle');
    } catch (err) { console.error('Update tote item error:', err); alert('Failed to update item.'); }
    finally { setSavingToteItem(false); }
  };

  /* ════════════════════════════════════════════════
     TOTE REQUESTS — fetch, status update, reassign
     ════════════════════════════════════════════════ */
  const fetchToteRequests = async () => {
    if (!supabase) return;
    setToteRequestsLoading(true);
    try {
      let query = supabase
        .from('tote_requests')
        .select(`*, ambassador:ambassador_profiles(id, full_name, email)`)
        .not('status', 'in', '("complete","cancelled")')
        .order('requested_at', { ascending: false });

      // Ambassadors only see their own requests
      if (userRole === 'ambassador' && session) {
        query = query.eq('assigned_to', session.user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      setToteRequests(data || []);
    } catch (err) { console.error('Fetch tote requests error:', err); }
    finally { setToteRequestsLoading(false); }
  };

  const fetchFinishedToteRequests = async () => {
    if (!supabase || !session) return;
    setFinishedToteRequestsLoading(true);
    try {
      const { data, error } = await supabase
        .from('tote_requests')
        .select('id, student_name, student_email, donor_id, status, requested_at, tote_delivered_at, tote_picked_up_at, notes')
        .in('status', ['complete', 'cancelled'])
        .eq('assigned_to', session.user.id)
        .order('requested_at', { ascending: false });
      if (error) throw error;
      setFinishedToteRequests(data || []);
    } catch (err) { console.error('Fetch finished tote requests error:', err); }
    finally { setFinishedToteRequestsLoading(false); }
  };

  const updateToteRequestStatus = async (id, status, extraFields = {}) => {
    if (!supabase) return;
    try {
      const updates = { status, ...extraFields };
      if (status === 'tote_out')       updates.tote_delivered_at = new Date().toISOString();
      if (status === 'tote_picked_up') updates.tote_picked_up_at = new Date().toISOString();

      const { error } = await supabase.from('tote_requests').update(updates).eq('id', id);
      if (error) throw error;
      setToteRequests(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r)
        .filter(r => !['complete','cancelled'].includes(r.status)));

      // When ambassador marks tote as delivered, send Email 2 (delivery reminder)
      if (status === 'tote_out') {
        const req = toteRequests.find(r => r.id === id);
        if (req) {
          await supabase.functions.invoke('tote-request', {
            body: { action: 'send_delivery_reminder', email: req.student_email, name: req.student_name }
          });
        }
      }
      // When ambassador marks tote as picked up, send Email 5 or 6 (donation vs consignment)
      if (status === 'tote_picked_up') {
        await supabase.functions.invoke('tote-request', {
          body: { action: 'send_pickup_confirmation', tote_request_id: id }
        });
      }
    } catch (err) { console.error('Update tote request error:', err); }
  };

  const sendPickupSchedule = async (req) => {
    const window = (pickupWindowInputs[req.id] || '').trim();
    if (!window) return;
    setSendingPickupSchedule(req.id);
    try {
      const { error } = await supabase.functions.invoke('tote-request', {
        body: { action: 'send_pickup_schedule', tote_request_id: req.id, pickup_window: window }
      });
      if (error) throw error;
      // pickup_window + pickup_scheduled_at are saved by the edge function; mirror locally
      setToteRequests(prev => prev.map(r => r.id === req.id
        ? { ...r, pickup_window: window, pickup_scheduled_at: new Date().toISOString() }
        : r
      ));
      setPickupWindowInputs(prev => ({ ...prev, [req.id]: '' }));
    } catch (err) { console.error('Send pickup schedule error:', err); }
    finally { setSendingPickupSchedule(null); }
  };

  const reassignToteRequest = async (id, ambassadorId) => {
    if (!supabase) return;
    setReassigningId(id);
    try {
      const { error } = await supabase.from('tote_requests').update({ assigned_to: ambassadorId }).eq('id', id);
      if (error) throw error;
      const amb = ambassadors.find(a => a.id === ambassadorId);
      setToteRequests(prev => prev.map(r => r.id === id
        ? { ...r, assigned_to: ambassadorId, ambassador: amb }
        : r
      ));
    } catch (err) { console.error('Reassign error:', err); }
    finally { setReassigningId(null); }
  };

  // Helper: compute SLA status for color coding
  const getSlaStatus = (request) => {
    const now = Date.now();
    if (request.status === 'pending') {
      const age = now - new Date(request.requested_at).getTime();
      if (age > 48 * 3600 * 1000)  return 'overdue';
      if (age > 36 * 3600 * 1000)  return 'warning';
      return 'ok';
    }
    if (request.status === 'tote_out' && request.tote_delivered_at) {
      const age = now - new Date(request.tote_delivered_at).getTime();
      if (age > 72 * 3600 * 1000)  return 'overdue';
      if (age > 48 * 3600 * 1000)  return 'warning';
      return 'ok';
    }
    return 'ok';
  };
  const fetchDonorDonations = async (donorId) => {
    if (!supabase || donorDonations[donorId]) return;
    try {
      const { data, error } = await supabase
        .from('donations')
        .select(`*, donation_items(*)`)
        .eq('donor_id', donorId)
        .order('date_accepted', { ascending: false });
      if (error) throw error;
      setDonorDonations(prev => ({ ...prev, [donorId]: data || [] }));
    } catch (err) { console.error('Fetch donor donations error:', err); }
  };

  /* ════════════════════════════════════════════════
     DONATION FORM HANDLERS
     ════════════════════════════════════════════════ */
  const handleDonorFormChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phoneNumber') setDonorForm(prev => ({ ...prev, phoneNumber: formatPhone(value) }));
    else setDonorForm(prev => ({ ...prev, [name]: value }));
  };

  const selectExistingDonor = (donor) => {
    setSelectedDonor(donor);
    setDonorStep('selected');
    setDonorSearch('');
    setDonorResults([]);
  };

  const startNewDonor = () => {
    setDonorStep('new');
    setDonorForm({ ...EMPTY_DONOR, donorName: donorSearch.trim() });
    setDonorResults([]);
  };

  const changeDonor = () => {
    setSelectedDonor(null);
    setDonorStep('search');
    setDonorSearch('');
    setDonorForm({ ...EMPTY_DONOR });
  };

  const handleItemChange = (key, field, value) => {
    setDonationItems(prev => prev.map(item =>
      item._key === key ? { ...item, [field]: value } : item
    ));
  };

  const handleMetaChange = (key, field, value) => {
    setDonationItems(prev => prev.map(item =>
      item._key === key ? { ...item, metadata: { ...item.metadata, [field]: value } } : item
    ));
  };

  /* ════════════════════════════════════════════════
     AI IMAGE ANALYSIS
     ════════════════════════════════════════════════ */
  // ── Background removal (imgly, runs in-browser, no API key) ──────────────
  const removeBackgroundToWhite = async (file) => {
    const { removeBackground } = await import('@imgly/background-removal');
    const transparentBlob = await removeBackground(file);

    // Composite the transparent PNG onto a white canvas
    const img = new Image();
    const tempUrl = URL.createObjectURL(transparentBlob);
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = tempUrl; });
    URL.revokeObjectURL(tempUrl);

    const canvas = document.createElement('canvas');
    canvas.width  = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    return new Promise((resolve) => {
      canvas.toBlob(blob => resolve(new File([blob], 'bg-removed.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92);
    });
  };

  const analyzeItemImage = async (itemKey, dataUrl) => {
    setAiStatus(prev => ({ ...prev, [itemKey]: 'analyzing' }));
    try {
      const base64 = dataUrl.split(',')[1];
      const mediaType = dataUrl.split(';')[0].split(':')[1] || 'image/jpeg';
      const { data, error } = await supabase.functions.invoke('analyze-item', {
        body: { base64, mediaType }
      });
      if (error) throw error;
      setDonationItems(prev => prev.map(item => {
        if (item._key !== itemKey) return item;
        return {
          ...item,
          // Staff-entered values always win over AI suggestions
          category: item.category || data.category,
          itemDescription: item.itemDescription.trim() || data.description || item.itemDescription,
          metadata: { ...(data.metadata || {}), ...item.metadata },
        };
      }));
      setAiStatus(prev => ({ ...prev, [itemKey]: 'done' }));
    } catch (err) {
      console.error('AI analysis error:', err);
      setAiStatus(prev => ({ ...prev, [itemKey]: 'error' }));
    }
  };

  const addItem = () => {
    setDonationItems(prev => [...prev, { ...EMPTY_ITEM, _key: Date.now() }]);
  };

  const removeItem = (key) => {
    if (donationItems.length <= 1) return;
    setDonationItems(prev => prev.filter(item => item._key !== key));
    setImageFiles(prev => { const n = { ...prev }; delete n[key]; return n; });
    setImagePreviews(prev => { const n = { ...prev }; delete n[key]; return n; });
  };

  const handleItemImage = (key, e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const existing = imageFiles[key] || [];
    const remaining = 5 - existing.length;
    if (remaining <= 0) { setMessage({ type: 'error', text: 'Maximum 5 photos per item.' }); return; }
    const toAdd = files.slice(0, remaining);
    for (const file of toAdd) {
      if (file.size > 10 * 1024 * 1024) { setMessage({ type: 'error', text: 'Each image must be under 10 MB.' }); return; }
    }
    setImageFiles(prev => ({ ...prev, [key]: [...(prev[key] || []), ...toAdd] }));
    const isFirstPhoto = existing.length === 0;
    toAdd.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => ({ ...prev, [key]: [...(prev[key] || []), reader.result] }));
        if (isFirstPhoto && idx === 0) analyzeItemImage(key, reader.result);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeItemImage = (key, index) => {
    setImageFiles(prev => {
      const arr = [...(prev[key] || [])];
      arr.splice(index, 1);
      return { ...prev, [key]: arr };
    });
    setImagePreviews(prev => {
      const arr = [...(prev[key] || [])];
      arr.splice(index, 1);
      return { ...prev, [key]: arr };
    });
  };

  const resetDonationForm = () => {
    setDonorStep('search');
    setDonorSearch('');
    setDonorResults([]);
    setSelectedDonor(null);
    setDonorForm({ ...EMPTY_DONOR });
    setDateAccepted(new Date().toISOString().split('T')[0]);
    setDonationItems([{ ...EMPTY_ITEM, _key: Date.now() }]);
    setImageFiles({});
    setImagePreviews({});
    setMessage({ type: '', text: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) { setMessage({ type: 'error', text: 'Supabase is not configured.' }); return; }

    const validItems = donationItems.filter(i => i.itemDescription.trim() && i.storageLocation.trim());
    if (validItems.length === 0) {
      setMessage({ type: 'error', text: 'Please add at least one item with a description and storage location.' });
      return;
    }
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      let donorId;
      if (selectedDonor) {
        donorId = selectedDonor.id;
      } else {
        // Check for an existing donor before creating a duplicate.
        // Email is the primary key when provided (case-insensitive);
        // otherwise fall back to name + phone.
        const trimName = donorForm.donorName.trim();
        const trimEmail = donorForm.donorEmail.trim() || null;
        const trimPhone = donorForm.phoneNumber.trim();

        let existingDonors = null;
        if (trimEmail) {
          const { data } = await supabase
            .from('donors').select('id')
            .ilike('donor_email', trimEmail)
            .limit(1);
          existingDonors = data;
        }
        if (!existingDonors || existingDonors.length === 0) {
          let nameQuery = supabase.from('donors').select('id').ilike('donor_name', trimName);
          if (trimPhone) nameQuery = nameQuery.eq('phone_number', trimPhone);
          else nameQuery = nameQuery.is('phone_number', null);
          const { data } = await nameQuery.limit(1);
          existingDonors = data;
        }

        if (existingDonors && existingDonors.length > 0) {
          donorId = existingDonors[0].id;
          // Matched an existing donor: keep their record current with the
          // address/phone just entered, instead of silently discarding them.
          const contactUpdates = {};
          if (donorForm.address.trim()) contactUpdates.address = donorForm.address.trim();
          if (trimPhone) contactUpdates.phone_number = trimPhone;
          if (Object.keys(contactUpdates).length > 0) {
            const { error: contactErr } = await supabase.from('donors').update(contactUpdates).eq('id', donorId);
            if (contactErr) console.warn('Could not update donor contact info:', contactErr.message);
          }
        } else {
          const { data: newDonor, error: donorError } = await supabase
            .from('donors')
            .insert([{
              donor_name: trimName,
              donor_email: trimEmail,
              address: donorForm.address.trim(),
              phone_number: trimPhone,
            }])
            .select().single();
          if (donorError) throw donorError;
          donorId = newDonor.id;
        }
      }

      const { data: donation, error: donError } = await supabase
        .from('donations')
        .insert([{ donor_id: donorId, date_accepted: dateAccepted }])
        .select().single();
      if (donError) throw donError;

      for (const item of validItems) {
        // Upload all images (up to 5) for this item
        const imageUrls = [];
        const files = imageFiles[item._key] || [];
        for (const file of files) {
          const fileExt = file.name.split('.').pop();
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
          const filePath = `inventory-images/${fileName}`;
          const { error: uploadError } = await supabase.storage.from('inventory').upload(filePath, file);
          if (uploadError) throw uploadError;
          const { data: urlData } = supabase.storage.from('inventory').getPublicUrl(filePath);
          imageUrls.push(urlData.publicUrl);
        }
        // Set item_image_url to first image for backward compat / card thumbnail
        const primaryImageUrl = imageUrls.length > 0 ? imageUrls[0] : null;
        const { data: insertedItem, error: itemError } = await supabase
          .from('donation_items')
          .insert([{
            donation_id: donation.id,
            item_description: item.itemDescription.trim(),
            storage_location: item.storageLocation.trim(),
            item_image_url: primaryImageUrl,
            category: item.category || null,
            metadata: (() => {
              const itemMeta = { ...(item.metadata || {}) };
              if (itemMeta.dim_w || itemMeta.dim_d || itemMeta.dim_h) {
                const parts = [[itemMeta.dim_w, 'W'], [itemMeta.dim_d, 'D'], [itemMeta.dim_h, 'H']].map(([v, l]) => v ? `${v}" ${l}` : `?" ${l}`);
                itemMeta.dimensions = parts.join(' x ');
              }
              return Object.keys(itemMeta).length > 0 ? itemMeta : null;
            })(),
            agreement_type: item.agreementType || null,
            campus_id: item.campusId || (campuses.length === 1 ? campuses[0].id : null),
            uploaded_by: session?.user?.id || null,
          }])
          .select('id').single();
        if (itemError) throw itemError;
        // Insert into item_images table
        if (imageUrls.length > 0) {
          const imageRows = imageUrls.map((url, i) => ({ item_id: insertedItem.id, image_url: url, display_order: i }));
          const { error: imgError } = await supabase.from('item_images').insert(imageRows);
          if (imgError) console.error('Image insert error:', imgError);
        }
        autoFillRetailPrice(insertedItem.id);
        // Save as template if checked
        if (saveAsTemplate && item.category) {
          const itemMeta = { ...(item.metadata || {}) };
          if (itemMeta.dim_w || itemMeta.dim_d || itemMeta.dim_h) {
            itemMeta.dimensions = [[itemMeta.dim_w, 'W'], [itemMeta.dim_d, 'D'], [itemMeta.dim_h, 'H']].map(([v, l]) => v ? `${v}" ${l}` : `?" ${l}`).join(' x ');
          }
          await saveItemTemplate({ ...item, metadata: itemMeta });
        }
      }
      if (saveAsTemplate) setSaveAsTemplate(false);

      const count = validItems.length;
      setMessage({ type: 'success', text: `Donation recorded! ${count} item${count > 1 ? 's' : ''} added to inventory.` });
      resetDonationForm();
    } catch (error) {
      console.error('Submit error:', error);
      setMessage({ type: 'error', text: `Error: ${error.message}` });
    } finally { setLoading(false); }
  };

  /* ════════════════════════════════════════════════
     INVENTORY ACTIONS
     ════════════════════════════════════════════════ */
  const handleDeleteItem = async (id) => {
    if (!supabase) return;
    try {
      const { error } = await supabase.from('donation_items').delete().eq('id', id);
      if (error) throw error;
      setDeleteConfirm(null);
      fetchItems();
    } catch (err) { console.error('Delete error:', err); }
  };

  const startEditItem = (item) => {
    setEditingItem(item.id);
    setEditItemForm({
      itemDescription: item.item_description,
      storageLocation: item.storage_location,
      category: item.category || '',
      metadata: item.metadata || {},
      agreementType: item.agreement_type || '',
      price: item.price != null ? String(item.price) : '',
      retailPrice: item.retail_price != null ? String(item.retail_price) : '',
    });
  };

  const saveEditItem = async () => {
    if (!supabase || !editingItem) return;
    try {
      const { error } = await supabase.from('donation_items')
        .update({
          item_description: editItemForm.itemDescription.trim(),
          storage_location: editItemForm.storageLocation.trim(),
          category: editItemForm.category || null,
          metadata: Object.keys(editItemForm.metadata || {}).length > 0 ? editItemForm.metadata : null,
          agreement_type: editItemForm.agreementType || null,
          price: editItemForm.price !== '' ? parseFloat(editItemForm.price) : null,
          retail_price: editItemForm.retailPrice !== '' ? parseFloat(editItemForm.retailPrice) : null,
        })
        .eq('id', editingItem);
      if (error) throw error;
      setEditingItem(null);
      fetchItems();
    } catch (err) { console.error('Edit error:', err); }
  };

  /* ── donor actions ── */
  const startEditDonor = (donor) => {
    setEditingDonor(donor.id);
    setEditDonorForm({ donorName: donor.donor_name, donorEmail: donor.donor_email || '', address: donor.address, phoneNumber: donor.phone_number });
  };

  const saveEditDonor = async () => {
    if (!supabase || !editingDonor) return;
    try {
      const { error } = await supabase.from('donors')
        .update({ donor_name: editDonorForm.donorName.trim(), donor_email: editDonorForm.donorEmail.trim() || null, address: editDonorForm.address.trim(), phone_number: editDonorForm.phoneNumber.trim() })
        .eq('id', editingDonor);
      if (error) throw error;
      setEditingDonor(null);
      fetchDonors();
    } catch (err) { console.error('Edit donor error:', err); }
  };

  const startDonationForDonor = (donor) => {
    setSelectedDonor(donor);
    setDonorStep('selected');
    setTab('donate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ════════════════════════════════════════════════
     SHOPIFY ACTIONS
     ════════════════════════════════════════════════ */
  const startPublish = (item) => {
    setPublishingItem(item.id);
    // Pre-fill with retail_price if set, otherwise fall back to price
    const preFillPrice = item.retail_price != null ? String(item.retail_price)
                       : item.price != null        ? String(item.price)
                       : '';
    const preFillCompareAt = item.compare_at_price != null ? String(item.compare_at_price) : '';
    setPublishForm({ price: preFillPrice, title: item.item_description, compareAtPrice: preFillCompareAt });
    setPriceSuggestion(null);
  };

  const cancelPublish = () => {
    setPublishingItem(null);
    setPublishForm({ price: '', title: '', compareAtPrice: '' });
    setPriceSuggestion(null);
  };

  // Fire-and-forget at intake: fills compare_at_price only when the imported price list has a confident match.
  const autoFillRetailPrice = (itemId) => {
    if (!supabase || !itemId) return;
    supabase.functions.invoke('lookup-retail-price', { body: { itemId, autoApply: true } })
      .then(({ data, error }) => { if (error) console.warn('Auto retail price skipped:', error.message); else if (data?.applied) console.log('Retail price filled from price list for', itemId); })
      .catch(e => console.warn('Auto retail price skipped:', e));
  };

  const lookupRetailPrice = async (itemId) => {
    if (!supabase || !itemId) return;
    setRetailLookup({ loading: true, forItem: itemId, productName: null, results: [], error: null });
    try {
      const { data, error } = await supabase.functions.invoke('lookup-retail-price', { body: { itemId } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setRetailLookup({ loading: false, forItem: itemId, productName: data.product_name, results: data.results || [], error: null });
    } catch (err) {
      console.error('Retail lookup error:', err);
      setRetailLookup({ loading: false, forItem: itemId, productName: null, results: [], error: err.message });
    }
  };

  const saveCompareAtPrice = async (itemId, price) => {
    if (!supabase || !itemId) return;
    setCompareAtSaving(itemId);
    try {
      const { data, error } = await supabase.functions.invoke('update-compare-price', {
        body: { itemId, compareAtPrice: price },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      // Update local items state
      setItems(prev => prev.map(i => i.id === itemId ? { ...i, compare_at_price: price } : i));
      setRetailLookup(null);
      alert(`Original retail price set to $${price.toFixed(2)} — visible on Shopify immediately.`);
    } catch (err) {
      console.error('Save compare-at error:', err);
      alert('Could not save: ' + err.message);
    } finally {
      setCompareAtSaving(null);
    }
  };

  const suggestPrice = async (itemId) => {
    if (!supabase || !itemId) return;
    setPriceLoading(true);
    setPriceSuggestion(null);
    try {
      const { data, error } = await supabase.functions.invoke('suggest-price', {
        body: { itemId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setPriceSuggestion({ ...data, forItem: itemId });
    } catch (err) {
      console.error('Price suggestion error:', err);
      setPriceSuggestion({ error: err.message, forItem: itemId });
    } finally {
      setPriceLoading(false);
    }
  };

  const publishToShopify = async () => {
    if (!supabase || !publishingItem || !publishForm.price) return;
    setPublishLoading(true);
    try {
      // Find the item to pass retail_price through to the edge function
      const publishItem = items.find(i => i.id === publishingItem);
      const retailPrice = publishItem?.retail_price != null ? publishItem.retail_price : parseFloat(publishForm.price);
      const { data, error } = await supabase.functions.invoke('shopify-publish', {
        body: {
          itemId: publishingItem,
          price: parseFloat(publishForm.price),
          retail_price: retailPrice,
          compare_at_price: publishForm.compareAtPrice !== '' ? parseFloat(publishForm.compareAtPrice) : undefined,
          title: publishForm.title.trim() || undefined,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setPublishingItem(null);
      setPublishForm({ price: '', title: '' });
      setPriceSuggestion(null);
      fetchItems();
    } catch (err) {
      console.error('Publish error:', err);
      setMessage({ type: 'error', text: `Publish failed: ${err.message}` });
    } finally { setPublishLoading(false); }
  };

  const unlistFromShopify = async (item) => {
    if (!supabase || !item.shopify_product_id) return;
    setUnlistingItem(item.id);
    try {
      // Delete the product from Shopify via Edge Function
      const { error: shopifyErr } = await supabase.functions.invoke('shopify-publish', {
        body: { action: 'delete', productId: item.shopify_product_id }
      });
      if (shopifyErr) console.warn('Shopify delete warning:', shopifyErr);

      // Always clear locally even if Shopify delete fails
      const { error } = await supabase
        .from('donation_items')
        .update({
          status: 'in_storage',
          shopify_product_id: null,
          shopify_variant_id: null,
          price: null,
        })
        .eq('id', item.id);
      if (error) throw error;

      setUnlistingItem(null);
      fetchItems();
    } catch (err) {
      console.error('Unlist error:', err);
      setUnlistingItem(null);
    }
  };

  const sendNudges = async () => {
    if (!supabase || nudgeSending) return;
    setNudgeSending(true);
    setNudgeResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('tote-request', {
        body: { action: 'send_followup_nudges' }
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const sent = data.sent ?? 0;
      setNudgeResult({ type: 'success', text: sent > 0 ? `Sent ${sent} nudge email${sent === 1 ? '' : 's'}.` : 'No nudges due today.' });
      fetchToteRequests();
    } catch (err) {
      console.error('Nudge send error:', err);
      setNudgeResult({ type: 'error', text: `Send failed: ${err.message}` });
    } finally { setNudgeSending(false); }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'listed': return 'Listed';
      case 'sold': return 'Sold';
      case 'claimed': return 'Claimed';
      case 'removed': return 'Removed';
      default: return 'In Storage';
    }
  };

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  /* ─── public routes (no auth required — check first before anything else) ─── */
  if (window.location.pathname === '/agreement') {
    return <AgreementPage />;
  }
  if (window.location.pathname === '/request-tote') {
    return <ToteRequestPage />;
  }
  if (window.location.pathname === '/donor') {
    return <DonorPortalPage />;
  }

  /* ─── config warning ─── */
  if (!supabase) {
    return (
      <div className="cr-app">
        <div className="cr-config-warning">
          <div className="cr-config-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="52" height="52">
              <path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2>Connect Your Database</h2>
          <p>Create a <code>.env</code> file in the project root:</p>
          <pre>{`VITE_SUPABASE_URL=https://your-project.supabase.co\nVITE_SUPABASE_ANON_KEY=your-anon-key`}</pre>
          <p className="cr-config-sub">Run <code>migration.sql</code> to create the donors, donations, and donation_items tables.</p>
        </div>
      </div>
    );
  }

  /* ─── auth loading ─── */
  if (authLoading) {
    return (
      <div className="cr-app">
        <div className="cr-auth-loading">
          <span className="cr-spinner large"></span>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  /* ─── password recovery gate ─── */
  if (recoveryMode) {
    const handleRecovery = async (e) => {
      e.preventDefault();
      if (recoveryPassword !== recoveryPasswordConfirm) return;
      setRecoverySaving(true);
      const { error } = await supabase.auth.updateUser({ password: recoveryPassword });
      setRecoverySaving(false);
      if (error) { alert('Error: ' + error.message); return; }
      setRecoveryDone(true);
      setTimeout(() => { setRecoveryMode(false); setRecoveryDone(false); setRecoveryPassword(''); setRecoveryPasswordConfirm(''); }, 2000);
    };
    return (
      <div className="cr-app">
        <main className="cr-main cr-login-page">
          <div className="cr-login-container">
            <div className="cr-login-logo">
              <span className="cr-logo-icon">♻</span>
              <h1 className="cr-logo-text">Campus Reclaimed</h1>
            </div>
            <h2 style={{ textAlign: 'center', fontWeight: 700, marginBottom: '0.25rem' }}>Set New Password</h2>
            <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Enter a new password for your account.</p>
            {recoveryDone ? (
              <p style={{ textAlign: 'center', color: '#16a34a', fontWeight: 600 }}>✓ Password updated! Signing you in…</p>
            ) : (
              <form onSubmit={handleRecovery} className="cr-login-form">
                <div className="cr-field">
                  <label>New Password</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input type={recoveryShow ? 'text' : 'password'} value={recoveryPassword}
                      onChange={e => setRecoveryPassword(e.target.value)}
                      placeholder="Minimum 8 characters" required minLength={8} autoFocus
                      style={{ flex: 1, paddingRight: '2.5rem' }} />
                    <button type="button" onClick={() => setRecoveryShow(v => !v)}
                      style={{ position: 'absolute', right: '0.6rem', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', color: '#6b7280', padding: '0.2rem', lineHeight: 1 }}>
                      {recoveryShow ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>
                <div className="cr-field">
                  <label>Confirm Password</label>
                  <input type={recoveryShow ? 'text' : 'password'} value={recoveryPasswordConfirm}
                    onChange={e => setRecoveryPasswordConfirm(e.target.value)}
                    placeholder="Re-enter password" required minLength={8} />
                  {recoveryPasswordConfirm && recoveryPassword !== recoveryPasswordConfirm && (
                    <p style={{ color: '#dc2626', fontSize: '0.8rem', margin: '0.25rem 0 0' }}>Passwords don't match</p>
                  )}
                </div>
                <button type="submit" className="cr-btn-primary cr-login-btn"
                  disabled={recoverySaving || recoveryPassword.length < 8 || recoveryPassword !== recoveryPasswordConfirm}>
                  {recoverySaving ? <><span className="cr-spinner"></span>Saving…</> : 'Set Password'}
                </button>
              </form>
            )}
          </div>
        </main>
        <footer className="cr-footer"><p>Campus Reclaimed &middot; Reduce, Reuse, Reclaim</p></footer>
      </div>
    );
  }

  /* ─── login gate ─── */
  if (!session) {
    return <LoginScreen />;
  }

  return (
    <div className="cr-app">
      {/* ═══ HERO ═══ */}
      <header className="cr-hero">
        <div className="cr-hero-bg">
          <img src={HERO_IMAGE} alt="" aria-hidden="true" />
          <div className="cr-hero-overlay"></div>
        </div>
        <div className="cr-hero-content">
          <div className="cr-hero-badge">Campus Sustainability</div>
          <h1>Campus <span>Reclaimed</span></h1>
          <p>Give campus items a second life. Track donations, manage inventory, and keep the cycle going.</p>
        </div>
        <button className="cr-sign-out" onClick={handleSignOut} title="Sign out">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Sign Out
        </button>
      </header>

      {/* ════════════════════════════════════════════════
          AMBASSADOR PORTAL
          ════════════════════════════════════════════════ */}
      {userRole === 'ambassador' && (() => {
        return (
          <div className="cr-amb-portal">
            {/* Ambassador sub-nav */}
            <nav className="cr-nav five" role="tablist">
              <button role="tab" className={`cr-nav-btn ${ambTab === 'totes' ? 'active' : ''}`}
                onClick={() => setAmbTab('totes')}>
                🧺 Tote Intake
              </button>
              <button role="tab" className={`cr-nav-btn ${ambTab === 'tasks' ? 'active' : ''}`}
                onClick={() => { setAmbTab('tasks'); fetchToteRequests(); }}>
                📋 Tasks
                {toteRequests.filter(r => getSlaStatus(r) === 'overdue').length > 0 && (
                  <span className="cr-count" style={{ background: '#dc2626' }}>
                    {toteRequests.filter(r => getSlaStatus(r) === 'overdue').length}
                  </span>
                )}
              </button>
              <button role="tab" className={`cr-nav-btn ${ambTab === 'my-items' ? 'active' : ''}`}
                onClick={() => { setAmbTab('my-items'); fetchMyItems(); }}>
                📦 My Items
                {myItems.length > 0 && <span className="cr-count">{myItems.length}</span>}
              </button>
              <button role="tab" className={`cr-nav-btn ${ambTab === 'commissions' ? 'active' : ''}`}
                onClick={() => { setAmbTab('commissions'); fetchMyCommissions(); }}>
                💰 Commissions
                {myCommissions.filter(c => !c.ambassador_commission_paid).length > 0 && (
                  <span className="cr-count">{myCommissions.filter(c => !c.ambassador_commission_paid).length}</span>
                )}
              </button>
              <button role="tab" className={`cr-nav-btn ${ambTab === 'finished' ? 'active' : ''}`}
                onClick={() => { setAmbTab('finished'); fetchFinishedToteRequests(); }}>
                ✅ Finished Totes
                {finishedToteRequests.length > 0 && <span className="cr-count">{finishedToteRequests.length}</span>}
              </button>
            </nav>

            {/* ── TASKS TAB ── */}
            {ambTab === 'tasks' && (
              <main className="cr-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="cr-section-title" style={{ margin: 0 }}>My Tasks</h2>
                  <button className="cr-act edit" onClick={fetchToteRequests} disabled={toteRequestsLoading}>
                    {toteRequestsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
                  </button>
                </div>
                {toteRequestsLoading ? (
                  <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading tasks…</p></div>
                ) : toteRequests.length === 0 ? (
                  <div className="cr-empty"><h3>No active tasks</h3><p>New tote requests will appear here when assigned to you.</p></div>
                ) : (
                  <div className="cr-task-list">
                    {toteRequests.map(req => {
                      const sla = getSlaStatus(req);
                      return (
                        <div key={req.id} className={`cr-task-card sla-${sla}`}>
                          <div className="cr-task-header">
                            <div>
                              <strong>{req.student_name}</strong>
                              <span className={`cr-task-status-badge ${req.status}`}>
                                {req.status === 'pending' ? '📦 Deliver Tote' : req.status === 'tote_out' ? '🔄 Pick Up Tote' : req.status === 'scheduled' ? (req.tote_delivered_at ? '📅 Pickup Scheduled' : '📅 Drop-Off Scheduled') : '✓ Picked Up'}
                              </span>
                            </div>
                            <span className={`cr-sla-badge sla-${sla}`}>
                              {sla === 'overdue' ? '🔴 Overdue' : sla === 'warning' ? '🟡 Due Soon' : '🟢 On Track'}
                            </span>
                          </div>
                          <div className="cr-task-details">
                            <span>📍 {req.student_address}</span>
                            {req.student_email && <span>📧 {req.student_email}</span>}
                            {req.student_phone && <span>📞 {req.student_phone}</span>}
                            {req.item_types && <span>👕 {req.item_types}</span>}
                            <span className="cr-hint">Requested {new Date(req.requested_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                          </div>
                          <div className="cr-task-actions">
                            {req.status === 'pending' && (
                              <button className="cr-btn-primary sm"
                                onClick={() => updateToteRequestStatus(req.id, 'tote_out')}>
                                ✓ Mark Tote Delivered
                              </button>
                            )}
                            {req.status === 'tote_out' && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {!req.pickup_window ? (
                                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                                    <input
                                      type="text"
                                      placeholder="e.g. Thursday, May 7th between 9 a.m. and 12 p.m."
                                      value={pickupWindowInputs[req.id] || ''}
                                      onChange={e => setPickupWindowInputs(prev => ({ ...prev, [req.id]: e.target.value }))}
                                      style={{ flex: 1, minWidth: 220, padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}
                                    />
                                    <button className="cr-btn-primary sm"
                                      onClick={() => sendPickupSchedule(req)}
                                      disabled={sendingPickupSchedule === req.id || !(pickupWindowInputs[req.id] || '').trim()}>
                                      {sendingPickupSchedule === req.id
                                        ? <><span className="cr-spinner sm"></span> Sending…</>
                                        : '📅 Send Pickup Schedule'}
                                    </button>
                                  </div>
                                ) : (
                                  <div style={{ fontSize: 13, color: '#555', background: '#f0f8f4', padding: '6px 10px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                    <span>📅 Pickup scheduled: <strong>{req.pickup_window}</strong></span>
                                    <button
                                      onClick={() => setToteRequests(prev => prev.map(r => r.id === req.id ? { ...r, pickup_window: null } : r))}
                                      style={{ fontSize: 12, color: '#1a3c34', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                                      Reschedule
                                    </button>
                                  </div>
                                )}
                                <button className="cr-btn-primary sm"
                                  onClick={() => updateToteRequestStatus(req.id, 'tote_picked_up')}>
                                  ✓ Mark Tote Picked Up
                                </button>
                              </div>
                            )}
                            {req.status === 'scheduled' && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <div style={{ fontSize: 13, color: '#555', background: '#f0f8f4', padding: '6px 10px', borderRadius: 6 }}>
                                  📅 {req.tote_delivered_at ? 'Pickup' : 'Drop-off'} confirmed: <strong>{req.scheduled_at
                                    ? new Date(req.scheduled_at).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
                                    : 'Time TBD'}</strong>
                                </div>
                                {req.tote_delivered_at ? (
                                  <button className="cr-btn-primary sm"
                                    onClick={() => updateToteRequestStatus(req.id, 'tote_picked_up')}>
                                    ✓ Mark Tote Picked Up
                                  </button>
                                ) : (
                                  <button className="cr-btn-primary sm"
                                    onClick={() => updateToteRequestStatus(req.id, 'tote_out')}>
                                    ✓ Mark Tote Delivered
                                  </button>
                                )}
                              </div>
                            )}
                            {req.status === 'tote_picked_up' && (
                              <button className="cr-btn-primary sm"
                                onClick={() => updateToteRequestStatus(req.id, 'complete')}>
                                ✓ Mark Complete
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </main>
            )}

            {/* ── TOTES TAB ── */}
            {ambTab === 'totes' && (
              <main className="cr-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="cr-section-title" style={{ margin: 0 }}>Tote Intake</h2>
                  <button className="cr-btn-primary sm" onClick={() => setShowNewTote(true)}>
                    + New Tote
                  </button>
                </div>

                {/* New Tote Form */}
                {showNewTote && (
                  <div className="cr-amb-new-tote">
                    <h3>Create New Tote</h3>
                    <div className="cr-field-grid">
                      <div className="cr-field">
                        <label>Donor / Consignor <span className="cr-req">*</span></label>
                        <select value={newToteForm.donorId}
                          onChange={e => setNewToteForm(p => ({ ...p, donorId: e.target.value }))}>
                          <option value="">Select donor…</option>
                          {(userRole === 'ambassador'
                            ? donors.filter(d => toteRequests.some(r => r.donor_id === d.id))
                            : donors
                          ).map(d => <option key={d.id} value={d.id}>{d.donor_name}</option>)}
                        </select>
                      </div>
                      <div className="cr-field">
                        <label>Pickup Date <span className="cr-req">*</span></label>
                        <input type="date" value={newToteForm.pickupDate}
                          onChange={e => setNewToteForm(p => ({ ...p, pickupDate: e.target.value }))} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '.75rem', marginTop: '.75rem' }}>
                      <button className="cr-btn-primary sm" onClick={createTote} disabled={creatingTote || !newToteForm.donorId}>
                        {creatingTote ? <><span className="cr-spinner"></span> Creating…</> : 'Create Tote'}
                      </button>
                      <button className="cr-btn-secondary" onClick={() => setShowNewTote(false)}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* Tote list */}
                {totesLoading ? (
                  <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading totes…</p></div>
                ) : totes.length === 0 ? (
                  <div className="cr-empty"><h3>No totes yet</h3><p>Create your first tote above.</p></div>
                ) : (
                  <div className="cr-tote-list">
                    {totes.map(tote => {
                      const isExp = expandedTote === tote.id;
                      const itemCount = (tote.items || []).length;
                      const donor = tote.donor;
                      return (
                        <div key={tote.id} className={`cr-tote-card ${isExp ? 'expanded' : ''}`}>
                          <button className="cr-card-header" onClick={() => setExpandedTote(isExp ? null : tote.id)}>
                            <div className="cr-card-left">
                              <div className="cr-donor-avatar">{tote.tote_label?.slice(-3)}</div>
                              <div className="cr-card-info">
                                <strong>{tote.tote_label}</strong>
                                <span className="cr-card-donor">
                                  {donor?.donor_name || '—'}
                                  <span className="cr-tote-count">{itemCount} piece{itemCount !== 1 ? 's' : ''}</span>
                                </span>
                              </div>
                            </div>
                            <div className="cr-card-right">
                              <span className="cr-tag location">{tote.pickup_date}</span>
                              <svg className={`cr-chevron ${isExp ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                          </button>

                          {isExp && (
                            <div className="cr-tote-detail">
                              {/* Donor info */}
                              <div className="cr-tote-donor-info">
                                {donor?.donor_email && <span>📧 {donor.donor_email}</span>}
                                {donor?.phone_number && <span>📞 {donor.phone_number}</span>}
                              </div>

                              {/* Item list */}
                              {(tote.items || []).length > 0 && (
                                <div className="cr-tote-items">
                                  {tote.items.map(item => (
                                    <div key={item.id} className="cr-tote-item-row">
                                      {(() => {
                                        const imgs = (item.item_images || []).slice().sort((a, b) => a.display_order - b.display_order);
                                        const thumb = imgs.length > 0 ? imgs[0].image_url : null;
                                        return thumb ? (
                                          <img src={thumb} alt="" className="cr-tote-item-thumb" loading="lazy" />
                                        ) : (
                                          <div className="cr-tote-item-thumb placeholder" />
                                        );
                                      })()}
                                      <span className="cr-sku-badge">{item.sku}</span>
                                      <span className="cr-tote-item-desc">{item.item_description}</span>
                                      {item.metadata?.gender && <span className="cr-tag sm">{item.metadata.gender}</span>}
                                      {item.metadata?.size && <span className="cr-tag sm">Size {item.metadata.size}</span>}
                                      {item.storage_location && <span className="cr-tag location sm">{item.storage_location}</span>}
                                      <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                                        <button className="cr-btn-secondary sm" onClick={() => {
                                          setToteItemForm({ itemDescription: item.item_description || '', storageLocation: item.storage_location || '', category: item.category || 'Clothing', agreementType: item.agreement_type || '', metadata: item.metadata || {} });
                                          setEditingToteItem(item);
                                          setAddingToTote(tote.id);
                                        }}>Edit</button>
                                        <button className="cr-btn-secondary sm" style={{ color: '#c0392b' }} onClick={() => deleteToteItem(item.id, tote.id)}>Delete</button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Add item form */}
                              {addingToTote === tote.id ? (
                                <div className="cr-amb-add-item">
                                  <h4>{editingToteItem ? 'Edit Item' : 'Add Item'}</h4>
                                  <div className="cr-field-grid">
                                    <div className="cr-field cr-span-2">
                                      <label>
                                        Photo
                                        {toteAiStatus === 'analyzing' && <span className="cr-ai-badge analyzing"><span className="cr-spinner sm"></span> Analyzing…</span>}
                                        {toteAiStatus === 'done' && <span className="cr-ai-badge done">✦ AI filled</span>}
                                        {toteAiStatus === 'error' && <span className="cr-ai-badge error">AI unavailable</span>}
                                      </label>
                                      <div className="cr-multi-upload">
                                        {toteItemPreviews.map((src, i) => (
                                          <div key={i} className="cr-upload-thumb-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                            <div className="cr-upload-thumb" style={{ width: 80, height: 70 }}>
                                              <img src={src} alt={`Preview ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                                              <button type="button" className="cr-upload-remove"
                                                onClick={() => {
                                                  setToteItemFiles(prev => prev.filter((_, fi) => fi !== i));
                                                  setToteItemPreviews(prev => prev.filter((_, pi) => pi !== i));
                                                  if (i === 0) setToteAiStatus('idle');
                                                }}>&times;</button>
                                            </div>
                                            <button type="button"
                                              disabled={bgRemovingTote === i}
                                              style={{ fontSize: 11, padding: '3px 8px', background: bgRemovingTote === i ? '#e5e7eb' : '#f0fdf4', color: bgRemovingTote === i ? '#9ca3af' : '#166534', border: '1px solid #bbf7d0', borderRadius: 6, cursor: bgRemovingTote === i ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                                              onClick={async () => {
                                                const file = toteItemFiles[i];
                                                if (!file) return;
                                                setBgRemovingTote(i);
                                                try {
                                                  const processed = await removeBackgroundToWhite(file);
                                                  const reader = new FileReader();
                                                  reader.onloadend = () => {
                                                    setToteItemPreviews(prev => { const a = [...prev]; a[i] = String(reader.result); return a; });
                                                  };
                                                  reader.readAsDataURL(processed);
                                                  setToteItemFiles(prev => { const a = [...prev]; a[i] = processed; return a; });
                                                } catch (err) {
                                                  console.error('Background removal failed:', err);
                                                } finally { setBgRemovingTote(null); }
                                              }}>
                                              {bgRemovingTote === i ? <><span className="cr-spinner sm"></span></> : '✂'}
                                            </button>
                                          </div>
                                        ))}
                                        {toteItemPreviews.length < 5 && (
                                          <div className="cr-upload-zone compact add-more">
                                            <input type="file" id="tote-item-photo" accept="image/*" multiple capture="environment" className="cr-file-input" onChange={handleToteItemPhoto} />
                                            <label htmlFor="tote-item-photo" className="cr-file-label compact">
                                              <div className="cr-upload-prompt compact">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                                <span className="cr-upload-text">{toteItemPreviews.length === 0 ? 'Add photos' : 'Add more'}</span>
                                              </div>
                                            </label>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <div className="cr-field">
                                      <label>Category <span className="cr-req">*</span></label>
                                      <select value={toteItemForm.category || 'Clothing'}
                                        onChange={e => setToteItemForm(p => ({ ...p, category: e.target.value, metadata: {} }))}>
                                        {['Books', 'Clothing', 'Electronics', 'Furniture', 'Kitchen', 'Other'].map(c => (
                                          <option key={c}>{c}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Agreement Type <span className="cr-req">*</span></label>
                                      <div className="cr-agreement-toggle">
                                        <button type="button"
                                          className={`cr-agreement-btn donation ${toteItemForm.agreementType === 'donation' ? 'active' : ''}`}
                                          onClick={() => setToteItemForm(p => ({ ...p, agreementType: p.agreementType === 'donation' ? '' : 'donation' }))}>
                                          <span className="cr-agreement-icon">🎁</span>Donation
                                        </button>
                                        <button type="button"
                                          className={`cr-agreement-btn consignment ${toteItemForm.agreementType === 'consignment' ? 'active' : ''}`}
                                          onClick={() => setToteItemForm(p => ({ ...p, agreementType: p.agreementType === 'consignment' ? '' : 'consignment' }))}>
                                          <span className="cr-agreement-icon">🔄</span>Consignment
                                        </button>
                                      </div>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Description <span className="cr-req">*</span></label>
                                      <input type="text" placeholder="e.g. Red cotton t-shirt" value={toteItemForm.itemDescription}
                                        onChange={e => setToteItemForm(p => ({ ...p, itemDescription: e.target.value }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Storage Location</label>
                                      <input type="text" placeholder="e.g. Bin A-3, Room 102" value={toteItemForm.storageLocation}
                                        onChange={e => setToteItemForm(p => ({ ...p, storageLocation: e.target.value }))} />
                                    </div>
                                    {toteItemForm.category === 'Clothing' && (<>
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select type…</option>
                                        {CLOTHING_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Gender</label>
                                      <select value={toteItemForm.metadata.gender || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, gender: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Age Group</label>
                                      <select value={toteItemForm.metadata.age_group || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, age_group: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_AGE_GROUPS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Size <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.size || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, size: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color <span style={{color:'#dc2626'}}>*</span></label>
                                      <input type="text" placeholder="e.g. Navy Blue" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Brand</label>
                                      <input type="text" placeholder="e.g. Levi's" value={toteItemForm.metadata.brand || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, brand: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Fabric / Material <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.fabric || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, fabric: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs)</label>
                                      <input type="number" step="0.1" min="0" placeholder="e.g. 1.5" value={toteItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>New With Tags?</label>
                                      <select value={toteItemForm.metadata.nwt || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, nwt: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        <option value="Yes">Yes</option>
                                        <option value="No">No</option>
                                      </select>
                                    </div>
                                    </>)}
                                    {toteItemForm.category === 'Furniture' && (<>
                                    <div className="cr-field">
                                      <label>Type <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => {
                                        const sub = e.target.value;
                                        setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: sub } }));
                                        fetchItemTemplates('Furniture', sub);
                                      }}>
                                        <option value="">Select…</option>
                                        {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    {itemTemplates.length > 0 && (
                                      <div className="cr-field cr-span-2" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '0.5rem 0.75rem' }}>
                                        <label style={{ color: '#16a34a', fontSize: '0.8rem', marginBottom: 4 }}>📋 Use a saved template</label>
                                        <select defaultValue="" onChange={e => {
                                          const t = itemTemplates.find(t => t.id === e.target.value);
                                          if (t) applyItemTemplate(t, setToteItemForm);
                                        }}>
                                          <option value="">— Pick a template —</option>
                                          {itemTemplates.map(t => (
                                            <option key={t.id} value={t.id}>
                                              {t.subcategory || t.category}{t.description ? ` · ${t.description.slice(0, 40)}` : ''}{(t.dim_w || t.dim_h) ? ` (${[t.dim_w,t.dim_d,t.dim_h].filter(Boolean).join('×')}")` : ''}{t.weight_lbs ? ` ${t.weight_lbs} lb` : ''}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                    <div className="cr-field">
                                      <label>Color / Finish <span style={{color:'#dc2626'}}>*</span></label>
                                      <input type="text" placeholder="e.g. Walnut Brown" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.material || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={toteItemForm.metadata.style || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Dimensions (inches)</label>
                                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                        <input type="number" step="0.5" min="0" placeholder='W"' style={{ width: 72 }} value={toteItemForm.metadata.dim_w || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_w: e.target.value } }))} />
                                        <span className="cr-hint">×</span>
                                        <input type="number" step="0.5" min="0" placeholder='D"' style={{ width: 72 }} value={toteItemForm.metadata.dim_d || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_d: e.target.value } }))} />
                                        <span className="cr-hint">×</span>
                                        <input type="number" step="0.5" min="0" placeholder='H"' style={{ width: 72 }} value={toteItemForm.metadata.dim_h || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_h: e.target.value } }))} />
                                        <span className="cr-hint" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>W × D × H</span>
                                      </div>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs)</label>
                                      <input type="number" step="1" min="0" placeholder="e.g. 45" value={toteItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Notes</label>
                                      <input type="text" placeholder="assembly needed, pet home, smoke-free, missing hardware, etc." value={toteItemForm.metadata.notes || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, notes: e.target.value } }))} />
                                    </div>
</>)}
                                  </div>
                                  {(() => {
                                    const m = toteItemForm.metadata;
                                    const missing = [];
                                    if (toteItemForm.category === 'Clothing') {
                                      if (!m.color) missing.push('Color');
                                      if (!m.fabric) missing.push('Material');
                                      if (!m.condition) missing.push('Condition');
                                      if (!m.size) missing.push('Size');
                                    } else if (toteItemForm.category === 'Furniture') {
                                      if (!m.subcategory) missing.push('Type');
                                      if (!m.color) missing.push('Color / Finish');
                                      if (!m.material) missing.push('Material');
                                      if (!m.condition) missing.push('Condition');
                                    }
                                    return missing.length > 0 ? (
                                      <p style={{ fontSize: '0.78rem', color: '#dc2626', margin: '0.5rem 0 0' }}>Required: {missing.join(', ')}</p>
                                    ) : null;
                                  })()}
                                  <div style={{ display: 'flex', gap: '.75rem', marginTop: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    {(() => {
                                      const m = toteItemForm.metadata;
                                      const furnitureMissing = toteItemForm.category === 'Furniture' && (!m.subcategory || !m.color || !m.material || !m.condition);
                                      const clothingMissing = toteItemForm.category === 'Clothing' && (!m.color || !m.fabric || !m.condition || !m.size);
                                      return (
                                        <button className="cr-btn-primary sm" onClick={() => editingToteItem ? updateToteItem(tote.id) : saveToteItem(tote.id)}
                                          disabled={savingToteItem || !toteItemForm.itemDescription.trim() || !toteItemForm.agreementType || furnitureMissing || clothingMissing}>
                                          {savingToteItem ? <><span className="cr-spinner"></span> Saving…</> : editingToteItem ? 'Update Item' : 'Save Item + Assign SKU'}
                                        </button>
                                      );
                                    })()}
                                    <button className="cr-btn-secondary" onClick={() => { setAddingToTote(null); setEditingToteItem(null); setToteItemForm({ itemDescription: '', storageLocation: '', category: 'Clothing', agreementType: '', metadata: {} }); setToteItemPreviews([]); setToteAiStatus('idle'); setSaveAsTemplate(false); }}>
                                      Cancel
                                    </button>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer', marginLeft: 'auto' }}>
                                      <input type="checkbox" checked={saveAsTemplate} onChange={e => setSaveAsTemplate(e.target.checked)} style={{ accentColor: '#16a34a' }} />
                                      Save as template
                                    </label>
                                  </div>
                                </div>
                              ) : (
                                <button className="cr-add-item-btn" onClick={() => setAddingToTote(tote.id)}>
                                  + Add Item
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </main>
            )}

            {/* ── MY ITEMS TAB ── */}
            {ambTab === 'my-items' && (
              <main className="cr-main">
                <h2 className="cr-section-title">My Items</h2>
                {myItemsLoading ? (
                  <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading…</p></div>
                ) : myItems.length === 0 ? (
                  <div className="cr-empty"><h3>No items yet</h3><p>Add items from the Tote Intake tab.</p></div>
                ) : (
                  <ul className="cr-list">
                    {myItems.map(item => (
                      <li key={item.id} className="cr-card">
                        <div className="cr-card-header" style={{ cursor: 'default' }}>
                          <div className="cr-card-left">
                            <div className="cr-card-info">
                              <span className="cr-sku-badge">{item.sku}</span>
                              <strong style={{ marginTop: 4 }}>{item.item_description}</strong>
                              <span className="cr-card-donor">
                                {item.tote?.donor?.donor_name || '—'} · {item.tote?.tote_label || '—'}
                              </span>
                            </div>
                          </div>
                          <div className="cr-card-right">
                            {item.metadata?.gender && <span className="cr-tag">{item.metadata.gender}</span>}
                            {item.metadata?.size && <span className="cr-tag location">Size {item.metadata.size}</span>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </main>
            )}

            {/* ── FINISHED TOTES TAB ── */}
            {ambTab === 'finished' && (
              <main className="cr-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <h2 className="cr-section-title" style={{ margin: 0 }}>Finished Totes</h2>
                  <button className="cr-act edit" onClick={fetchFinishedToteRequests} disabled={finishedToteRequestsLoading}>
                    {finishedToteRequestsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
                  </button>
                </div>
                {finishedToteRequestsLoading ? (
                  <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading…</p></div>
                ) : finishedToteRequests.length === 0 ? (
                  <div className="cr-empty"><h3>No finished totes yet</h3><p>Completed and cancelled tote requests will appear here.</p></div>
                ) : (
                  <div className="cr-task-list">
                    {finishedToteRequests.map(req => (
                      <div key={req.id} className="cr-task-card sla-ok" style={{ opacity: 0.85 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                          <div>
                            <strong>{req.student_name}</strong>
                            {req.student_email && <div className="cr-hint">{req.student_email}</div>}
                            {req.requested_at && (
                              <div className="cr-hint">Requested {new Date(req.requested_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                            )}
                            {req.tote_delivered_at && (
                              <div className="cr-hint">Delivered {new Date(req.tote_delivered_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                            )}
                            {req.tote_picked_up_at && (
                              <div className="cr-hint">Picked up {new Date(req.tote_picked_up_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                            )}
                            {req.notes && <div className="cr-hint" style={{ marginTop: 4, fontStyle: 'italic' }}>{req.notes}</div>}
                          </div>
                          <span className={`cr-tag ${req.status === 'complete' ? 'active' : 'removed'}`} style={{ flexShrink: 0 }}>
                            {req.status === 'complete' ? '✓ Complete' : 'Cancelled'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </main>
            )}

            {/* ── MY COMMISSIONS TAB ── */}
            {ambTab === 'commissions' && (
              <main className="cr-main">
                <h2 className="cr-section-title">My Commissions</h2>
                <p className="cr-section-desc">Commission is earned on each consignment item you add when it sells.</p>
                {myCommissionsLoading ? (
                  <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading…</p></div>
                ) : myCommissions.length === 0 ? (
                  <div className="cr-empty"><h3>No commissions yet</h3><p>Commissions appear here when consignment items you added are sold.</p></div>
                ) : (
                  <>
                    {/* Summary row */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                      <div className="cr-stat-card">
                        <span className="cr-stat-label">Total Earned</span>
                        <span className="cr-stat-value">${myCommissions.reduce((s, c) => s + (c.ambassador_commission ?? 0), 0).toFixed(2)}</span>
                      </div>
                      <div className="cr-stat-card">
                        <span className="cr-stat-label">Unpaid</span>
                        <span className="cr-stat-value" style={{ color: '#b45309' }}>
                          ${myCommissions.filter(c => !c.ambassador_commission_paid).reduce((s, c) => s + (c.ambassador_commission ?? 0), 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="cr-stat-card">
                        <span className="cr-stat-label">Paid Out</span>
                        <span className="cr-stat-value" style={{ color: '#16a34a' }}>
                          ${myCommissions.filter(c => c.ambassador_commission_paid).reduce((s, c) => s + (c.ambassador_commission ?? 0), 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <ul className="cr-list">
                      {myCommissions.map(item => (
                        <li key={item.id} className="cr-card">
                          <div className="cr-card-header" style={{ cursor: 'default' }}>
                            <div className="cr-card-left">
                              <div className="cr-card-info">
                                <span className="cr-sku-badge">{item.sku || '—'}</span>
                                <strong style={{ marginTop: 4 }}>{item.item_description}</strong>
                                <span className="cr-card-donor">
                                  Sold {item.sold_at ? new Date(item.sold_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                                  {item.shopify_payout != null && ` · Sale $${parseFloat(item.shopify_payout).toFixed(2)}`}
                                </span>
                              </div>
                            </div>
                            <div className="cr-card-right" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                              <span style={{ fontWeight: 700, fontSize: '1rem', color: item.ambassador_commission_paid ? '#16a34a' : '#b45309' }}>
                                ${(item.ambassador_commission ?? 0).toFixed(2)}
                              </span>
                              <span className={`cr-tag ${item.ambassador_commission_paid ? 'active' : 'pending'}`}>
                                {item.ambassador_commission_paid ? '✓ Paid' : 'Unpaid'}
                              </span>
                              {item.ambassador_commission_paid_date && (
                                <span className="cr-hint">{new Date(item.ambassador_commission_paid_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </main>
            )}
          </div>
        );
      })()}

      {/* ═══ CATEGORY STRIP ═══ */}
      {/* ════════════════════════════════════════════════
          ADMIN INTERFACE (admin role only)
          ════════════════════════════════════════════════ */}
      {userRole === 'admin' && <>
      <section className="cr-categories" aria-label="Common donation categories">
        <div className="cr-categories-scroll">
          {CATEGORY_IMAGES.map((cat, i) => (
            <div key={i} className="cr-cat-card" style={{ animationDelay: `${i * 0.08}s` }}>
              <img src={cat.src} alt={cat.alt} loading="lazy" />
              <span>{cat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ NAV TABS ═══ */}
      <nav className={`cr-nav ${userRole === 'admin' ? 'five' : 'three'}`} role="tablist">
        <button role="tab" aria-selected={tab === 'donate'}
          className={`cr-nav-btn ${tab === 'donate' ? 'active' : ''}`}
          onClick={() => setTab('donate')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
            <path d="M12 5v14m7-7H5" strokeLinecap="round" />
          </svg>
          New Donation
        </button>
        <button role="tab" aria-selected={tab === 'inventory'}
          className={`cr-nav-btn ${tab === 'inventory' ? 'active' : ''}`}
          onClick={() => setTab('inventory')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
            <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4M4 7l8 4M4 7v10l8 4m0-10v10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Inventory
          {stats.total > 0 && <span className="cr-count">{stats.total}</span>}
        </button>
        <button role="tab" aria-selected={tab === 'donors'}
          className={`cr-nav-btn ${tab === 'donors' ? 'active' : ''}`}
          onClick={() => setTab('donors')}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Donors
        </button>
        {userRole === 'admin' && (
          <button role="tab" aria-selected={tab === 'users'}
            className={`cr-nav-btn ${tab === 'users' ? 'active' : ''}`}
            onClick={() => { setTab('users'); fetchAmbassadors(); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
              <path d="M12 11c2.21 0 4-1.79 4-4S14.21 3 12 3 8 4.79 8 7s1.79 4 4 4zm0 2c-4 0-8 1.79-8 4v1h16v-1c0-2.21-4-4-8-4z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Users
            {ambassadors.length > 0 && <span className="cr-count">{ambassadors.length}</span>}
          </button>
        )}
        {userRole === 'admin' && (
          <button role="tab" aria-selected={tab === 'totes'}
            className={`cr-nav-btn ${tab === 'totes' ? 'active' : ''}`}
            onClick={() => { setTab('totes'); fetchTotes(); fetchDonors(); }}>
            🧺 Totes
            {totes.length > 0 && <span className="cr-count">{totes.length}</span>}
          </button>
        )}
      </nav>

      {/* ═══ TAB: NEW DONATION ═══ */}
      {tab === 'donate' && (
        <main className="cr-main">
          <div className="cr-form-wrapper">
            <form onSubmit={handleSubmit} className="cr-form">

              {/* Step 1: Donor */}
              <fieldset className="cr-fieldset">
                <legend><span className="cr-legend-num">01</span> Donor</legend>

                {donorStep === 'search' && (
                  <div className="cr-donor-search-section">
                    <p className="cr-section-desc">Search for a returning donor or create a new account.</p>
                    <div className="cr-donor-search-box">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                        <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                      </svg>
                      <input type="text" placeholder="Search by name, email, or phone…" value={donorSearch}
                        onChange={e => setDonorSearch(e.target.value)} autoFocus />
                      {donorSearching && <span className="cr-spinner sm"></span>}
                    </div>

                    {donorResults.length > 0 && (
                      <ul className="cr-donor-results">
                        {donorResults.map(d => (
                          <li key={d.id}>
                            <button type="button" className="cr-donor-result" onClick={() => selectExistingDonor(d)}>
                              <div className="cr-donor-avatar">{d.donor_name.charAt(0).toUpperCase()}</div>
                              <div className="cr-donor-result-info">
                                <strong>{d.donor_name}</strong>
                                <span>{d.donor_email || d.phone_number}</span>
                              </div>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="16" height="16">
                                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {donorSearch.trim().length >= 2 && !donorSearching && donorResults.length === 0 && (
                      <div className="cr-no-results"><p>No donors found matching &ldquo;{donorSearch}&rdquo;</p></div>
                    )}

                    <button type="button" className="cr-new-donor-btn" onClick={startNewDonor}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                        <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Create New Donor Account
                    </button>
                  </div>
                )}

                {donorStep === 'selected' && selectedDonor && (
                  <div className="cr-selected-donor">
                    <div className="cr-selected-donor-card">
                      <div className="cr-donor-avatar lg">{selectedDonor.donor_name.charAt(0).toUpperCase()}</div>
                      <div className="cr-selected-donor-info">
                        <strong>{selectedDonor.donor_name}</strong>
                        {selectedDonor.donor_email && <span>{selectedDonor.donor_email}</span>}
                        <span>{selectedDonor.phone_number}</span>
                        <span className="cr-donor-address">{selectedDonor.address}</span>
                      </div>
                      <div className="cr-selected-donor-right">
                        <ParticipationBadge status={selectedDonor.participation_status} />
                        <button type="button" className="cr-change-donor" onClick={changeDonor}>Change</button>
                      </div>
                    </div>
                  </div>
                )}

                {donorStep === 'new' && (
                  <div className="cr-new-donor-form">
                    <div className="cr-inline-back">
                      <button type="button" className="cr-link" onClick={() => { setDonorStep('search'); setDonorForm({ ...EMPTY_DONOR }); }}>
                        &larr; Back to search
                      </button>
                    </div>
                    <div className="cr-field-grid">
                      <div className="cr-field">
                        <label htmlFor="donorName">Full Name <span className="cr-req">*</span></label>
                        <input type="text" id="donorName" name="donorName" value={donorForm.donorName}
                          onChange={handleDonorFormChange} required placeholder="Jane Smith" />
                      </div>
                      <div className="cr-field">
                        <label htmlFor="donorEmail">Email Address</label>
                        <input type="email" id="donorEmail" name="donorEmail" value={donorForm.donorEmail}
                          onChange={handleDonorFormChange} placeholder="jane@university.edu" />
                        <span className="cr-hint">Used for tote scheduling and donor communications</span>
                      </div>
                      <div className="cr-field cr-span-2">
                        <label htmlFor="address">Address <span className="cr-req">*</span></label>
                        <textarea id="address" name="address" value={donorForm.address}
                          onChange={handleDonorFormChange} required placeholder="123 University Ave, City, State ZIP" rows="2" />
                      </div>
                      <div className="cr-field">
                        <label htmlFor="phoneNumber">Phone <span className="cr-req">*</span></label>
                        <input type="tel" id="phoneNumber" name="phoneNumber" value={donorForm.phoneNumber}
                          onChange={handleDonorFormChange} required placeholder="(555) 123-4567" />
                      </div>
                    </div>
                  </div>
                )}
              </fieldset>

              {/* Step 2 + 3: Date & Items (shown once donor is chosen) */}
              {(donorStep === 'selected' || donorStep === 'new') && (
                <>
                  <fieldset className="cr-fieldset">
                    <legend><span className="cr-legend-num">02</span> Donation Details</legend>
                    <div className="cr-field-grid">
                      <div className="cr-field">
                        <label htmlFor="dateAccepted">Date Accepted <span className="cr-req">*</span></label>
                        <input type="date" id="dateAccepted" value={dateAccepted}
                          onChange={e => setDateAccepted(e.target.value)} required />
                      </div>
                    </div>
                  </fieldset>

                  <fieldset className="cr-fieldset">
                    <legend>
                      <span className="cr-legend-num">03</span> Items
                      <span className="cr-item-count">{donationItems.length} item{donationItems.length !== 1 ? 's' : ''}</span>
                    </legend>

                    <div className="cr-items-list">
                      {donationItems.map((item, idx) => (
                        <div key={item._key} className="cr-item-entry">
                          <div className="cr-item-entry-header">
                            <span className="cr-item-num">Item {idx + 1}</span>
                            {donationItems.length > 1 && (
                              <button type="button" className="cr-remove-item" onClick={() => removeItem(item._key)}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="14" height="14">
                                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Remove
                              </button>
                            )}
                          </div>
                          <div className="cr-field-grid">
                            <div className="cr-field cr-span-2">
                              <label>Description <span className="cr-req">*</span></label>
                              <textarea value={item.itemDescription}
                                onChange={e => handleItemChange(item._key, 'itemDescription', e.target.value)}
                                required placeholder="Describe the item — type, condition, dimensions, color, brand…" rows="3" />
                            </div>

                            {/* Category selector */}
                            <div className="cr-field cr-span-2">
                              <label>Category</label>
                              <div className="cr-category-pills">
                                {['Clothing', 'Furniture', 'Electronics', 'Books', 'Headboards', 'Kitchen', 'Bedding', 'Desk & Study', 'Other'].map(cat => (
                                  <button key={cat} type="button"
                                    className={`cr-cat-pill ${item.category === cat ? 'active' : ''}`}
                                    onClick={() => handleItemChange(item._key, 'category', item.category === cat ? '' : cat)}>
                                    {cat}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Agreement type toggle */}
                            <div className="cr-field cr-span-2">
                              <label>Agreement Type <span className="cr-req">*</span></label>
                              <div className="cr-agreement-toggle">
                                <button type="button"
                                  className={`cr-agreement-btn donation ${item.agreementType === 'donation' ? 'active' : ''}`}
                                  onClick={() => handleItemChange(item._key, 'agreementType', item.agreementType === 'donation' ? '' : 'donation')}>
                                  <span className="cr-agreement-icon">🎁</span>Donation
                                </button>
                                <button type="button"
                                  className={`cr-agreement-btn consignment ${item.agreementType === 'consignment' ? 'active' : ''}`}
                                  onClick={() => handleItemChange(item._key, 'agreementType', item.agreementType === 'consignment' ? '' : 'consignment')}>
                                  <span className="cr-agreement-icon">🔄</span>Consignment
                                </button>
                              </div>
                            </div>

                            {/* ── Clothing metadata ── */}
                            {item.category === 'Clothing' && (
                              <div className="cr-meta-section cr-span-2">
                                <p className="cr-meta-title">Clothing Details <span className="cr-hint">(for Shopify listing)</span></p>
                                <div className="cr-field-grid">
                                  <div className="cr-field">
                                    <label>Type</label>
                                    <select value={item.metadata.subcategory || ''} onChange={e => handleMetaChange(item._key, 'subcategory', e.target.value)}>
                                      <option value="">Select type…</option>
                                      {CLOTHING_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Gender</label>
                                    <select value={item.metadata.gender || ''} onChange={e => handleMetaChange(item._key, 'gender', e.target.value)}>
                                      <option value="">Select…</option>
                                      {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Age Group</label>
                                    <select value={item.metadata.age_group || ''} onChange={e => handleMetaChange(item._key, 'age_group', e.target.value)}>
                                      <option value="">Select…</option>
                                      {CLOTHING_AGE_GROUPS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Size</label>
                                    <select value={item.metadata.size || ''} onChange={e => handleMetaChange(item._key, 'size', e.target.value)}>
                                      <option value="">Select…</option>
                                      {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Color</label>
                                    <input type="text" placeholder="e.g. Navy Blue" value={item.metadata.color || ''}
                                      onChange={e => handleMetaChange(item._key, 'color', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Brand</label>
                                    <input type="text" placeholder="e.g. Levi's" value={item.metadata.brand || ''}
                                      onChange={e => handleMetaChange(item._key, 'brand', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Fabric / Material</label>
                                    <select value={item.metadata.fabric || ''} onChange={e => handleMetaChange(item._key, 'fabric', e.target.value)}>
                                      <option value="">Select…</option>
                                      {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Condition</label>
                                    <select value={item.metadata.condition || ''} onChange={e => handleMetaChange(item._key, 'condition', e.target.value)}>
                                      <option value="">Select…</option>
                                      {CLOTHING_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                    <input type="number" step="0.1" min="0" placeholder="e.g. 1.5" value={item.metadata.weight_lbs || ''}
                                      onChange={e => handleMetaChange(item._key, 'weight_lbs', e.target.value)} />
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* ── Furniture metadata ── */}
                            {item.category === 'Furniture' && (
                              <div className="cr-meta-section cr-span-2">
                                <p className="cr-meta-title">Furniture Details <span className="cr-hint">(for Shopify listing)</span></p>
                                <div className="cr-field-grid">
                                  <div className="cr-field">
                                    <label>Type</label>
                                    <select value={item.metadata.subcategory || ''} onChange={e => {
                                      handleMetaChange(item._key, 'subcategory', e.target.value);
                                      fetchItemTemplates('Furniture', e.target.value);
                                    }}>
                                      <option value="">Select type…</option>
                                      {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  {itemTemplates.length > 0 && (
                                    <div className="cr-field cr-span-2" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '0.5rem 0.75rem' }}>
                                      <label style={{ color: '#16a34a', fontSize: '0.8rem', marginBottom: 4 }}>📋 Use a saved template</label>
                                      <select defaultValue="" onChange={e => {
                                        const t = itemTemplates.find(t => t.id === e.target.value);
                                        if (t) applyItemTemplate(t, (updater) => {
                                          const updated = updater({ ...item, itemDescription: item.item_description, metadata: item.metadata });
                                          handleMetaChange(item._key, 'subcategory', updated.metadata.subcategory || item.metadata.subcategory);
                                          handleMetaChange(item._key, 'dim_w', updated.metadata.dim_w || '');
                                          handleMetaChange(item._key, 'dim_d', updated.metadata.dim_d || '');
                                          handleMetaChange(item._key, 'dim_h', updated.metadata.dim_h || '');
                                          handleMetaChange(item._key, 'weight_lbs', updated.metadata.weight_lbs || '');
                                          handleMetaChange(item._key, 'color', updated.metadata.color || '');
                                          handleMetaChange(item._key, 'material', updated.metadata.material || '');
                                          handleMetaChange(item._key, 'style', updated.metadata.style || '');
                                          handleMetaChange(item._key, 'condition', updated.metadata.condition || '');
                                        });
                                      }}>
                                        <option value="">— Pick a template —</option>
                                        {itemTemplates.map(t => (
                                          <option key={t.id} value={t.id}>
                                            {t.subcategory || t.category}{t.description ? ` · ${t.description.slice(0, 40)}` : ''}{(t.dim_w || t.dim_h) ? ` (${[t.dim_w,t.dim_d,t.dim_h].filter(Boolean).join('×')}")` : ''}{t.weight_lbs ? ` ${t.weight_lbs} lb` : ''}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  )}
                                  <div className="cr-field">
                                    <label>Color / Finish</label>
                                    <input type="text" placeholder="e.g. Walnut Brown" value={item.metadata.color || ''}
                                      onChange={e => handleMetaChange(item._key, 'color', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Material</label>
                                    <select value={item.metadata.material || ''} onChange={e => handleMetaChange(item._key, 'material', e.target.value)}>
                                      <option value="">Select…</option>
                                      {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Style</label>
                                    <select value={item.metadata.style || ''} onChange={e => handleMetaChange(item._key, 'style', e.target.value)}>
                                      <option value="">Select…</option>
                                      {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Dimensions (inches)</label>
                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                      <input type="number" step="0.5" min="0" placeholder='W"' style={{ width: 72 }} value={item.metadata.dim_w || ''}
                                        onChange={e => handleMetaChange(item._key, 'dim_w', e.target.value)} />
                                      <span className="cr-hint">×</span>
                                      <input type="number" step="0.5" min="0" placeholder='D"' style={{ width: 72 }} value={item.metadata.dim_d || ''}
                                        onChange={e => handleMetaChange(item._key, 'dim_d', e.target.value)} />
                                      <span className="cr-hint">×</span>
                                      <input type="number" step="0.5" min="0" placeholder='H"' style={{ width: 72 }} value={item.metadata.dim_h || ''}
                                        onChange={e => handleMetaChange(item._key, 'dim_h', e.target.value)} />
                                      <span className="cr-hint" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>W × D × H</span>
                                    </div>
                                  </div>
                                  <div className="cr-field">
                                    <label>Condition</label>
                                    <select value={item.metadata.condition || ''} onChange={e => handleMetaChange(item._key, 'condition', e.target.value)}>
                                      <option value="">Select…</option>
                                      {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                    <input type="number" step="1" min="0" placeholder="e.g. 45" value={item.metadata.weight_lbs || ''}
                                      onChange={e => handleMetaChange(item._key, 'weight_lbs', e.target.value)} />
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Notes <span className="cr-hint">(assembly needed, pet home, smoke-free, missing hardware, etc.)</span></label>
                                    <input type="text" value={item.metadata.notes || ''}
                                      onChange={e => handleMetaChange(item._key, 'notes', e.target.value)} />
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                    <div className="cr-shipping-toggle">
                                      <button type="button"
                                        className={`cr-shipping-btn ${!item.metadata.local_only ? 'active ship' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', false)}>
                                        📦 Shipping Allowed
                                      </button>
                                      <button type="button"
                                        className={`cr-shipping-btn ${item.metadata.local_only ? 'active noshipping' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', true)}>
                                        📍 Local Pickup Only
                                      </button>
                                    </div>
                                    {item.metadata.local_only && (
                                      <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* ── Headboards metadata ── */}
                            {item.category === 'Headboards' && (
                              <div className="cr-meta-section cr-span-2">
                                <p className="cr-meta-title">Headboard Details <span className="cr-hint">(for Shopify listing)</span></p>
                                <div className="cr-field-grid">
                                  <div className="cr-field">
                                    <label>Type</label>
                                    <select value={item.metadata.subcategory || ''} onChange={e => handleMetaChange(item._key, 'subcategory', e.target.value)}>
                                      <option value="">Select type…</option>
                                      {HEADBOARD_TYPES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Color / Finish</label>
                                    <input type="text" placeholder="e.g. Dark Walnut" value={item.metadata.color || ''}
                                      onChange={e => handleMetaChange(item._key, 'color', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Material</label>
                                    <select value={item.metadata.material || ''} onChange={e => handleMetaChange(item._key, 'material', e.target.value)}>
                                      <option value="">Select…</option>
                                      {HEADBOARD_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Style</label>
                                    <select value={item.metadata.style || ''} onChange={e => handleMetaChange(item._key, 'style', e.target.value)}>
                                      <option value="">Select…</option>
                                      {HEADBOARD_STYLES.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Dimensions <span className="cr-hint">(W × H)</span></label>
                                    <input type="text" placeholder='e.g. 60" × 48"' value={item.metadata.dimensions || ''}
                                      onChange={e => handleMetaChange(item._key, 'dimensions', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Condition</label>
                                    <select value={item.metadata.condition || ''} onChange={e => handleMetaChange(item._key, 'condition', e.target.value)}>
                                      <option value="">Select…</option>
                                      {HEADBOARD_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                    <input type="number" step="1" min="0" placeholder="e.g. 20" value={item.metadata.weight_lbs || ''}
                                      onChange={e => handleMetaChange(item._key, 'weight_lbs', e.target.value)} />
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Notes <span className="cr-hint">(size compatibility, wall-mount hardware included, etc.)</span></label>
                                    <input type="text" value={item.metadata.notes || ''}
                                      onChange={e => handleMetaChange(item._key, 'notes', e.target.value)} />
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                    <div className="cr-shipping-toggle">
                                      <button type="button"
                                        className={`cr-shipping-btn ${!item.metadata.local_only ? 'active ship' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', false)}>
                                        📦 Shipping Allowed
                                      </button>
                                      <button type="button"
                                        className={`cr-shipping-btn ${item.metadata.local_only ? 'active noshipping' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', true)}>
                                        📍 Local Pickup Only
                                      </button>
                                    </div>
                                    {item.metadata.local_only && (
                                      <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            {/* ── Other metadata ── */}
                            {item.category === 'Other' && (
                              <div className="cr-meta-section cr-span-2">
                                <p className="cr-meta-title">Item Details <span className="cr-hint">(for Shopify listing)</span></p>
                                <div className="cr-field-grid">
                                  <div className="cr-field">
                                    <label>Color</label>
                                    <input type="text" placeholder="e.g. Black" value={item.metadata.color || ''}
                                      onChange={e => handleMetaChange(item._key, 'color', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Material</label>
                                    <select value={item.metadata.material || ''} onChange={e => handleMetaChange(item._key, 'material', e.target.value)}>
                                      <option value="">Select…</option>
                                      {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field">
                                    <label>Dimensions <span className="cr-hint">(W × D × H)</span></label>
                                    <input type="text" placeholder='e.g. 12" × 8" × 4"' value={item.metadata.dimensions || ''}
                                      onChange={e => handleMetaChange(item._key, 'dimensions', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Weight</label>
                                    <input type="text" placeholder="e.g. 2 lbs" value={item.metadata.weight || ''}
                                      onChange={e => handleMetaChange(item._key, 'weight', e.target.value)} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Condition</label>
                                    <select value={item.metadata.condition || ''} onChange={e => handleMetaChange(item._key, 'condition', e.target.value)}>
                                      <option value="">Select…</option>
                                      {OTHER_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                    </select>
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Notes <span className="cr-hint">(missing parts, pet home, smoke-free, needs repair, etc.)</span></label>
                                    <input type="text" placeholder="Any additional details" value={item.metadata.notes || ''}
                                      onChange={e => handleMetaChange(item._key, 'notes', e.target.value)} />
                                  </div>
                                  <div className="cr-field cr-span-2">
                                    <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                    <div className="cr-shipping-toggle">
                                      <button type="button"
                                        className={`cr-shipping-btn ${!item.metadata.local_only ? 'active ship' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', false)}>
                                        📦 Shipping Allowed
                                      </button>
                                      <button type="button"
                                        className={`cr-shipping-btn ${item.metadata.local_only ? 'active noshipping' : ''}`}
                                        onClick={() => handleMetaChange(item._key, 'local_only', true)}>
                                        📍 Local Pickup Only
                                      </button>
                                    </div>
                                    {item.metadata.local_only && (
                                      <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="cr-field">
                              <label>Storage Location <span className="cr-req">*</span></label>
                              <input type="text" value={item.storageLocation}
                                onChange={e => handleItemChange(item._key, 'storageLocation', e.target.value)}
                                required placeholder="Building A, Shelf 12" />
                            </div>
                            {campuses.length > 1 && (
                              <div className="cr-field">
                                <label>Campus</label>
                                <select value={item.campusId || ''}
                                  onChange={e => handleItemChange(item._key, 'campusId', e.target.value)}>
                                  <option value="">Select campus…</option>
                                  {campuses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                              </div>
                            )}
                            <div className="cr-field">
                              <label>
                                Photos <span className="cr-hint">(up to 5)</span>
                                {aiStatus[item._key] === 'analyzing' && (
                                  <span className="cr-ai-badge analyzing"><span className="cr-spinner sm"></span> Analyzing…</span>
                                )}
                                {aiStatus[item._key] === 'done' && (
                                  <span className="cr-ai-badge done">✦ AI filled</span>
                                )}
                                {aiStatus[item._key] === 'error' && (
                                  <span className="cr-ai-badge error">AI unavailable</span>
                                )}
                              </label>
                              <div className="cr-multi-upload">
                                {(imagePreviews[item._key] || []).map((src, i) => (
                                  <div key={i} className="cr-upload-thumb-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                    <div className="cr-upload-thumb">
                                      <img src={src} alt={`Preview ${i + 1}`} />
                                      <button type="button" className="cr-upload-remove" onClick={() => removeItemImage(item._key, i)}
                                        aria-label="Remove photo">&times;</button>
                                      {i === 0 && aiStatus[item._key] !== 'analyzing' && (
                                        <button type="button" className="cr-reanalyze"
                                          onClick={() => analyzeItemImage(item._key, src)}
                                          title="Re-analyze with AI">✦</button>
                                      )}
                                    </div>
                                    <button type="button"
                                      disabled={!!(bgRemoving[item._key] === i)}
                                      style={{ fontSize: 11, padding: '3px 8px', background: bgRemoving[item._key] === i ? '#e5e7eb' : '#f0fdf4', color: bgRemoving[item._key] === i ? '#9ca3af' : '#166534', border: '1px solid #bbf7d0', borderRadius: 6, cursor: bgRemoving[item._key] === i ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                                      onClick={async () => {
                                        const file = (imageFiles[item._key] || [])[i];
                                        if (!file) return;
                                        setBgRemoving(prev => ({ ...prev, [item._key]: i }));
                                        try {
                                          const processed = await removeBackgroundToWhite(file);
                                          const reader = new FileReader();
                                          reader.onloadend = () => {
                                            setImagePreviews(prev => {
                                              const arr = [...(prev[item._key] || [])];
                                              arr[i] = String(reader.result);
                                              return { ...prev, [item._key]: arr };
                                            });
                                          };
                                          reader.readAsDataURL(processed);
                                          setImageFiles(prev => {
                                            const arr = [...(prev[item._key] || [])];
                                            arr[i] = processed;
                                            return { ...prev, [item._key]: arr };
                                          });
                                        } catch (err) {
                                          console.error('Background removal failed:', err);
                                        } finally { setBgRemoving(prev => ({ ...prev, [item._key]: null })); }
                                      }}>
                                      {bgRemoving[item._key] === i ? <><span className="cr-spinner sm"></span></> : '✂'}
                                    </button>
                                  </div>
                                ))}
                                {(imagePreviews[item._key] || []).length < 5 && (
                                  <div className="cr-upload-zone compact add-more">
                                    <input type="file" id={`img-${item._key}`} accept="image/*" multiple
                                      onChange={e => handleItemImage(item._key, e)} className="cr-file-input" />
                                    <label htmlFor={`img-${item._key}`} className="cr-file-label compact">
                                      <div className="cr-upload-prompt compact">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="24" height="24">
                                          <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                        <span className="cr-upload-text">
                                          {(imagePreviews[item._key] || []).length === 0 ? 'Add photos' : 'Add more'}
                                        </span>
                                      </div>
                                    </label>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button type="button" className="cr-add-item-btn" onClick={addItem}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                        <path d="M12 5v14m7-7H5" strokeLinecap="round" />
                      </svg>
                      Add Another Item
                    </button>
                  </fieldset>

                  {message.text && (
                    <div className={`cr-toast ${message.type}`} role="alert">
                      {message.type === 'success' && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                      {message.type === 'error' && (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                          <path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                      {message.text}
                    </div>
                  )}

                  <div className="cr-form-actions" style={{ alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <button type="button" className="cr-btn-secondary" onClick={resetDonationForm}>Cancel</button>
                    <button type="submit" className="cr-btn-primary" disabled={loading}>
                      {loading ? <><span className="cr-spinner"></span>Saving…</> : (
                        <>Record Donation{donationItems.filter(i => i.itemDescription.trim()).length > 1 &&
                          ` (${donationItems.filter(i => i.itemDescription.trim()).length} items)`}</>
                      )}
                    </button>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer', marginLeft: 'auto' }}>
                      <input type="checkbox" checked={saveAsTemplate} onChange={e => setSaveAsTemplate(e.target.checked)} style={{ accentColor: '#16a34a' }} />
                      Save furniture items as templates
                    </label>
                  </div>
                </>
              )}
            </form>
          </div>
        </main>
      )}

      {/* ═══ TAB: INVENTORY ═══ */}
      {tab === 'inventory' && (
        <main className="cr-main">
          <div className="cr-stats-grid four">
            <div className="cr-stat">
              <div className="cr-stat-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="24" height="24">
                  <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4M4 7l8 4M4 7v10l8 4m0-10v10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="cr-stat-num">{stats.inStorage || 0}</span>
              <span className="cr-stat-label">In Storage</span>
            </div>
            <div className="cr-stat">
              <div className="cr-stat-icon blue">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="24" height="24">
                  <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="cr-stat-num">{stats.listed || 0}</span>
              <span className="cr-stat-label">Listed on Store</span>
            </div>
            <div className="cr-stat">
              <div className="cr-stat-icon green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="24" height="24">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="cr-stat-num">{stats.sold || 0}</span>
              <span className="cr-stat-label">Sold</span>
            </div>
            <div className="cr-stat">
              <div className="cr-stat-icon amber">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="24" height="24">
                  <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="cr-stat-num">{stats.donors}</span>
              <span className="cr-stat-label">Active Donors</span>
            </div>
          </div>

          <div className="cr-toolbar">
            <div className="cr-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input type="text" placeholder="Search items, donors, locations…" value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)} />
              {searchQuery && <button className="cr-clear" onClick={() => setSearchQuery('')}>&times;</button>}
            </div>
            <div className="cr-sort-group">
              {[['created_at', 'Recent'], ['date_accepted', 'Date'], ['donor_name', 'Donor']].map(([f, l]) => (
                <button key={f} className={`cr-sort-btn ${sortField === f ? 'on' : ''}`}
                  onClick={() => toggleSort(f)}>
                  {l}{sortField === f && <span>{sortDir === 'asc' ? '↑' : '↓'}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="cr-status-filter">
            {[
              ['all', 'All', stats.total],
              ['in_storage', 'In Storage', stats.inStorage],
              ['listed', 'Listed', stats.listed],
              ['sold', 'Sold', stats.sold],
            ].map(([key, label, count]) => (
              <button key={key}
                className={`cr-status-btn ${statusFilter === key ? 'on' : ''} ${key}`}
                onClick={() => setStatusFilter(key)}>
                {label}
                {count > 0 && <span className="cr-status-count">{count}</span>}
              </button>
            ))}
          </div>

          <div className="cr-category-filter">
            <span className="cr-cat-filter-label">View:</span>
            {[
              ['all', 'All Items'],
              ['clothing', '👕 Clothing'],
              ['other', '📦 Everything Else'],
            ].map(([key, label]) => (
              <button key={key}
                className={`cr-cat-filter-btn ${categoryFilter === key ? 'on' : ''}`}
                onClick={() => setCategoryFilter(key)}>
                {label}
              </button>
            ))}
          </div>

          {allCampuses.length > 1 && (
            <div className="cr-category-filter">
              <span className="cr-cat-filter-label">Campus:</span>
              {[
                ['all', 'All Campuses'],
                ...allCampuses.map(c => [c.id, c.name]),
                ...(rawItems.some(i => !i.campus_id) ? [['none', 'No campus']] : []),
              ].map(([key, label]) => (
                <button key={key}
                  className={`cr-cat-filter-btn ${campusFilter === key ? 'on' : ''}`}
                  onClick={() => setCampusFilter(key)}>
                  {label}
                </button>
              ))}
            </div>
          )}

          {listLoading ? (
            <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading inventory…</p></div>
          ) : items.length === 0 ? (
            <div className="cr-empty">
              <img src="https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400&h=250&fit=crop" alt="Empty room" className="cr-empty-img" />
              <h3>{searchQuery ? 'No matching items' : 'Your inventory is empty'}</h3>
              <p>{searchQuery ? 'Try a different search term.' : 'Start by adding your first donation.'}</p>
              {!searchQuery && <button className="cr-btn-primary sm" onClick={() => setTab('donate')}>Add First Donation</button>}
            </div>
          ) : (
            <ul className="cr-list">
              {items.map(item => {
                const donor = item.donation?.donor;
                const dateAcc = item.donation?.date_accepted;
                const days = daysSince(dateAcc);
                const isExp = expandedItem === item.id;
                const isEditing = editingItem === item.id;

                return (
                  <li key={item.id} className={`cr-card ${isExp ? 'expanded' : ''}`}>
                    <button className="cr-card-header" onClick={() => setExpandedItem(isExp ? null : item.id)} aria-expanded={isExp}>
                      <div className="cr-card-left">
                        {(() => {
                          const images = (item.item_images || []).sort((a, b) => a.display_order - b.display_order);
                          const thumbUrl = images.length > 0 ? images[0].image_url : item.item_image_url;
                          const imageCount = images.length || (item.item_image_url ? 1 : 0);
                          return thumbUrl ? (
                            <div className="cr-card-thumb-wrap">
                              <img src={thumbUrl} alt="" className="cr-card-thumb" loading="lazy" />
                              {imageCount > 1 && <span className="cr-thumb-count">{imageCount}</span>}
                            </div>
                          ) : (
                            <div className="cr-card-thumb placeholder">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="22" height="22">
                                <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4M4 7l8 4M4 7v10l8 4m0-10v10" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                          );
                        })()}
                        <div className="cr-card-info">
                          <strong>{item.item_description}</strong>
                          <span className="cr-card-donor">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="14" height="14">
                              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            {donor?.donor_name || 'Unknown'}
                          </span>
                        </div>
                      </div>
                      <div className="cr-card-right">
                        {item.agreement_type && (
                          <span className={`cr-tag cr-agr-tag ${item.agreement_type}`}>
                            {item.agreement_type === 'consignment' ? '🔄 Consignment' : '🎁 Donation'}
                          </span>
                        )}
                        <span className={`cr-tag status ${item.status || 'in_storage'}`}>{getStatusLabel(item.status)}</span>
                        {item.price && <span className="cr-tag price">${parseFloat(item.price).toFixed(2)}</span>}
                        <span className="cr-tag location">{item.storage_location}</span>
                        {allCampuses.length > 1 && (() => {
                          const campusName = allCampuses.find(c => c.id === item.campus_id)?.name;
                          return (
                            <span className="cr-tag campus" title="Campus"
                              style={campusName
                                ? { background: '#eef2ff', color: '#3730a3' }
                                : { background: '#f3f4f6', color: '#9ca3af' }}>
                              {campusName || 'No campus'}
                            </span>
                          );
                        })()}
                        <span className={`cr-tag age ${days >= 30 ? 'warn' : ''}`}>{days}d</span>
                        {item.notification_sent && <span className="cr-tag sent" title="Notification sent">Sent</span>}
                        {item.donation?.tote_number && (
                          <span className="cr-tag tote" title="Tote number">#{item.donation.tote_number}</span>
                        )}
                        <svg className={`cr-chevron ${isExp ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </button>

                    {isExp && (
                      <div className="cr-card-detail">
                        {isEditing ? (
                          <div className="cr-inline-edit">
                            <div className="cr-field-grid">
                              <div className="cr-field cr-span-2">
                                <label>Description</label>
                                <textarea value={editItemForm.itemDescription}
                                  onChange={e => setEditItemForm(p => ({ ...p, itemDescription: e.target.value }))} rows="3" />
                              </div>
                              <div className="cr-field cr-span-2">
                                <label>Storage Location</label>
                                <input type="text" value={editItemForm.storageLocation}
                                  onChange={e => setEditItemForm(p => ({ ...p, storageLocation: e.target.value }))} />
                              </div>
                              <div className="cr-field cr-span-2">
                                <label>Category</label>
                                <div className="cr-category-pills">
                                  {['Clothing', 'Furniture', 'Electronics', 'Books', 'Headboards', 'Kitchen', 'Bedding', 'Desk & Study', 'Other'].map(cat => (
                                    <button key={cat} type="button"
                                      className={`cr-cat-pill ${editItemForm.category === cat ? 'active' : ''}`}
                                      onClick={() => setEditItemForm(p => ({ ...p, category: p.category === cat ? '' : cat }))}>
                                      {cat}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="cr-field">
                                <label>Consignor Price ($) <span style={{fontWeight:400,color:'#888',fontSize:'0.8em'}}>paid to donor</span></label>
                                <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
                                  <span style={{color:'#555'}}>$</span>
                                  <input type="number" step="0.01" min="0" placeholder="0.00"
                                    value={editItemForm.price}
                                    onChange={e => setEditItemForm(p => ({ ...p, price: e.target.value }))}
                                    style={{width:'120px'}} />
                                </div>
                              </div>
                              <div className="cr-field">
                                <label>Retail Price ($) <span style={{fontWeight:400,color:'#888',fontSize:'0.8em'}}>listed on Shopify</span></label>
                                <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
                                  <span style={{color:'#555'}}>$</span>
                                  <input type="number" step="0.01" min="0" placeholder="0.00"
                                    value={editItemForm.retailPrice || ''}
                                    onChange={e => setEditItemForm(p => ({ ...p, retailPrice: e.target.value }))}
                                    style={{width:'120px'}} />
                                </div>
                              </div>
                              <div className="cr-field cr-span-2">
                                <label>Agreement Type</label>
                                <div className="cr-agreement-toggle">
                                  <button type="button"
                                    className={`cr-agreement-btn donation ${editItemForm.agreementType === 'donation' ? 'active' : ''}`}
                                    onClick={() => setEditItemForm(p => ({ ...p, agreementType: p.agreementType === 'donation' ? '' : 'donation' }))}>
                                    <span className="cr-agreement-icon">🎁</span>Donation
                                  </button>
                                  <button type="button"
                                    className={`cr-agreement-btn consignment ${editItemForm.agreementType === 'consignment' ? 'active' : ''}`}
                                    onClick={() => setEditItemForm(p => ({ ...p, agreementType: p.agreementType === 'consignment' ? '' : 'consignment' }))}>
                                    <span className="cr-agreement-icon">🔄</span>Consignment
                                  </button>
                                </div>
                              </div>
                              {editItemForm.category === 'Clothing' && (
                                <div className="cr-meta-section cr-span-2">
                                  <p className="cr-meta-title">Clothing Details</p>
                                  <div className="cr-field-grid">
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={editItemForm.metadata.subcategory || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Gender</label>
                                      <select value={editItemForm.metadata.gender || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, gender: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Age Group</label>
                                      <select value={editItemForm.metadata.age_group || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, age_group: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_AGE_GROUPS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Size</label>
                                      <select value={editItemForm.metadata.size || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, size: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color</label>
                                      <input type="text" placeholder="e.g. Navy Blue" value={editItemForm.metadata.color || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Brand</label>
                                      <input type="text" placeholder="e.g. Levi's" value={editItemForm.metadata.brand || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, brand: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Fabric</label>
                                      <select value={editItemForm.metadata.fabric || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, fabric: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={editItemForm.metadata.condition || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                      <input type="number" step="0.1" min="0" placeholder="e.g. 1.5" value={editItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                  </div>
                                </div>
                              )}
                              {editItemForm.category === 'Furniture' && (
                                <div className="cr-meta-section cr-span-2">
                                  <p className="cr-meta-title">Furniture Details</p>
                                  <div className="cr-field-grid">
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={editItemForm.metadata.subcategory || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color / Finish</label>
                                      <input type="text" placeholder="e.g. Walnut Brown" value={editItemForm.metadata.color || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material</label>
                                      <select value={editItemForm.metadata.material || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={editItemForm.metadata.style || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Dimensions</label>
                                      <input type="text" placeholder='e.g. 60" × 30" × 36"' value={editItemForm.metadata.dimensions || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, dimensions: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={editItemForm.metadata.condition || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                      <input type="number" step="1" min="0" placeholder="e.g. 45" value={editItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Notes</label>
                                      <input type="text" value={editItemForm.metadata.notes || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, notes: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                      <div className="cr-shipping-toggle">
                                        <button type="button"
                                          className={`cr-shipping-btn ${!editItemForm.metadata.local_only ? 'active ship' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: false } }))}>
                                          📦 Shipping Allowed
                                        </button>
                                        <button type="button"
                                          className={`cr-shipping-btn ${editItemForm.metadata.local_only ? 'active noshipping' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: true } }))}>
                                          📍 Local Pickup Only
                                        </button>
                                      </div>
                                      {editItemForm.metadata.local_only && (
                                        <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {editItemForm.category === 'Headboards' && (
                                <div className="cr-meta-section cr-span-2">
                                  <p className="cr-meta-title">Headboard Details</p>
                                  <div className="cr-field-grid">
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={editItemForm.metadata.subcategory || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {HEADBOARD_TYPES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color / Finish</label>
                                      <input type="text" placeholder="e.g. Dark Walnut" value={editItemForm.metadata.color || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material</label>
                                      <select value={editItemForm.metadata.material || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {HEADBOARD_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={editItemForm.metadata.style || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {HEADBOARD_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Dimensions <span className="cr-hint">(W × H)</span></label>
                                      <input type="text" placeholder='e.g. 60" × 48"' value={editItemForm.metadata.dimensions || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, dimensions: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={editItemForm.metadata.condition || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {HEADBOARD_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs) <span className="cr-hint">(for shipping rates)</span></label>
                                      <input type="number" step="1" min="0" placeholder="e.g. 20" value={editItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Notes</label>
                                      <input type="text" value={editItemForm.metadata.notes || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, notes: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                      <div className="cr-shipping-toggle">
                                        <button type="button"
                                          className={`cr-shipping-btn ${!editItemForm.metadata.local_only ? 'active ship' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: false } }))}>
                                          📦 Shipping Allowed
                                        </button>
                                        <button type="button"
                                          className={`cr-shipping-btn ${editItemForm.metadata.local_only ? 'active noshipping' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: true } }))}>
                                          📍 Local Pickup Only
                                        </button>
                                      </div>
                                      {editItemForm.metadata.local_only && (
                                        <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {editItemForm.category === 'Other' && (
                                <div className="cr-meta-section cr-span-2">
                                  <p className="cr-meta-title">Item Details</p>
                                  <div className="cr-field-grid">
                                    <div className="cr-field">
                                      <label>Color</label>
                                      <input type="text" placeholder="e.g. Black" value={editItemForm.metadata.color || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material</label>
                                      <select value={editItemForm.metadata.material || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Dimensions <span className="cr-hint">(W × D × H)</span></label>
                                      <input type="text" placeholder='e.g. 12" × 8" × 4"' value={editItemForm.metadata.dimensions || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, dimensions: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight</label>
                                      <input type="text" placeholder="e.g. 2 lbs" value={editItemForm.metadata.weight || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, weight: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition</label>
                                      <select value={editItemForm.metadata.condition || ''} onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {OTHER_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Notes <span className="cr-hint">(missing parts, pet home, smoke-free, needs repair, etc.)</span></label>
                                      <input type="text" placeholder="Any additional details" value={editItemForm.metadata.notes || ''}
                                        onChange={e => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, notes: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Shipping <span className="cr-hint">(controls buyer checkout options)</span></label>
                                      <div className="cr-shipping-toggle">
                                        <button type="button"
                                          className={`cr-shipping-btn ${!editItemForm.metadata.local_only ? 'active ship' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: false } }))}>
                                          📦 Shipping Allowed
                                        </button>
                                        <button type="button"
                                          className={`cr-shipping-btn ${editItemForm.metadata.local_only ? 'active noshipping' : ''}`}
                                          onClick={() => setEditItemForm(p => ({ ...p, metadata: { ...p.metadata, local_only: true } }))}>
                                          📍 Local Pickup Only
                                        </button>
                                      </div>
                                      {editItemForm.metadata.local_only && (
                                        <span className="cr-hint cr-noshipping-hint">Shipping will be disabled at Shopify checkout for this item</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="cr-detail-actions">
                              <button className="cr-act edit" onClick={saveEditItem}>Save</button>
                              <button className="cr-act" onClick={() => setEditingItem(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="cr-detail-grid">
                              <div><span className="cr-detail-label">Donor</span><span>{donor?.donor_name}</span></div>
                              <div><span className="cr-detail-label">Address</span><span>{donor?.address}</span></div>
                              <div><span className="cr-detail-label">Phone</span><span>{donor?.phone_number}</span></div>
                              {donor?.donor_email && <div><span className="cr-detail-label">Email</span><span>{donor?.donor_email}</span></div>}
                              <div><span className="cr-detail-label">Date Accepted</span><span>{formatDate(dateAcc)}</span></div>
                              {allCampuses.length > 1 && (
                                <div><span className="cr-detail-label">Campus</span>
                                  <span>{allCampuses.find(c => c.id === item.campus_id)?.name || '—'}</span>
                                </div>
                              )}
                              <div><span className="cr-detail-label">Agreement</span>
                                <span className={`cr-agr-inline ${item.agreement_type || 'none'}`}>
                                  {item.agreement_type === 'consignment' ? '🔄 Consignment' : item.agreement_type === 'donation' ? '🎁 Donation' : '—'}
                                </span>
                              </div>
                              <div><span className="cr-detail-label">Notification</span>
                                <span>{item.notification_sent ? `Sent ${formatDate(item.notification_sent.split('T')[0])}` : donor?.donor_email ? 'Pending' : 'No email on file'}</span>
                              </div>
                            </div>
                            {(() => {
                              const images = (item.item_images || []).sort((a, b) => a.display_order - b.display_order);
                              const allUrls = images.length > 0
                                ? images.map(img => img.image_url)
                                : (item.item_image_url ? [item.item_image_url] : []);
                              return allUrls.length > 0 && (
                                <div className={`cr-detail-photos ${allUrls.length === 1 ? 'single' : ''}`}>
                                  {allUrls.map((url, i) => (
                                    <img key={i} src={url} alt={`${item.item_description} photo ${i + 1}`} loading="lazy" />
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Shopify publish form (inline) */}
                            {publishingItem === item.id && (
                              <div className="cr-publish-form">
                                <h4 className="cr-publish-title">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                                    <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  Publish to Shopify Store
                                </h4>

                                {/* Pre-publish checklist */}
                                <div className="cr-publish-checklist">
                                  <div className={`cr-check-row ${item.category ? 'ok' : 'warn'}`}>
                                    <span className="cr-check-icon">{item.category ? '✓' : '⚠'}</span>
                                    <span>Category: <strong>{item.category || 'Not set — item will publish as "Donated Item" with no collection tags'}</strong></span>
                                  </div>
                                  <div className={`cr-check-row ${item.agreement_type ? 'ok' : 'warn'}`}>
                                    <span className="cr-check-icon">{item.agreement_type ? '✓' : '⚠'}</span>
                                    <span>Agreement type: <strong>{item.agreement_type || 'Not set'}</strong></span>
                                  </div>
                                  {item.category === 'Clothing' && (
                                    <div className={`cr-check-row ${item.metadata?.gender ? 'ok' : 'warn'}`}>
                                      <span className="cr-check-icon">{item.metadata?.gender ? '✓' : '⚠'}</span>
                                      <span>Gender: <strong>{item.metadata?.gender || 'Not set — item won\'t appear in Men\'s or Women\'s collections'}</strong></span>
                                    </div>
                                  )}
                                  {item.category === 'Clothing' && (
                                    <div className={`cr-check-row ${item.metadata?.size ? 'ok' : 'warn'}`}>
                                      <span className="cr-check-icon">{item.metadata?.size ? '✓' : '⚠'}</span>
                                      <span>Size: <strong>{item.metadata?.size || 'Not set'}</strong></span>
                                    </div>
                                  )}
                                  {(item.category === 'Clothing' || item.category === 'Furniture' || item.category === 'Headboards') && (
                                    <div className={`cr-check-row ${item.metadata?.weight_lbs ? 'ok' : 'warn'}`}>
                                      <span className="cr-check-icon">{item.metadata?.weight_lbs ? '✓' : '⚠'}</span>
                                      <span>Weight: <strong>{item.metadata?.weight_lbs ? `${item.metadata.weight_lbs} lbs` : 'Not set — carrier-calculated shipping will be inaccurate'}</strong></span>
                                    </div>
                                  )}
                                  {(item.category === 'Furniture' || item.category === 'Headboards') && (
                                    <div className={`cr-check-row ${item.metadata?.local_only ? 'noshipping' : 'ok'}`}>
                                      <span className="cr-check-icon">{item.metadata?.local_only ? '📍' : '📦'}</span>
                                      <span>Shipping: <strong>{item.metadata?.local_only ? 'Local Pickup Only — shipping disabled at checkout' : 'Allowed — carrier-calculated rates apply'}</strong></span>
                                    </div>
                                  )}
                                  {(!item.category || (item.category === 'Clothing' && !item.metadata?.gender)) && (
                                    <p className="cr-check-hint">⚠ Edit this item first to fill in missing fields, then publish.</p>
                                  )}
                                </div>

                                <div className="cr-field-grid">
                                  <div className="cr-field">
                                    <label>Listing Title</label>
                                    <input type="text" value={publishForm.title}
                                      onChange={e => setPublishForm(p => ({ ...p, title: e.target.value }))}
                                      placeholder={item.item_description} />
                                  </div>
                                  <div className="cr-field">
                                    <label>Price <span className="cr-req">*</span></label>
                                    <div className="cr-price-row">
                                      <div className="cr-price-input">
                                        <span className="cr-price-prefix">$</span>
                                        <input type="number" step="0.01" min="0" value={publishForm.price}
                                          onChange={e => setPublishForm(p => ({ ...p, price: e.target.value }))}
                                          placeholder="0.00" required />
                                      </div>
                                      <button type="button" className="cr-act cr-suggest-btn"
                                        onClick={() => suggestPrice(item.id)}
                                        disabled={priceLoading}>
                                        {priceLoading
                                          ? <><span className="cr-spinner sm"></span> Thinking…</>
                                          : <>✦ Suggest Price</>}
                                      </button>
                                    </div>
                                    {priceSuggestion && priceSuggestion.forItem === item.id && !priceSuggestion.error && (
                                      <div className="cr-price-suggestion">
                                        <div className="cr-price-suggestion-header">
                                          <span className="cr-price-suggestion-badge">✦ AI Price Suggestion</span>
                                          <span className="cr-price-suggestion-range">
                                            Range: ${priceSuggestion.price_range.low.toFixed(2)} – ${priceSuggestion.price_range.high.toFixed(2)}
                                          </span>
                                        </div>
                                        <div className="cr-price-suggestion-main">
                                          <span className="cr-price-suggestion-value">${priceSuggestion.suggested_price.toFixed(2)}</span>
                                          <button type="button" className="cr-act edit cr-price-accept"
                                            onClick={() => setPublishForm(p => ({ ...p, price: priceSuggestion.suggested_price.toFixed(2) }))}>
                                            Use This Price
                                          </button>
                                        </div>
                                        <p className="cr-price-suggestion-rationale">{priceSuggestion.rationale}</p>
                                        {priceSuggestion.floor_price > 0 && (
                                          <p className="cr-price-suggestion-floor">Floor: ${priceSuggestion.floor_price.toFixed(2)} (condition-based minimum)</p>
                                        )}
                                      </div>
                                    )}
                                    {priceSuggestion?.error && priceSuggestion.forItem === item.id && (
                                      <p className="cr-price-suggestion-error">Could not get suggestion: {priceSuggestion.error}</p>
                                    )}
                                  </div>
                                  <div className="cr-field" style={{marginTop:'12px'}}>
                                    <label>Original Retail Price <span style={{fontWeight:'normal',color:'#6b7280',fontSize:'13px'}}>(optional — shows as struck-through on store)</span></label>
                                    <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                                      <div className="cr-price-input" style={{flex:1}}>
                                        <span className="cr-price-prefix">$</span>
                                        <input type="number" step="0.01" min="0" value={publishForm.compareAtPrice}
                                          onChange={e => setPublishForm(p => ({ ...p, compareAtPrice: e.target.value }))}
                                          placeholder="e.g. 89.99" />
                                      </div>
                                      <button type="button" className="cr-act cr-suggest-btn"
                                        onClick={() => lookupRetailPrice(item.id)}
                                        disabled={retailLookup?.loading && retailLookup?.forItem === item.id}>
                                        {retailLookup?.loading && retailLookup?.forItem === item.id
                                          ? <><span className="cr-spinner sm"></span> Looking up…</>
                                          : <>🔍 Look Up</>}
                                      </button>
                                    </div>
                                    {retailLookup && retailLookup.forItem === item.id && !retailLookup.loading && (
                                      <div className="cr-price-suggestion" style={{marginTop:'8px'}}>
                                        {retailLookup.error ? (
                                          <p style={{color:'#dc2626',fontSize:'13px',margin:0}}>{retailLookup.error}</p>
                                        ) : (
                                          <>
                                            <div className="cr-price-suggestion-header">
                                              <span className="cr-price-suggestion-badge">🔍 Identified as: {retailLookup.productName}</span>
                                            </div>
                                            {retailLookup.results.length === 0 ? (
                                              <p style={{fontSize:'13px',color:'#6b7280',margin:'4px 0 0'}}>No retail prices found — enter manually above.</p>
                                            ) : (
                                              <div style={{display:'flex',flexDirection:'column',gap:'6px',marginTop:'8px'}}>
                                                {retailLookup.results.map((r, i) => (
                                                  <div key={i} style={{display:'flex',alignItems:'center',gap:'8px',background:'#f9fafb',borderRadius:'6px',padding:'8px 10px'}}>
                                                    <span style={{fontWeight:600,color:'#16a34a',minWidth:'56px'}}>${r.price.toFixed(2)}</span>
                                                    <span style={{fontSize:'12px',color:'#6b7280',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.retailer}</span>
                                                    {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{fontSize:'12px',color:'#2563eb',flexShrink:0}}>View ↗</a>}
                                                    <button type="button" className="cr-act edit" style={{fontSize:'12px',padding:'2px 10px',flexShrink:0}}
                                                      onClick={() => setPublishForm(p => ({ ...p, compareAtPrice: r.price.toFixed(2) }))}>
                                                      Use
                                                    </button>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="cr-detail-actions">
                                  <button className="cr-act publish" onClick={publishToShopify} disabled={publishLoading || !publishForm.price}>
                                    {publishLoading ? 'Publishing…' : 'Publish to Store'}
                                  </button>
                                  <button className="cr-act" onClick={cancelPublish}>Cancel</button>
                                </div>
                              </div>
                            )}

                            {/* Shopify listing info (for listed items) */}
                            {item.status === 'listed' && item.shopify_product_id && publishingItem !== item.id && (
                              <div className="cr-shopify-info">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="16" height="16">
                                  <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Listed on Shopify &middot; ${parseFloat(item.price).toFixed(2)}
                                {item.shopify_product_id && <span className="cr-shopify-id"> &middot; Product #{item.shopify_product_id}</span>}
                              </div>
                            )}

                            {/* Original retail price panel (for listed items) */}
                            {item.status === 'listed' && item.shopify_product_id && publishingItem !== item.id && (
                              <div style={{marginTop:'10px',padding:'12px',background:'#f8fafc',borderRadius:'8px',border:'1px solid #e2e8f0'}}>
                                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px',flexWrap:'wrap'}}>
                                  <span style={{fontSize:'13px',color:'#374151',fontWeight:500}}>
                                    Original Retail Price:&nbsp;
                                    {item.compare_at_price
                                      ? <span style={{color:'#16a34a',fontWeight:700}}>${parseFloat(item.compare_at_price).toFixed(2)}</span>
                                      : <span style={{color:'#9ca3af'}}>Not set</span>}
                                  </span>
                                  <button type="button" className="cr-act edit" style={{fontSize:'12px',padding:'3px 12px'}}
                                    onClick={() => {
                                      setRetailLookup(prev =>
                                        prev?.forItem === item.id && !prev?.loading ? null
                                        : { loading: false, forItem: item.id, productName: null, results: [], error: null }
                                      );
                                    }}>
                                    {item.compare_at_price ? 'Update Retail Price' : 'Set Retail Price'}
                                  </button>
                                </div>

                                {retailLookup?.forItem === item.id && !publishingItem && (
                                  <div style={{marginTop:'10px'}}>
                                    <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                                      <div className="cr-price-input" style={{flex:1}}>
                                        <span className="cr-price-prefix">$</span>
                                        <input type="number" step="0.01" min="0"
                                          id={`cap-${item.id}`}
                                          defaultValue={item.compare_at_price || ''}
                                          placeholder="e.g. 89.99" />
                                      </div>
                                      <button type="button" className="cr-act cr-suggest-btn"
                                        onClick={() => lookupRetailPrice(item.id)}
                                        disabled={retailLookup?.loading}>
                                        {retailLookup?.loading
                                          ? <><span className="cr-spinner sm"></span> Looking up…</>
                                          : <>🔍 Look Up</>}
                                      </button>
                                      <button type="button" className="cr-act publish"
                                        style={{fontSize:'13px',padding:'4px 14px'}}
                                        disabled={compareAtSaving === item.id}
                                        onClick={() => {
                                          const val = parseFloat(document.getElementById(`cap-${item.id}`)?.value);
                                          if (!val || val <= 0) { alert('Enter a valid price'); return; }
                                          saveCompareAtPrice(item.id, val);
                                        }}>
                                        {compareAtSaving === item.id ? 'Saving…' : 'Save'}
                                      </button>
                                    </div>

                                    {!retailLookup.loading && retailLookup.results.length > 0 && (
                                      <div style={{marginTop:'8px',display:'flex',flexDirection:'column',gap:'5px'}}>
                                        <span style={{fontSize:'12px',color:'#6b7280'}}>Identified as: <strong>{retailLookup.productName}</strong> — click a price to use it:</span>
                                        {retailLookup.results.map((r, i) => (
                                          <div key={i} style={{display:'flex',alignItems:'center',gap:'8px',background:'#fff',borderRadius:'6px',padding:'7px 10px',border:'1px solid #e5e7eb'}}>
                                            <span style={{fontWeight:700,color:'#16a34a',minWidth:'56px'}}>${r.price.toFixed(2)}</span>
                                            <span style={{fontSize:'12px',color:'#6b7280',flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.retailer}</span>
                                            {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{fontSize:'12px',color:'#2563eb',flexShrink:0}}>View ↗</a>}
                                            <button type="button" className="cr-act edit" style={{fontSize:'12px',padding:'2px 10px',flexShrink:0}}
                                              onClick={() => {
                                                const inp = document.getElementById(`cap-${item.id}`);
                                                if (inp) inp.value = r.price.toFixed(2);
                                              }}>
                                              Use
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {!retailLookup.loading && retailLookup.error && (
                                      <p style={{color:'#dc2626',fontSize:'13px',margin:'6px 0 0'}}>{retailLookup.error}</p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Sold info */}
                            {item.status === 'sold' && (
                              <div className="cr-sold-info">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} width="16" height="16">
                                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Sold{item.sold_at ? ` on ${formatDate(item.sold_at.split('T')[0])}` : ''}
                                {item.price && ` for $${parseFloat(item.price).toFixed(2)}`}
                                {item.shopify_order_id && <span> &middot; Order #{item.shopify_order_id}</span>}
                              </div>
                            )}

                            <div className="cr-detail-actions">
                              {/* Publish button — only for in_storage items */}
                              {(item.status === 'in_storage' || !item.status) && publishingItem !== item.id && item.category !== 'Clothing' && (
                                <button className="cr-act publish" onClick={() => startPublish(item)}>
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                    <path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  Publish to Store
                                </button>
                              )}

                              {/* Unlist button — only for listed items */}
                              {item.status === 'listed' && (
                                <button className="cr-act danger" onClick={() => unlistFromShopify(item)}
                                  disabled={unlistingItem === item.id}>
                                  {unlistingItem === item.id ? 'Unlisting…' : 'Unlist from Store'}
                                </button>
                              )}

                              {/* Edit — not available for sold items */}
                              {item.status !== 'sold' && (
                                <button className="cr-act edit" onClick={() => startEditItem(item)}>
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" strokeLinecap="round" />
                                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  Edit
                                </button>
                              )}

                              {deleteConfirm === item.id ? (
                                <span className="cr-confirm-delete">
                                  Delete this item?
                                  <button className="cr-act danger" onClick={() => handleDeleteItem(item.id)}>Yes, delete</button>
                                  <button className="cr-act" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                                </span>
                              ) : (
                                item.status !== 'sold' && item.status !== 'listed' && (
                                  <button className="cr-act danger" onClick={() => setDeleteConfirm(item.id)}>
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                      <path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    Delete
                                  </button>
                                )
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      )}

      {/* ═══ TAB: DONORS ═══ */}
      {tab === 'donors' && (
        <main className="cr-main">
          <div className="cr-sub-tabs">
            <button className={`cr-sub-tab ${donorSubTab === 'donors' ? 'active' : ''}`}
              onClick={() => setDonorSubTab('donors')}>
              Donors
            </button>
            <button className={`cr-sub-tab ${donorSubTab === 'agreements' ? 'active' : ''}`}
              onClick={() => setDonorSubTab('agreements')}>
              Agreements
              {agreements.length > 0 && <span className="cr-sub-tab-count">{agreements.length}</span>}
            </button>
            <button className={`cr-sub-tab ${donorSubTab === 'payouts' ? 'active' : ''}`}
              onClick={() => setDonorSubTab('payouts')}>
              Payouts
              {payouts.filter(p => !p.payout_paid).length > 0 && (
                <span className="cr-sub-tab-count warn">{payouts.filter(p => !p.payout_paid).length}</span>
              )}
            </button>
          </div>

          {donorSubTab === 'donors' && (<>
          <div className="cr-toolbar">
            <div className="cr-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input type="text" placeholder="Search donors…" value={donorSearchQuery}
                onChange={e => setDonorSearchQuery(e.target.value)} />
              {donorSearchQuery && <button className="cr-clear" onClick={() => setDonorSearchQuery('')}>&times;</button>}
            </div>
          </div>

          {donorsLoading ? (
            <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading donors…</p></div>
          ) : donors.length === 0 ? (
            <div className="cr-empty">
              <h3>{donorSearchQuery ? 'No matching donors' : 'No donors yet'}</h3>
              <p>{donorSearchQuery ? 'Try a different search term.' : 'Donors are created when you record a donation.'}</p>
            </div>
          ) : (
            <ul className="cr-list">
              {donors.map(donor => {
                const totalDonations = donor.donations?.length || 0;
                const totalItems = donor.donations?.reduce((sum, d) => sum + (d.donation_items?.length || 0), 0) || 0;
                const isExp = expandedDonor === donor.id;
                const isEditing = editingDonor === donor.id;

                return (
                  <li key={donor.id} className={`cr-card ${isExp ? 'expanded' : ''}`}>
                    <button className="cr-card-header" onClick={() => {
                      setExpandedDonor(isExp ? null : donor.id);
                      if (!isExp) fetchDonorDonations(donor.id);
                    }} aria-expanded={isExp}>
                      <div className="cr-card-left">
                        <div className="cr-donor-avatar">{donor.donor_name.charAt(0).toUpperCase()}</div>
                        <div className="cr-card-info">
                          <strong>{donor.donor_name}</strong>
                          <span className="cr-card-donor">{donor.donor_email || donor.phone_number}</span>
                        </div>
                      </div>
                      <div className="cr-card-right">
                        <ParticipationBadge status={donor.participation_status} />
                        <span className="cr-tag location">{totalDonations} visit{totalDonations !== 1 ? 's' : ''}</span>
                        <span className="cr-tag age">{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
                        <svg className={`cr-chevron ${isExp ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </button>

                    {isExp && (
                      <div className="cr-card-detail">
                        {isEditing ? (
                          <div className="cr-inline-edit">
                            <div className="cr-field-grid">
                              <div className="cr-field"><label>Name</label>
                                <input type="text" value={editDonorForm.donorName}
                                  onChange={e => setEditDonorForm(p => ({ ...p, donorName: e.target.value }))} />
                              </div>
                              <div className="cr-field"><label>Email</label>
                                <input type="email" value={editDonorForm.donorEmail}
                                  onChange={e => setEditDonorForm(p => ({ ...p, donorEmail: e.target.value }))} />
                              </div>
                              <div className="cr-field cr-span-2"><label>Address</label>
                                <textarea value={editDonorForm.address} rows="2"
                                  onChange={e => setEditDonorForm(p => ({ ...p, address: e.target.value }))} />
                              </div>
                              <div className="cr-field"><label>Phone</label>
                                <input type="tel" value={editDonorForm.phoneNumber}
                                  onChange={e => setEditDonorForm(p => ({ ...p, phoneNumber: formatPhone(e.target.value) }))} />
                              </div>
                            </div>
                            <div className="cr-detail-actions">
                              <button className="cr-act edit" onClick={saveEditDonor}>Save</button>
                              <button className="cr-act" onClick={() => setEditingDonor(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="cr-detail-grid">
                              <div><span className="cr-detail-label">Address</span><span>{donor.address}</span></div>
                              <div><span className="cr-detail-label">Phone</span><span>{donor.phone_number}</span></div>
                              {donor.donor_email && <div><span className="cr-detail-label">Email</span><span>{donor.donor_email}</span></div>}
                              <div><span className="cr-detail-label">Member Since</span><span>{formatDate(donor.created_at?.split('T')[0])}</span></div>
                            </div>

                            {/* ── Participation Agreement Section ── */}
                            <div className="cr-waiver-section">
                              <h4 className="cr-history-title">Participation Agreement</h4>
                              <div className="cr-agreement-row">
                                <ParticipationBadge status={donor.participation_status} large />
                                {(!donor.participation_status || donor.participation_status === 'pending') && donor.donor_email && (
                                  <a
                                    className="cr-act edit cr-send-agreement"
                                    href={`mailto:${donor.donor_email}?subject=Campus%20Reclaimed%20Participation%20Agreement&body=Hi%20${encodeURIComponent(donor.donor_name.split(' ')[0])}%2C%0A%0APlease%20complete%20your%20Campus%20Reclaimed%20Participation%20Agreement%20at%20the%20link%20below%20before%20dropping%20off%20your%20items.%0A%0Ahttps%3A%2F%2F92mauwn4py.us-east-1.awsapprunner.com%2Fagreement%0A%0AThanks!`}
                                  >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" strokeLinecap="round" strokeLinejoin="round" />
                                      <path d="M22 6l-10 7L2 6" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    Send Agreement
                                  </a>
                                )}
                                {donor.participation_status && donor.participation_status !== 'pending' && (
                                  <span className="cr-agreement-complete">Agreement on file ✓</span>
                                )}
                              </div>
                              {/* Waiver PDFs (from older system) */}
                              {donorWaivers[donor.id] && donorWaivers[donor.id].length > 0 && (
                                <div className="cr-waiver-list">
                                  {donorWaivers[donor.id].map(w => (
                                    <div key={w.id} className="cr-waiver-entry">
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="16" height="16">
                                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                      <span className="cr-waiver-date">Signed {formatDate(w.signed_at?.split('T')[0])}</span>
                                      <a href={w.waiver_url} target="_blank" rel="noopener noreferrer" className="cr-act edit cr-waiver-link">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="14" height="14">
                                          <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                        View PDF
                                      </a>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {donorDonations[donor.id] && (
                              <div className="cr-donation-history">
                                <h4 className="cr-history-title">Donation History</h4>
                                {donorDonations[donor.id].length === 0 ? (
                                  <p className="cr-history-empty">No donations recorded yet.</p>
                                ) : (
                                  <div className="cr-history-list">
                                    {donorDonations[donor.id].map(donation => (
                                      <div key={donation.id} className="cr-history-entry">
                                        <div className="cr-history-date">
                                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="14" height="14">
                                            <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                                          </svg>
                                          {formatDate(donation.date_accepted)}
                                        </div>
                                        <ul className="cr-history-items">
                                          {(donation.donation_items || []).map(di => (
                                            <li key={di.id}>
                                              <span className="cr-history-item-desc">{di.item_description}</span>
                                              <span className="cr-tag location sm">{di.storage_location}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="cr-detail-actions">
                              <button className="cr-act edit" onClick={() => startDonationForDonor(donor)}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                  <path d="M12 5v14m7-7H5" strokeLinecap="round" />
                                </svg>
                                New Donation
                              </button>
                              <button className="cr-act edit" onClick={() => startEditDonor(donor)}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="15" height="15">
                                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" strokeLinecap="round" />
                                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                Edit Info
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          </>)}

          {donorSubTab === 'agreements' && (
            <div className="cr-agreements-panel">
              <div className="cr-toolbar cr-agreements-toolbar">
                <div className="cr-search">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="18" height="18">
                    <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                  </svg>
                  <input type="text" placeholder="Search by name or email…" value={agreementSearch}
                    onChange={e => setAgreementSearch(e.target.value)} />
                  {agreementSearch && <button className="cr-clear" onClick={() => setAgreementSearch('')}>&times;</button>}
                </div>
                <div className="cr-agreement-filters">
                  {['all', 'consignment', 'donation'].map(f => (
                    <button key={f}
                      className={`cr-filter-btn ${agreementTypeFilter === f ? 'active' : ''}`}
                      onClick={() => setAgreementTypeFilter(f)}>
                      {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
                <button className="cr-act edit cr-refresh-btn" onClick={fetchAgreements} disabled={agreementsLoading}>
                  {agreementsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
                </button>
              </div>

              {agreementsLoading ? (
                <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading agreements…</p></div>
              ) : (() => {
                const q = agreementSearch.trim().toLowerCase();
                const filtered = agreements.filter(a => {
                  const matchesSearch = !q ||
                    (a.first_name + ' ' + a.last_name).toLowerCase().includes(q) ||
                    (a.email || '').toLowerCase().includes(q) ||
                    (a.phone || '').includes(q);
                  const matchesType = agreementTypeFilter === 'all' || a.agreement_type === agreementTypeFilter;
                  return matchesSearch && matchesType;
                });
                if (filtered.length === 0) return (
                  <div className="cr-empty">
                    <h3>{agreements.length === 0 ? 'No agreements yet' : 'No matching agreements'}</h3>
                    <p>{agreements.length === 0 ? 'Submitted agreements will appear here.' : 'Try adjusting your search or filter.'}</p>
                  </div>
                );
                return (
                  <div className="cr-agreements-table-wrap">
                    <table className="cr-agreements-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Type</th>
                          <th>Submitted</th>
                          <th>Agreement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(a => (
                          <tr key={a.id}>
                            <td><strong>{a.first_name}{a.mi ? ' ' + a.mi + '.' : ''} {a.last_name}</strong></td>
                            <td>{a.email || '—'}</td>
                            <td>{a.phone || '—'}</td>
                            <td>
                              <span className={`cr-tag ${a.agreement_type === 'consignment' ? 'consignment' : 'donation'}`}>
                                {a.agreement_type === 'consignment' ? '🔄 Consignment' : '🎁 Donation'}
                              </span>
                            </td>
                            <td className="cr-agreements-date">
                              {a.submitted_at ? new Date(a.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                            </td>
                            <td>
                              {a.pdf_url ? (
                                <a href={a.pdf_url} target="_blank" rel="noopener noreferrer"
                                  className="cr-act edit cr-waiver-link">
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="13" height="13">
                                    <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  View PDF
                                </a>
                              ) : <span className="cr-hint">No PDF</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="cr-agreements-count">{filtered.length} agreement{filtered.length !== 1 ? 's' : ''}{agreementTypeFilter !== 'all' ? ' (' + agreementTypeFilter + ')' : ''}</p>
                  </div>
                );
              })()}
            </div>
          )}
          {donorSubTab === 'payouts' && (
            <div className="cr-payouts-panel">
              <div className="cr-toolbar" style={{flexWrap:'wrap',gap:'8px'}}>
                <div className="cr-payout-filter">
                  {[['unpaid', 'Unpaid'], ['paid', 'Paid'], ['all', 'All']].map(([val, label]) => (
                    <button key={val}
                      className={`cr-filter-btn ${payoutFilter === val ? 'active' : ''}`}
                      onClick={() => setPayoutFilter(val)}>
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="🔍 Search by name, item, email…"
                  value={payoutSearch}
                  onChange={e => setPayoutSearch(e.target.value)}
                  style={{flex:'1',minWidth:'180px',padding:'6px 10px',border:'1px solid #ddd',borderRadius:'6px',fontSize:'0.9em'}}
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="cr-act edit cr-refresh-btn" onClick={exportPayoutsCSV} disabled={payouts.length === 0} title="Download CSV">
                    ⬇ Export CSV
                  </button>
                  <button className="cr-act edit cr-refresh-btn" onClick={fetchPayouts} disabled={payoutsLoading}>
                    {payoutsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
                  </button>
                </div>
              </div>

              {payoutsLoading ? (
                <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading payouts…</p></div>
              ) : (() => {
                const searchLower = payoutSearch.trim().toLowerCase();
                const filtered = payouts.filter(p => {
                  if (payoutFilter === 'unpaid' && p.payout_paid)  return false;
                  if (payoutFilter === 'paid'   && !p.payout_paid) return false;
                  if (!searchLower) return true;
                  const donor = p.donation?.donor;
                  return (
                    (donor?.donor_name  || '').toLowerCase().includes(searchLower) ||
                    (donor?.donor_email || '').toLowerCase().includes(searchLower) ||
                    (p.item_description || '').toLowerCase().includes(searchLower) ||
                    (p.buyer_name       || '').toLowerCase().includes(searchLower) ||
                    (p.venmo_handle     || '').toLowerCase().includes(searchLower)
                  );
                });

                if (filtered.length === 0) return (
                  <div className="cr-empty">
                    <h3>{payouts.length === 0 ? 'No consignment sales yet' : `No ${payoutFilter} payouts`}</h3>
                    <p>{payouts.length === 0 ? 'Payouts appear here when consignment items are sold.' : 'Try a different filter.'}</p>
                  </div>
                );

                const totalOwed = filtered.filter(p => !p.payout_paid && p.agreement_type !== 'donation')
                  .reduce((sum, p) => {
                    const override = p.payout_override != null ? parseFloat(p.payout_override) : null;
                    const sale = parseFloat(p.shopify_payout || p.price || 0);
                    const pct  = parseFloat(p.payout_percentage || 20);
                    return sum + (override != null ? override : (sale * pct / 100));
                  }, 0);

                return (
                  <>
                    {payoutFilter !== 'paid' && (
                      <div className="cr-payout-summary">
                        <span>Total outstanding: <strong>${totalOwed.toFixed(2)}</strong></span>
                        <span className="cr-hint">{filtered.filter(p => !p.payout_paid).length} unpaid item{filtered.filter(p => !p.payout_paid).length !== 1 ? 's' : ''}</span>
                      </div>
                    )}
                    <div className="cr-payout-list">
                      {filtered.map(p => {
                        const donor       = p.donation?.donor;
                        const isDonation  = p.agreement_type === 'donation';
                        const saleAmount  = parseFloat(p.shopify_payout || p.price || 0);
                        const pct         = parseFloat(p.payout_percentage || 20);
                        const calculated  = (saleAmount * pct / 100).toFixed(2);
                        const hasOverride = p.payout_override != null && p.payout_override !== '';
                        const amountOwed  = hasOverride ? parseFloat(p.payout_override).toFixed(2) : calculated;
                        const isPaid      = !!p.payout_paid;

                        return (
                          <div key={p.id} className={`cr-payout-card ${isPaid ? 'paid' : 'unpaid'}`}>
                            <div className="cr-payout-header">
                              <div className="cr-payout-donor">
                                <div className="cr-donor-avatar">{donor?.donor_name?.charAt(0).toUpperCase() || '?'}</div>
                                <div>
                                  <strong>{donor?.donor_name || '—'}</strong>
                                  {p.venmo_handle && <span className="cr-payout-venmo">💸 {p.venmo_handle}</span>}
                                </div>
                              </div>
                              <div style={{display:'flex',gap:'6px',alignItems:'center'}}>
                                <span style={{fontSize:'0.75em',padding:'2px 7px',borderRadius:'10px',fontWeight:600,
                                  background: isDonation ? '#e8f5e9' : '#e3f2fd',
                                  color: isDonation ? '#2e7d32' : '#1565c0'}}>
                                  {isDonation ? '🎁 Donation' : '🔄 Consignment'}
                                </span>
                                <div className={`cr-payout-status-badge ${isPaid ? 'paid' : 'unpaid'}`}>
                                  {isPaid ? '✓ Paid' : '⏳ Unpaid'}
                                </div>
                              </div>
                            </div>

                            <div className="cr-payout-item-desc">{p.item_description}</div>

                            <div className="cr-payout-details">
                              <div className="cr-payout-detail-row">
                                <span className="cr-detail-label">Sold</span>
                                <span>{p.sold_at ? formatDate(p.sold_at.split('T')[0]) : '—'}</span>
                              </div>
                              {p.buyer_name && (
                                <div className="cr-payout-detail-row">
                                  <span className="cr-detail-label">Buyer</span>
                                  <span>{p.buyer_name}</span>
                                </div>
                              )}
                              <div className="cr-payout-detail-row">
                                <span className="cr-detail-label">Sale amount</span>
                                <span>${saleAmount.toFixed(2)}</span>
                              </div>
                              <div className="cr-payout-detail-row">
                                <span className="cr-detail-label">Consignor %</span>
                                {isDonation
                                  ? <span style={{color:'#999',fontStyle:'italic'}}>N/A</span>
                                  : <div className="cr-payout-pct-input">
                                      <input
                                        type="number" min="0" max="100" step="1"
                                        value={pct}
                                        disabled={isPaid}
                                        onChange={e => {
                                          const val = parseFloat(e.target.value) || 20;
                                          savePayoutRecord(p.id, { payout_percentage: val });
                                        }}
                                      />
                                      <span>%</span>
                                    </div>
                                }
                              </div>
                              {!isPaid && !isDonation && (
                                <div className="cr-payout-detail-row">
                                  <span className="cr-detail-label">Override $</span>
                                  <input type="number" min="0" step="0.01" placeholder={calculated}
                                    value={p.payout_override != null ? p.payout_override : ''}
                                    style={{ width: '90px', padding: '3px 6px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '0.9em' }}
                                    onChange={e => {
                                      const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                      savePayoutRecord(p.id, { payout_override: val });
                                    }}
                                  />
                                </div>
                              )}
                              <div className="cr-payout-detail-row cr-payout-amount-row">
                                <span className="cr-detail-label">Amount owed</span>
                                {isDonation
                                  ? <strong className="cr-payout-amount" style={{color:'#999',fontStyle:'italic'}}>N/A</strong>
                                  : <strong className="cr-payout-amount">${amountOwed}</strong>
                                }
                              </div>
                            </div>

                            <div className="cr-payout-actions">
                              <label className="cr-payout-paid-label">
                                <input
                                  type="checkbox"
                                  checked={isPaid}
                                  disabled={savingPayout === p.id}
                                  onChange={e => {
                                    const nowPaid = e.target.checked;
                                    savePayoutRecord(p.id, {
                                      payout_paid:      nowPaid,
                                      payout_paid_date: nowPaid ? new Date().toISOString().split('T')[0] : null,
                                    });
                                  }}
                                />
                                {savingPayout === p.id ? <span className="cr-spinner sm"></span> : 'Mark as paid'}
                              </label>
                              {isPaid && p.payout_paid_date && (
                                <div className="cr-payout-paid-date-row">
                                  <span className="cr-detail-label">Paid on</span>
                                  <input
                                    type="date"
                                    value={p.payout_paid_date}
                                    onChange={e => savePayoutRecord(p.id, { payout_paid_date: e.target.value })}
                                    className="cr-payout-date-input"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </main>
      )}

      {/* ═══ TAB: USERS (admin only) ═══ */}
      {tab === 'users' && userRole === 'admin' && (
        <main className="cr-main">
          <h2 className="cr-section-title">Ambassador Users</h2>
          <p className="cr-section-desc">Ambassadors can log in to add tote inventory. They see only what they uploaded.</p>

          {/* Create new ambassador */}
          <div className="cr-users-create-card">
            <h3 className="cr-users-create-title">Add New Ambassador</h3>
            {ambMessage && (
              <div className={`cr-toast ${ambMessage.type}`}>{ambMessage.text}</div>
            )}
            <div className="cr-field-grid">
              <div className="cr-field">
                <label>Full Name <span className="cr-req">*</span></label>
                <input type="text" placeholder="Jane Smith" value={newAmbForm.name}
                  onChange={e => setNewAmbForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="cr-field">
                <label>Email <span className="cr-req">*</span></label>
                <input type="email" placeholder="jane@wfu.edu" value={newAmbForm.email}
                  onChange={e => setNewAmbForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <div className="cr-field">
                <label>Password <span className="cr-req">*</span></label>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <input
                    type={showAmbPassword ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    value={newAmbForm.password}
                    onChange={e => setNewAmbForm(p => ({ ...p, password: e.target.value }))}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="cr-act edit"
                    title={showAmbPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowAmbPassword(v => !v)}
                    style={{ flexShrink: 0, padding: '4px 8px' }}
                  >
                    {showAmbPassword ? '🙈' : '👁'}
                  </button>
                </div>
              </div>
              <div className="cr-field" style={{ justifyContent: 'flex-end' }}>
                <button className="cr-btn-primary" onClick={createAmbassador} disabled={creatingAmb}>
                  {creatingAmb ? <><span className="cr-spinner"></span> Creating…</> : 'Create Ambassador'}
                </button>
              </div>
            </div>
          </div>

          {/* List ambassadors */}
          <div className="cr-users-list">
            <div className="cr-users-list-header">
              <h3>Active Ambassadors</h3>
              <button className="cr-act edit" onClick={fetchAmbassadors} disabled={ambassadorsLoading}>
                {ambassadorsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
              </button>
            </div>
            {ambassadorsLoading ? (
              <div className="cr-loading"><span className="cr-spinner lg"></span></div>
            ) : ambassadors.filter(a => a.active).length === 0 ? (
              <div className="cr-empty"><h3>No ambassadors yet</h3><p>Create one above.</p></div>
            ) : (
              <table className="cr-agreements-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Commission %</th><th>Cal.com Drop-Off URL</th><th>Cal.com Pick-Up URL</th><th>Created</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {ambassadors.filter(a => a.active).map(a => (
                    <tr key={a.id}>
                      <td><strong>{a.full_name}</strong></td>
                      <td>{a.email}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="number" min="0" max="100" step="0.5"
                            style={{ width: 64, padding: '3px 6px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: '.875rem' }}
                            defaultValue={a.commission_rate ?? 10}
                            onBlur={async e => {
                              const rate = parseFloat(e.target.value);
                              if (isNaN(rate)) return;
                              const { error } = await supabase
                                .from('ambassador_profiles')
                                .update({ commission_rate: rate })
                                .eq('id', a.id);
                              if (!error) {
                                setAmbassadors(prev => prev.map(x => x.id === a.id ? { ...x, commission_rate: rate } : x));
                              }
                            }}
                          />
                          <span style={{ fontSize: '.8rem', color: '#6b7280' }}>%</span>
                        </div>
                      </td>
                      <td>
                        <input
                          type="url"
                          placeholder="https://cal.com/…"
                          defaultValue={a.calcom_url || ''}
                          style={{ width: 200, padding: '3px 6px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: '.8rem' }}
                          onBlur={async e => {
                            const url = e.target.value.trim() || null;
                            await supabase.from('ambassador_profiles').update({ calcom_url: url }).eq('id', a.id);
                            setAmbassadors(prev => prev.map(x => x.id === a.id ? { ...x, calcom_url: url } : x));
                          }}
                        />
                      </td>
                      <td>
                        <input
                          type="url"
                          placeholder="https://cal.com/…"
                          defaultValue={a.calcom_pickup_url || ''}
                          style={{ width: 200, padding: '3px 6px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: '.8rem' }}
                          onBlur={async e => {
                            const url = e.target.value.trim() || null;
                            await supabase.from('ambassador_profiles').update({ calcom_pickup_url: url }).eq('id', a.id);
                            setAmbassadors(prev => prev.map(x => x.id === a.id ? { ...x, calcom_pickup_url: url } : x));
                          }}
                        />
                      </td>
                      <td className="cr-agreements-date">{a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button className="cr-act edit" onClick={() => {
                            setSetPasswordFor(a.id);
                            setSetPasswordVal('');
                            setSetPasswordShow(false);
                          }}>
                            Set Password
                          </button>
                          <button className="cr-act edit" onClick={() => resetAmbassadorPassword(a.id, a.email)}>
                            Reset Link
                          </button>
                          <button className="cr-act danger" onClick={() => removeAmbassador(a.id, a.email)}>
                            Remove
                          </button>
                        </div>
                        {setPasswordFor === a.id && (
                          <div style={{ marginTop: 8, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', flex: 1, minWidth: 200 }}>
                              <input
                                type={setPasswordShow ? 'text' : 'password'}
                                placeholder="New password (min 8 chars)"
                                value={setPasswordVal}
                                onChange={e => setSetPasswordVal(e.target.value)}
                                style={{ flex: 1, fontSize: '0.85rem', padding: '4px 8px' }}
                                autoFocus
                              />
                              <button type="button" className="cr-act edit" title={setPasswordShow ? 'Hide' : 'Show'}
                                style={{ padding: '4px 8px', fontSize: '0.85rem' }}
                                onClick={() => setSetPasswordShow(v => !v)}>
                                {setPasswordShow ? '🙈' : '👁'}
                              </button>
                            </div>
                            <button className="cr-act edit"
                              disabled={setPasswordSaving || setPasswordVal.length < 8}
                              onClick={() => setAmbassadorPassword(a.id)}
                              style={{ fontSize: '0.85rem' }}>
                              {setPasswordSaving ? 'Saving…' : 'Save'}
                            </button>
                            <button className="cr-act" onClick={() => { setSetPasswordFor(null); setSetPasswordVal(''); }}
                              style={{ fontSize: '0.85rem' }}>
                              Cancel
                            </button>
                          </div>
                        )}
                        {resetLinks[a.id] && (
                          <div className="cr-reset-link-box">
                            <span className="cr-hint">Reset link (share privately):</span>
                            <input type="text" readOnly value={resetLinks[a.id]}
                              onClick={e => e.target.select()}
                              className="cr-reset-link-input" />
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* ── Tote Request Status Dashboard ── */}
          <div className="cr-users-list" style={{ marginTop: '1.5rem' }}>
            <div className="cr-users-list-header">
              <h3>Tote Request Dashboard</h3>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <button className="cr-act" onClick={sendNudges} disabled={nudgeSending}
                  title="Send 3/7/14-day reminder emails to donors who haven't scheduled pickup"
                  style={{ background: '#1c3a2a', color: '#fff', borderRadius: 6, padding: '4px 12px', fontSize: '.82rem' }}>
                  {nudgeSending ? <><span className="cr-spinner sm"></span> Sending…</> : '📧 Send Nudges'}
                </button>
                <button className="cr-act edit" onClick={fetchToteRequests} disabled={toteRequestsLoading}>
                  {toteRequestsLoading ? <span className="cr-spinner sm"></span> : '↻'} Refresh
                </button>
              </div>
            </div>
            {nudgeResult && (
              <div className={`cr-toast ${nudgeResult.type}`} role="status" style={{ marginBottom: '0.75rem' }}>
                {nudgeResult.text}
                <button className="cr-clear" onClick={() => setNudgeResult(null)}>&times;</button>
              </div>
            )}
            <p className="cr-hint" style={{ marginBottom: '0.75rem', fontSize: '.8rem' }}>
              "Send Nudges" emails donors whose tote has been delivered but no pickup is scheduled — day 3, 7, and 14 reminders.
              For automatic daily nudges, set up a pg_cron job calling the <code>tote-request</code> function with <code>{'{ "action": "send_followup_nudges" }'}</code>.
            </p>
            {toteRequestsLoading ? (
              <div className="cr-loading"><span className="cr-spinner lg"></span></div>
            ) : toteRequests.length === 0 ? (
              <p className="cr-section-desc" style={{ marginTop: '.5rem' }}>No active tote requests.</p>
            ) : (() => {
              const now = Date.now();
              const daysSince = (d) => d ? Math.floor((now - new Date(d).getTime()) / 86400000) : null;
              const groups = [
                { label: '📦 Not Yet Delivered', filter: r => r.status === 'pending' },
                { label: '🛍 Tote Out — Awaiting Pickup Schedule', filter: r => r.status === 'tote_out' && !r.scheduled_at },
                { label: '📅 Pickup Scheduled', filter: r => r.status === 'tote_out' && r.scheduled_at },
                { label: '🗓 Drop-Off Scheduled', filter: r => r.status === 'scheduled' && !r.tote_delivered_at },
                { label: '✅ Pickup Scheduled (Post-Delivery)', filter: r => r.status === 'scheduled' && r.tote_delivered_at },
              ];
              return groups.map(({ label, filter }) => {
                const reqs = toteRequests.filter(filter);
                if (reqs.length === 0) return null;
                return (
                  <div key={label} style={{ marginBottom: '1.25rem' }}>
                    <div style={{ fontSize: '.8rem', fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '.5rem' }}>
                      {label} ({reqs.length})
                    </div>
                    <div className="cr-task-list">
                      {reqs.map(req => {
                        const sla = getSlaStatus(req);
                        const daysOut = daysSince(req.tote_delivered_at);
                        const nudgesSent = req.followup_count || 0;
                        return (
                          <div key={req.id} className={`cr-task-card sla-${sla}`}>
                            <div className="cr-task-header">
                              <div style={{ flex: 1 }}>
                                <strong>{req.student_name}</strong>
                                <span style={{ fontSize: '.8rem', color: '#888', marginLeft: 8 }}>{req.student_email}</span>
                                {req.student_phone && <span style={{ fontSize: '.8rem', color: '#888', marginLeft: 8 }}>· {req.student_phone}</span>}
                              </div>
                              <span className={`cr-sla-badge sla-${sla}`}>
                                {sla === 'overdue' ? '🔴 Overdue' : sla === 'warning' ? '🟡 Due Soon' : '🟢 On Track'}
                              </span>
                            </div>
                            <div className="cr-task-details">
                              <span>📍 {req.student_address}</span>
                              {req.item_types && <span>👕 {req.item_types}</span>}
                              {req.scheduled_at && <span>📅 {req.tote_delivered_at ? 'Pickup' : 'Drop-off'}: {new Date(req.scheduled_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })} ET</span>}
                              <span className="cr-hint">Requested {new Date(req.requested_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                            </div>
                            {/* Email status row */}
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', padding: '4px 0', fontSize: '.78rem' }}>
                              <span style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 4, padding: '2px 7px', color: '#166534' }}>
                                📧 Delivery reminder: {req.tote_delivered_at ? 'sent' : 'not yet'}
                              </span>
                              <span style={{ background: req.reminder_2hr_sent ? '#f0fdf4' : '#fafafa', border: `1px solid ${req.reminder_2hr_sent ? '#bbf7d0' : '#e5e7eb'}`, borderRadius: 4, padding: '2px 7px', color: req.reminder_2hr_sent ? '#166534' : '#6b7280' }}>
                                ⏰ 2-hr reminder: {req.reminder_2hr_sent ? 'sent' : 'not sent'}
                              </span>
                              <span style={{ background: nudgesSent > 0 ? '#fffbeb' : '#fafafa', border: `1px solid ${nudgesSent > 0 ? '#fde68a' : '#e5e7eb'}`, borderRadius: 4, padding: '2px 7px', color: nudgesSent > 0 ? '#92400e' : '#6b7280' }}>
                                🔔 Nudges sent: {nudgesSent}/3{nudgesSent > 0 && req.last_followup_at ? ` (last: ${new Date(req.last_followup_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})` : ''}
                              </span>
                              {daysOut !== null && (
                                <span style={{ background: daysOut >= 14 ? '#fef2f2' : daysOut >= 7 ? '#fffbeb' : '#f0fdf4', border: `1px solid ${daysOut >= 14 ? '#fecaca' : daysOut >= 7 ? '#fde68a' : '#bbf7d0'}`, borderRadius: 4, padding: '2px 7px', color: daysOut >= 14 ? '#991b1b' : daysOut >= 7 ? '#92400e' : '#166534' }}>
                                  📆 {daysOut}d since delivery
                                </span>
                              )}
                            </div>
                            <div className="cr-task-actions" style={{ alignItems: 'center' }}>
                              <span style={{ fontSize: '.85rem', color: '#555' }}>
                                Assigned: <strong>{req.ambassador?.full_name || 'Unassigned'}</strong>
                              </span>
                              <select value={req.assigned_to || ''}
                                disabled={reassigningId === req.id}
                                onChange={e => reassignToteRequest(req.id, e.target.value)}
                                className="cr-reassign-select">
                                <option value="">— Reassign to… —</option>
                                {ambassadors.filter(a => a.active).map(a => (
                                  <option key={a.id} value={a.id}>{a.full_name}</option>
                                ))}
                              </select>
                              {reassigningId === req.id && <span className="cr-spinner sm"></span>}
                              {req.status === 'pending' && (
                                <button className="cr-btn-primary sm"
                                  onClick={() => updateToteRequestStatus(req.id, 'tote_out')}>
                                  ✓ Mark Tote Delivered
                                </button>
                              )}
                              {req.status === 'scheduled' && !req.tote_delivered_at && (
                                <button className="cr-btn-primary sm"
                                  onClick={() => updateToteRequestStatus(req.id, 'tote_out')}>
                                  ✓ Mark Tote Delivered
                                </button>
                              )}
                              {req.status === 'scheduled' && req.tote_delivered_at && (
                                <button className="cr-btn-primary sm"
                                  onClick={() => updateToteRequestStatus(req.id, 'tote_picked_up')}>
                                  ✓ Mark Tote Picked Up
                                </button>
                              )}
                              {req.status === 'tote_out' && (
                                <button className="cr-btn-secondary sm"
                                  onClick={() => updateToteRequestStatus(req.id, 'tote_picked_up')}>
                                  ✓ Mark Tote Picked Up
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              });
            })()}
          </div>

          {/* ── Ambassador Commissions ── */}
          <div className="cr-users-list" style={{ marginTop: '1.5rem' }}>
            <div className="cr-users-list-header">
              <h3>Ambassador Commissions</h3>
              <span className="cr-hint" style={{ fontSize: '.8rem' }}>Unpaid commissions across all ambassadors</span>
            </div>
            <AmbassadorCommissions tab={tab} supabase={supabase} />
          </div>

          <CampusesPanel supabase={supabase} onChanged={fetchCampuses} />

          <ReferenceTemplatesPanel supabase={supabase} />

          <ReferencePricesPanel supabase={supabase} />
        </main>
      )}

      {/* ═══ TAB: TOTES ═══ */}
      {tab === 'totes' && userRole === 'admin' && (
        <main className="cr-main">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="cr-section-title" style={{ margin: 0 }}>Tote Intake</h2>
            <button className="cr-btn-primary sm" onClick={() => setShowNewTote(true)}>
              + New Tote
            </button>
          </div>

          {/* New Tote Form */}
          {showNewTote && (
            <div className="cr-amb-new-tote">
              <h3>Create New Tote</h3>
              <div className="cr-field-grid">
                <div className="cr-field">
                  <label>Donor / Consignor <span className="cr-req">*</span></label>
                  <select value={newToteForm.donorId}
                    onChange={e => setNewToteForm(p => ({ ...p, donorId: e.target.value }))}>
                    <option value="">Select donor…</option>
                    {donors.map(d => <option key={d.id} value={d.id}>{d.donor_name}</option>)}
                  </select>
                </div>
                <div className="cr-field">
                  <label>Pickup Date <span className="cr-req">*</span></label>
                  <input type="date" value={newToteForm.pickupDate}
                    onChange={e => setNewToteForm(p => ({ ...p, pickupDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '.75rem', marginTop: '.75rem' }}>
                <button className="cr-btn-primary sm" onClick={createTote} disabled={creatingTote || !newToteForm.donorId}>
                  {creatingTote ? <><span className="cr-spinner"></span> Creating…</> : 'Create Tote'}
                </button>
                <button className="cr-btn-secondary" onClick={() => setShowNewTote(false)}>Cancel</button>
              </div>
            </div>
          )}

          {/* Tote list — admin sees all totes */}
          {totesLoading ? (
            <div className="cr-loading"><span className="cr-spinner lg"></span><p>Loading totes…</p></div>
          ) : totes.length === 0 ? (
            <div className="cr-empty"><h3>No totes yet</h3><p>Create the first tote above.</p></div>
          ) : (
            <div className="cr-tote-list">
              {totes.map(tote => {
                const isExp = expandedTote === tote.id;
                const itemCount = (tote.items || []).length;
                const donor = tote.donor;
                return (
                  <div key={tote.id} className={`cr-tote-card ${isExp ? 'expanded' : ''}`}>
                    <button className="cr-card-header" onClick={() => setExpandedTote(isExp ? null : tote.id)}>
                      <div className="cr-card-left">
                        <div className="cr-donor-avatar">{tote.tote_label?.slice(-3)}</div>
                        <div className="cr-card-info">
                          <strong>{tote.tote_label}</strong>
                          <span className="cr-card-donor">
                            {donor?.donor_name || '—'}
                            <span className="cr-tote-count">{itemCount} piece{itemCount !== 1 ? 's' : ''}</span>
                          </span>
                        </div>
                      </div>
                      <div className="cr-card-right">
                        <span className="cr-tag location">{tote.pickup_date}</span>
                        <svg className={`cr-chevron ${isExp ? 'open' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20">
                          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </button>

                          {isExp && (
                            <div className="cr-tote-detail">
                              {/* Donor info */}
                              <div className="cr-tote-donor-info">
                                {donor?.donor_email && <span>📧 {donor.donor_email}</span>}
                                {donor?.phone_number && <span>📞 {donor.phone_number}</span>}
                              </div>

                              {/* Item list */}
                              {(tote.items || []).length > 0 && (
                                <div className="cr-tote-items">
                                  {tote.items.map(item => (
                                    <div key={item.id} className="cr-tote-item-row">
                                      {(() => {
                                        const imgs = (item.item_images || []).slice().sort((a, b) => a.display_order - b.display_order);
                                        const thumb = imgs.length > 0 ? imgs[0].image_url : null;
                                        return thumb ? (
                                          <img src={thumb} alt="" className="cr-tote-item-thumb" loading="lazy" />
                                        ) : (
                                          <div className="cr-tote-item-thumb placeholder" />
                                        );
                                      })()}
                                      <span className="cr-sku-badge">{item.sku}</span>
                                      <span className="cr-tote-item-desc">{item.item_description}</span>
                                      {item.metadata?.gender && <span className="cr-tag sm">{item.metadata.gender}</span>}
                                      {item.metadata?.size && <span className="cr-tag sm">Size {item.metadata.size}</span>}
                                      {item.storage_location && <span className="cr-tag location sm">{item.storage_location}</span>}
                                      <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                                        <button className="cr-btn-secondary sm" onClick={() => {
                                          setToteItemForm({ itemDescription: item.item_description || '', storageLocation: item.storage_location || '', category: item.category || 'Clothing', agreementType: item.agreement_type || '', metadata: item.metadata || {} });
                                          setEditingToteItem(item);
                                          setAddingToTote(tote.id);
                                        }}>Edit</button>
                                        <button className="cr-btn-secondary sm" style={{ color: '#c0392b' }} onClick={() => deleteToteItem(item.id, tote.id)}>Delete</button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Add item form */}
                              {addingToTote === tote.id ? (
                                <div className="cr-amb-add-item">
                                  <h4>{editingToteItem ? 'Edit Item' : 'Add Item'}</h4>
                                  <div className="cr-field-grid">
                                    <div className="cr-field cr-span-2">
                                      <label>
                                        Photo
                                        {toteAiStatus === 'analyzing' && <span className="cr-ai-badge analyzing"><span className="cr-spinner sm"></span> Analyzing…</span>}
                                        {toteAiStatus === 'done' && <span className="cr-ai-badge done">✦ AI filled</span>}
                                        {toteAiStatus === 'error' && <span className="cr-ai-badge error">AI unavailable</span>}
                                      </label>
                                      <div className="cr-multi-upload">
                                        {toteItemPreviews.map((src, i) => (
                                          <div key={i} className="cr-upload-thumb-wrap" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                            <div className="cr-upload-thumb" style={{ width: 80, height: 70 }}>
                                              <img src={src} alt={`Preview ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                                              <button type="button" className="cr-upload-remove"
                                                onClick={() => {
                                                  setToteItemFiles(prev => prev.filter((_, fi) => fi !== i));
                                                  setToteItemPreviews(prev => prev.filter((_, pi) => pi !== i));
                                                  if (i === 0) setToteAiStatus('idle');
                                                }}>&times;</button>
                                            </div>
                                            <button type="button"
                                              disabled={bgRemovingTote === i}
                                              style={{ fontSize: 11, padding: '3px 8px', background: bgRemovingTote === i ? '#e5e7eb' : '#f0fdf4', color: bgRemovingTote === i ? '#9ca3af' : '#166534', border: '1px solid #bbf7d0', borderRadius: 6, cursor: bgRemovingTote === i ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
                                              onClick={async () => {
                                                const file = toteItemFiles[i];
                                                if (!file) return;
                                                setBgRemovingTote(i);
                                                try {
                                                  const processed = await removeBackgroundToWhite(file);
                                                  const reader = new FileReader();
                                                  reader.onloadend = () => {
                                                    setToteItemPreviews(prev => { const a = [...prev]; a[i] = String(reader.result); return a; });
                                                  };
                                                  reader.readAsDataURL(processed);
                                                  setToteItemFiles(prev => { const a = [...prev]; a[i] = processed; return a; });
                                                } catch (err) {
                                                  console.error('Background removal failed:', err);
                                                } finally { setBgRemovingTote(null); }
                                              }}>
                                              {bgRemovingTote === i ? <><span className="cr-spinner sm"></span></> : '✂'}
                                            </button>
                                          </div>
                                        ))}
                                        {toteItemPreviews.length < 5 && (
                                          <div className="cr-upload-zone compact add-more">
                                            <input type="file" id="tote-item-photo" accept="image/*" multiple capture="environment" className="cr-file-input" onChange={handleToteItemPhoto} />
                                            <label htmlFor="tote-item-photo" className="cr-file-label compact">
                                              <div className="cr-upload-prompt compact">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width="20" height="20"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                                <span className="cr-upload-text">{toteItemPreviews.length === 0 ? 'Add photos' : 'Add more'}</span>
                                              </div>
                                            </label>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <div className="cr-field">
                                      <label>Category <span className="cr-req">*</span></label>
                                      <select value={toteItemForm.category || 'Clothing'}
                                        onChange={e => setToteItemForm(p => ({ ...p, category: e.target.value, metadata: {} }))}>
                                        {['Books', 'Clothing', 'Electronics', 'Furniture', 'Kitchen', 'Other'].map(c => (
                                          <option key={c}>{c}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Agreement Type <span className="cr-req">*</span></label>
                                      <div className="cr-agreement-toggle">
                                        <button type="button"
                                          className={`cr-agreement-btn donation ${toteItemForm.agreementType === 'donation' ? 'active' : ''}`}
                                          onClick={() => setToteItemForm(p => ({ ...p, agreementType: p.agreementType === 'donation' ? '' : 'donation' }))}>
                                          <span className="cr-agreement-icon">🎁</span>Donation
                                        </button>
                                        <button type="button"
                                          className={`cr-agreement-btn consignment ${toteItemForm.agreementType === 'consignment' ? 'active' : ''}`}
                                          onClick={() => setToteItemForm(p => ({ ...p, agreementType: p.agreementType === 'consignment' ? '' : 'consignment' }))}>
                                          <span className="cr-agreement-icon">🔄</span>Consignment
                                        </button>
                                      </div>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Description <span className="cr-req">*</span></label>
                                      <input type="text" placeholder="e.g. Red cotton t-shirt" value={toteItemForm.itemDescription}
                                        onChange={e => setToteItemForm(p => ({ ...p, itemDescription: e.target.value }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Storage Location</label>
                                      <input type="text" placeholder="e.g. Bin A-3, Room 102" value={toteItemForm.storageLocation}
                                        onChange={e => setToteItemForm(p => ({ ...p, storageLocation: e.target.value }))} />
                                    </div>
                                    {toteItemForm.category === 'Clothing' && (<>
                                    <div className="cr-field">
                                      <label>Type</label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: e.target.value } }))}>
                                        <option value="">Select type…</option>
                                        {CLOTHING_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Gender</label>
                                      <select value={toteItemForm.metadata.gender || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, gender: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_GENDERS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Age Group</label>
                                      <select value={toteItemForm.metadata.age_group || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, age_group: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_AGE_GROUPS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Size <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.size || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, size: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_SIZES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Color <span style={{color:'#dc2626'}}>*</span></label>
                                      <input type="text" placeholder="e.g. Navy Blue" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Brand</label>
                                      <input type="text" placeholder="e.g. Levi's" value={toteItemForm.metadata.brand || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, brand: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Fabric / Material <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.fabric || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, fabric: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_FABRICS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {CLOTHING_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs)</label>
                                      <input type="number" step="0.1" min="0" placeholder="e.g. 1.5" value={toteItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>New With Tags?</label>
                                      <select value={toteItemForm.metadata.nwt || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, nwt: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        <option value="Yes">Yes</option>
                                        <option value="No">No</option>
                                      </select>
                                    </div>
                                    </>)}
                                    {toteItemForm.category === 'Furniture' && (<>
                                    <div className="cr-field">
                                      <label>Type <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.subcategory || ''} onChange={e => {
                                        const sub = e.target.value;
                                        setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, subcategory: sub } }));
                                        fetchItemTemplates('Furniture', sub);
                                      }}>
                                        <option value="">Select…</option>
                                        {FURNITURE_SUBCATEGORIES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    {itemTemplates.length > 0 && (
                                      <div className="cr-field cr-span-2" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: '0.5rem 0.75rem' }}>
                                        <label style={{ color: '#16a34a', fontSize: '0.8rem', marginBottom: 4 }}>📋 Use a saved template</label>
                                        <select defaultValue="" onChange={e => {
                                          const t = itemTemplates.find(t => t.id === e.target.value);
                                          if (t) applyItemTemplate(t, setToteItemForm);
                                        }}>
                                          <option value="">— Pick a template —</option>
                                          {itemTemplates.map(t => (
                                            <option key={t.id} value={t.id}>
                                              {t.subcategory || t.category}{t.description ? ` · ${t.description.slice(0, 40)}` : ''}{(t.dim_w || t.dim_h) ? ` (${[t.dim_w,t.dim_d,t.dim_h].filter(Boolean).join('×')}")` : ''}{t.weight_lbs ? ` ${t.weight_lbs} lb` : ''}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )}
                                    <div className="cr-field">
                                      <label>Color / Finish <span style={{color:'#dc2626'}}>*</span></label>
                                      <input type="text" placeholder="e.g. Walnut Brown" value={toteItemForm.metadata.color || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, color: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field">
                                      <label>Material <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.material || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, material: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_MATERIALS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Style</label>
                                      <select value={toteItemForm.metadata.style || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, style: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_STYLES.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field">
                                      <label>Condition <span style={{color:'#dc2626'}}>*</span></label>
                                      <select value={toteItemForm.metadata.condition || ''} onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, condition: e.target.value } }))}>
                                        <option value="">Select…</option>
                                        {FURNITURE_CONDITIONS.map(v => <option key={v}>{v}</option>)}
                                      </select>
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Dimensions (inches)</label>
                                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                        <input type="number" step="0.5" min="0" placeholder='W"' style={{ width: 72 }} value={toteItemForm.metadata.dim_w || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_w: e.target.value } }))} />
                                        <span className="cr-hint">×</span>
                                        <input type="number" step="0.5" min="0" placeholder='D"' style={{ width: 72 }} value={toteItemForm.metadata.dim_d || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_d: e.target.value } }))} />
                                        <span className="cr-hint">×</span>
                                        <input type="number" step="0.5" min="0" placeholder='H"' style={{ width: 72 }} value={toteItemForm.metadata.dim_h || ''}
                                          onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, dim_h: e.target.value } }))} />
                                        <span className="cr-hint" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>W × D × H</span>
                                      </div>
                                    </div>
                                    <div className="cr-field">
                                      <label>Weight (lbs)</label>
                                      <input type="number" step="1" min="0" placeholder="e.g. 45" value={toteItemForm.metadata.weight_lbs || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, weight_lbs: e.target.value } }))} />
                                    </div>
                                    <div className="cr-field cr-span-2">
                                      <label>Notes</label>
                                      <input type="text" placeholder="assembly needed, pet home, smoke-free, missing hardware, etc." value={toteItemForm.metadata.notes || ''}
                                        onChange={e => setToteItemForm(p => ({ ...p, metadata: { ...p.metadata, notes: e.target.value } }))} />
                                    </div>
</>)}
                                  </div>
                                  {(() => {
                                    const m = toteItemForm.metadata;
                                    const missing = [];
                                    if (toteItemForm.category === 'Clothing') {
                                      if (!m.color) missing.push('Color');
                                      if (!m.fabric) missing.push('Material');
                                      if (!m.condition) missing.push('Condition');
                                      if (!m.size) missing.push('Size');
                                    } else if (toteItemForm.category === 'Furniture') {
                                      if (!m.subcategory) missing.push('Type');
                                      if (!m.color) missing.push('Color / Finish');
                                      if (!m.material) missing.push('Material');
                                      if (!m.condition) missing.push('Condition');
                                    }
                                    return missing.length > 0 ? (
                                      <p style={{ fontSize: '0.78rem', color: '#dc2626', margin: '0.5rem 0 0' }}>Required: {missing.join(', ')}</p>
                                    ) : null;
                                  })()}
                                  <div style={{ display: 'flex', gap: '.75rem', marginTop: '.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                    {(() => {
                                      const m = toteItemForm.metadata;
                                      const furnitureMissing = toteItemForm.category === 'Furniture' && (!m.subcategory || !m.color || !m.material || !m.condition);
                                      const clothingMissing = toteItemForm.category === 'Clothing' && (!m.color || !m.fabric || !m.condition || !m.size);
                                      return (
                                        <button className="cr-btn-primary sm" onClick={() => editingToteItem ? updateToteItem(tote.id) : saveToteItem(tote.id)}
                                          disabled={savingToteItem || !toteItemForm.itemDescription.trim() || !toteItemForm.agreementType || furnitureMissing || clothingMissing}>
                                          {savingToteItem ? <><span className="cr-spinner"></span> Saving…</> : editingToteItem ? 'Update Item' : 'Save Item + Assign SKU'}
                                        </button>
                                      );
                                    })()}
                                    <button className="cr-btn-secondary" onClick={() => { setAddingToTote(null); setEditingToteItem(null); setToteItemForm({ itemDescription: '', storageLocation: '', category: 'Clothing', agreementType: '', metadata: {} }); setToteItemPreviews([]); setToteAiStatus('idle'); setSaveAsTemplate(false); }}>
                                      Cancel
                                    </button>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', color: '#374151', cursor: 'pointer', marginLeft: 'auto' }}>
                                      <input type="checkbox" checked={saveAsTemplate} onChange={e => setSaveAsTemplate(e.target.checked)} style={{ accentColor: '#16a34a' }} />
                                      Save as template
                                    </label>
                                  </div>
                                </div>
                              ) : (
                                <button className="cr-add-item-btn" onClick={() => setAddingToTote(tote.id)}>
                                  + Add Item
                                </button>
                              )}
                            </div>
                          )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* end admin interface */}
      </>}

      {/* ═══ FOOTER ═══ */}
      <footer className="cr-footer">
        <p>Campus Reclaimed &middot; Reduce, Reuse, Reclaim</p>
      </footer>
    </div>
  );
}

function AmbassadorCommissions({ tab, supabase }) {
  const [ambCommData, setAmbCommData] = React.useState(null);
  const [ambCommLoading, setAmbCommLoading] = React.useState(false);
  const [markingPaid, setMarkingPaid] = React.useState(null);

  React.useEffect(() => {
    if (tab !== 'users') return;
    setAmbCommLoading(true);
    supabase
      .from('donation_items')
      .select('id, sku, item_description, agreement_type, ambassador_commission, ambassador_commission_paid, ambassador_commission_paid_date, sold_at, uploaded_by, ambassador:ambassador_profiles!ambassador_id(full_name, email), donation:donations(tote_number, donor:donors(donor_name))')
      .not('ambassador_commission', 'is', null)
      .order('sold_at', { ascending: false })
      .then(({ data, error }) => {
        if (!error) setAmbCommData(data || []);
        setAmbCommLoading(false);
      });
  }, [tab]);

  if (ambCommLoading) return <div className="cr-loading"><span className="cr-spinner lg"></span></div>;
  if (!ambCommData || ambCommData.length === 0) return <p className="cr-section-desc" style={{ marginTop: '.5rem' }}>No commission data yet. Commissions are calculated automatically when consignment items sell.</p>;

  const unpaid = ambCommData.filter(i => !i.ambassador_commission_paid);
  const totalUnpaid = unpaid.reduce((s, i) => s + (i.ambassador_commission ?? 0), 0);

  const markPaid = async (itemId) => {
    setMarkingPaid(itemId);
    const { error } = await supabase
      .from('donation_items')
      .update({ ambassador_commission_paid: true, ambassador_commission_paid_date: new Date().toISOString().split('T')[0] })
      .eq('id', itemId);
    if (!error) setAmbCommData(prev => prev.map(i => i.id === itemId ? { ...i, ambassador_commission_paid: true, ambassador_commission_paid_date: new Date().toISOString().split('T')[0] } : i));
    setMarkingPaid(null);
  };

  return (
    <>
      {totalUnpaid > 0 && (
        <div style={{ padding: '10px 14px', background: '#fef3c7', borderRadius: 8, marginBottom: '1rem', fontSize: '.9rem', color: '#92400e' }}>
          <strong>${totalUnpaid.toFixed(2)}</strong> total unpaid across {unpaid.length} item{unpaid.length !== 1 ? 's' : ''}
        </div>
      )}
      <table className="cr-agreements-table">
        <thead>
          <tr><th>Ambassador</th><th>SKU</th><th>Item</th><th>Tote</th><th>Commission</th><th>Sold</th><th>Status</th></tr>
        </thead>
        <tbody>
          {ambCommData.map(item => (
            <tr key={item.id} style={{ opacity: item.ambassador_commission_paid ? 0.6 : 1 }}>
              <td>{item.ambassador?.full_name || '—'}</td>
              <td><span className="cr-sku-badge" style={{ fontSize: '.75rem' }}>{item.sku || '—'}</span></td>
              <td>{item.item_description}</td>
              <td style={{ fontSize: '.8rem', color: '#6b7280', whiteSpace: 'nowrap' }}>
                {item.donation?.tote_number ? (
                  <span>
                    <strong style={{ color: '#374151' }}>#{item.donation.tote_number}</strong>
                    {' · '}{item.agreement_type || '—'}
                    {item.donation.donor?.donor_name ? ` · from ${item.donation.donor.donor_name.split(' ')[0]}` : ''}
                  </span>
                ) : '—'}
              </td>
              <td style={{ fontWeight: 600, color: item.ambassador_commission_paid ? '#16a34a' : '#b45309' }}>
                ${(item.ambassador_commission ?? 0).toFixed(2)}
              </td>
              <td className="cr-agreements-date">
                {item.sold_at ? new Date(item.sold_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
              </td>
              <td>
                {item.ambassador_commission_paid ? (
                  <span className="cr-tag active" style={{ fontSize: '.75rem' }}>
                    ✓ Paid {item.ambassador_commission_paid_date ? new Date(item.ambassador_commission_paid_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                  </span>
                ) : (
                  <button className="cr-act edit" style={{ fontSize: '.75rem' }}
                    onClick={() => markPaid(item.id)}
                    disabled={markingPaid === item.id}>
                    {markingPaid === item.id ? <span className="cr-spinner sm"></span> : 'Mark Paid'}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export default App;
