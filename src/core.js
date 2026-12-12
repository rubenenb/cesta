/* ============================================================
   Cesta · núcleo: utilidades, estado, productos y cálculos
   ============================================================ */
const KEY = 'cesta.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sum = (arr, f = x => x) => arr.reduce((s, x) => s + (+f(x) || 0), 0);
const median = a => { if(!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m-1] + s[m]) / 2; };
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;

/* ---------- fechas (AAAA-MM-DD) ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = dt => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
const ymd = s => s.split('-').map(Number);
const toDate = s => { const [y, m, d] = ymd(s); return new Date(y, m - 1, d, 12); };
let TODAY_OVERRIDE = null;
const today = () => TODAY_OVERRIDE || iso(new Date());
const addD = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
const diffD = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const MESC = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DOW = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const DOWS = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const DOWL = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const shortDate = s => { const [, m, d] = ymd(s); return d + ' ' + MESC[m - 1]; };
const dayLabel = s => { const t = today(); if(s === t) return 'Hoy'; if(s === addD(t, -1)) return 'Ayer'; const d = toDate(s); return cap1(DOW[d.getDay()]) + ' ' + shortDate(s) + (s.slice(0, 4) !== t.slice(0, 4) ? ' ' + s.slice(0, 4) : ''); };
const monday = s => { const d = toDate(s), w = (d.getDay() + 6) % 7; return addD(s, -w); };
const ago = ms => { const s = Math.round((Date.now() - ms) / 1000); return s < 45 ? 'ahora' : s < 3600 ? 'hace ' + Math.max(1, Math.round(s / 60)) + ' min' : s < 86400 ? 'hace ' + Math.round(s / 3600) + ' h' : 'hace ' + Math.round(s / 86400) + ' d'; };
const daysAgoTxt = n => n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días';

/* ---------- dinero y números ---------- */
function fmt(v, dec = 2){
  if(v == null || !isFinite(v)) return '—';
  const neg = v < -1e-9; v = Math.abs(v);
  let [i, d] = v.toFixed(dec).split('.');
  return (neg ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec ? ',' + d : '') + ' €';
}
const fmt0 = v => fmt(v, 0);
const numTxt = v => v == null ? '' : (Math.round(v * 100) / 100).toString().replace('.', ',');
function parseNum(x){
  if(typeof x === 'number') return x;
  let s = String(x ?? '').trim().replace(/\s|€|eur/gi, '');
  if(!s) return NaN;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if(lc >= 0 && ld >= 0){ if(lc > ld) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(/,/g, ''); }
  else if(lc >= 0) s = s.replace(',', '.');
  const v = parseFloat(s);
  return isNaN(v) ? NaN : v;
}
const qtyTxt = (q, u) => {
  if(q == null || q === '' || (q === 1 && (!u || u === 'ud'))) return u && u !== 'ud' && q === 1 ? '1 ' + u : '';
  const n = numTxt(q);
  if(!u || u === 'ud') return n + (u ? ' ud' : '');
  return n + ' ' + (q !== 1 && UNIT_PL[u] ? UNIT_PL[u] : u);
};

/* ---------- estado ---------- */
const PALETTE = ['#f2a93b', '#5f84d1', '#2e9e5b', '#c75b8e', '#159a9a', '#d4544d', '#8a69d4', '#b06c3b'];
const DEF_STORES = [['Mercadona', '🟢'], ['Lidl', '🔵'], ['Carrefour', '🔷'], ['Dia', '🔴'], ['Alcampo', '🟥'], ['Ahorramás', '🟩'], ['Mercado o frutería', '🧺'], ['Otro', '🏪']];
function blank(){
  return {
    v: 1, created: today(), demo: false,
    set: {home: 'Casa', autoLow: true, budget: 0, theme: 'light', me: '', list: 'main', guide: false, hintLong: false, lastBackup: ''},
    people: [], lists: [{id: 'main', n: 'Compra', e: '🛒'}],
    items: [], catalog: [], pantry: [], recipes: [], menu: {}, trips: [], px: [], pres: {},
    stores: DEF_STORES.map(([n, e], i) => ({id: 's' + i, n, e, ord: CAT_IDS.slice()})),
  };
}
function migrate(s){
  const b = blank();
  if(!s || typeof s !== 'object') return b;
  for(const k of Object.keys(b)) if(s[k] === undefined) s[k] = b[k];
  s.set = Object.assign({}, b.set, s.set || {});
  if(!Array.isArray(s.lists) || !s.lists.length) s.lists = b.lists;
  for(const st of s.stores) if(!Array.isArray(st.ord)) st.ord = CAT_IDS.slice(); else for(const c of CAT_IDS) if(!st.ord.includes(c)) st.ord.push(c);
  for(const t of s.trips) t.it ||= [];
  s.pres ||= {}; s.menu ||= {};
  return s;
}
let S = null;
function load(){ try{ S = migrate(JSON.parse(localStorage.getItem(KEY) || 'null')); }catch(e){ S = blank(); } }
function save(opts = {}){
  HCACHE = null; KIDX = null;
  try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast('No se ha podido guardar en este dispositivo (memoria llena).'); }
  if(!opts.quiet && !S.demo && typeof ghSchedule === 'function') ghSchedule(opts.fast ? 900 : 2500);
}
const commit = (opts) => { save(opts); render(); };

/* ---------- personas ---------- */
const me = () => S.people.find(p => p.id === S.set.me) || null;
const person = id => S.people.find(p => p.id === id) || null;
const pcol = id => (person(id) || {}).col || '#9aa6ba';
const pinit = id => { const p = person(id); return p ? (p.n.trim()[0] || '?').toUpperCase() : '·'; };
const pname = id => (person(id) || {}).n || 'Alguien';
const others = () => S.people.filter(p => p.id !== S.set.me);
const avatar = (id, cls = '') => `<span class="av ${cls}" style="--c:${pcol(id)}" title="${esc(pname(id))}">${esc(pinit(id))}</span>`;

/* ---------- productos ---------- */
const allProducts = () => S.catalog.concat(CATALOG);
let KIDX = null, KIDX_V = -1;
function keyIndex(){
  if(KIDX && KIDX_V === S.catalog.length + ':' + (S.catalog[0] || {}).id) return KIDX;
  const m = new Map();
  for(const p of allProducts()) for(const k of keysOf(p)) if(!m.has(k)) m.set(k, p);
  KIDX = m; KIDX_V = S.catalog.length + ':' + (S.catalog[0] || {}).id; return m;
}
/* producto del catálogo para un texto: exacto (nombre o sinónimo) o, si no, el que mejor encaja por palabras */
function findProduct(txt){
  const k = sing(txt); if(!k) return null;
  const idx = keyIndex();
  if(idx.has(k)){ const p = idx.get(k); return {p, exact: sing(p.n) === k, alias: sing(p.n) !== k}; }
  const words = k.split(' ').filter(w => w.length > 2 && !STOP.has(w));
  if(!words.length) return null;
  // la palabra principal (la primera: «zumo» de piña, «pechuga» de pollo) pesa más; si no coincide, hace falta casi todo
  let best = null, bs = 0;
  const first = words[0];
  for(const p of allProducts()){
    for(const key of keysOf(p)){
      const kw = key.split(' ').filter(w => !STOP.has(w));
      const hit = words.filter(w => kw.includes(w)).length;
      if(!hit) continue;
      const ratio = hit / Math.max(words.length, kw.length), firstHit = kw.includes(first);
      if(!firstHit && ratio < .67) continue;
      const sc = ratio + (firstHit ? .3 : 0) + (key === sing(p.n) ? .05 : 0) + (p.base ? 0 : .1);
      if(sc > bs){ bs = sc; best = p; }
    }
  }
  return best && bs >= .45 ? {p: best, exact: false} : null;
}
function searchProducts(q, n = 12){
  const k = sing(q); if(!k) return [];
  const out = [], seen = new Set();
  const push = p => { if(!seen.has(p.n)){ seen.add(p.n); out.push(p); } };
  const list = allProducts();
  for(const p of list) if(keysOf(p).some(x => x.startsWith(k))) push(p);
  for(const p of list) if(keysOf(p).some(x => x.split(' ').some(w => w.startsWith(k)))) push(p);
  if(k.length > 2) for(const p of list) if(keysOf(p).some(x => x.includes(k))) push(p);
  return out.slice(0, n);
}
const emojiFor = (n, c) => { const f = findProduct(n); return f ? f.p.e : catOf(c).e; };

/* ---------- interpretar lo que se escribe ---------- */
const UNIT_WORDS = {kg:'kg', kilo:'kg', kilos:'kg', k:'kg', g:'g', gr:'g', grs:'g', gramos:'g', l:'L', litro:'L', litros:'L', lt:'L', ml:'ml', ud:'ud', uds:'ud', unidad:'ud', unidades:'ud',
  paquete:'paquete', paquetes:'paquete', paq:'paquete', pack:'pack', packs:'pack', bote:'bote', botes:'bote', lata:'lata', latas:'lata', botella:'botella', botellas:'botella',
  bolsa:'bolsa', bolsas:'bolsa', bandeja:'bandeja', bandejas:'bandeja', caja:'caja', cajas:'caja', docena:'docena', docenas:'docena', rollo:'rollo', rollos:'rollo', brick:'L', bricks:'L', malla:'bolsa'};
const NUM_WORDS = {un:1, una:1, uno:1, dos:2, tres:3, cuatro:4, cinco:5, seis:6, siete:7, ocho:8, nueve:9, diez:10, doce:12, media:.5, medio:.5};
function splitInput(txt){
  return String(txt || '').split(/\n|;|,|\s+y\s+(?=\S)|\s+\+\s+/i).map(s => s.trim()).filter(Boolean);
}
function parseOne(raw){
  let s = raw.trim().replace(/^[-•*·]\s*/, ''), q = null, u = '', urg = false;
  if(/!+$|\burgente\b/i.test(s)){ urg = true; s = s.replace(/!+$|\burgente\b/ig, '').trim(); }
  const unitRe = '(' + Object.keys(UNIT_WORDS).sort((a, b) => b.length - a.length).join('|') + ')';
  let m = s.match(new RegExp('^(\\d+(?:[.,]\\d+)?|' + Object.keys(NUM_WORDS).join('|') + ')\\s*' + unitRe + '?\\.?\\s+(?:de\\s+)?(.+)$', 'i'));
  if(m){ q = NUM_WORDS[m[1].toLowerCase()] ?? parseNum(m[1]); u = m[2] ? UNIT_WORDS[m[2].toLowerCase()] : ''; s = m[3]; }
  else if((m = s.match(new RegExp('^(.+?)\\s+(?:x\\s*)?(\\d+(?:[.,]\\d+)?)\\s*' + unitRe + '?\\.?$', 'i')))){ q = parseNum(m[2]); u = m[3] ? UNIT_WORDS[m[3].toLowerCase()] : ''; s = m[1]; }
  else if((m = s.match(/^(.+?)\s*x\s*(\d+)$/i))){ q = +m[2]; s = m[1]; }
  if(/^media docena/i.test(raw)){ q = 6; u = ''; }
  s = s.replace(/^(de|del)\s+/i, '').trim();
  return {n: cap1(s), q: q && isFinite(q) ? q : null, u, urg};
}
/* convierte un texto en artículo con emoji y pasillo */
function makeItem(o, extra = {}){
  const f = findProduct(o.n);
  let n = cap1(String(o.n || '').trim()), e = o.e, c = o.c;
  if(f){ if(f.exact && !o.keepName) n = f.p.n; e ||= f.p.e; c ||= f.p.c; }
  if(!CAT_MAP[c]) c = 'otr';
  const me0 = S.set.me;
  return Object.assign({id: uid(), l: S.set.list || 'main', n, e: e || catOf(c).e, c, q: o.q ?? null, u: o.u || '', nt: o.nt || '', urg: !!o.urg, by: me0, at: Date.now(), cart: 0, guess: !f && !o.c ? 1 : 0}, o.img ? {img: o.img} : {}, extra);
}
const sameName = (a, b) => sing(a) === sing(b);
const listItems = (l = S.set.list) => S.items.filter(i => i.l === l);
const pending = (l) => listItems(l).filter(i => !i.cart);
const inCart = (l) => listItems(l).filter(i => i.cart);
const curList = () => S.lists.find(l => l.id === S.set.list) || S.lists[0];
/* añade (o junta con lo que ya estaba pendiente) y devuelve {it, dup} */
function addItem(o, extra = {}){
  const l = extra.l || S.set.list || 'main';
  const ex = S.items.find(i => i.l === l && !i.cart && sameName(i.n, o.n));
  if(ex){
    if(o.q != null && o.q !== ex.q){ ex.q = o.q; if(o.u) ex.u = o.u; ex.at = Date.now(); }
    if(o.urg) ex.urg = true;
    if(o.nt && !ex.nt) ex.nt = o.nt;
    return {it: ex, dup: true};
  }
  const it = makeItem(o, Object.assign({l}, extra));
  S.items.push(it);
  return {it, dup: false};
}

/* ---------- historial y predicciones ---------- */
let HCACHE = null, HCACHE_V = '';
function hist(){
  const v = S.trips.length + ':' + sum(S.trips, t => t.it.length) + ':' + (S.trips[S.trips.length - 1] || {}).id + ':' + (S.px || []).length;
  if(HCACHE && HCACHE_V === v) return HCACHE;
  const by = new Map();
  const trips = [...S.trips].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || 0) - (b.t || 0));
  for(const t of trips){
    for(const x of t.it){
      const k = sing(x.n); if(!k) continue;
      let h = by.get(k); if(!h){ h = {k, n: x.n, e: x.e, c: x.c, u: x.u, dates: [], prices: [], count: 0}; by.set(k, h); }
      h.n = x.n; h.e = x.e || h.e; h.c = x.c || h.c; h.count++;
      if(h.dates[h.dates.length - 1] !== t.d) h.dates.push(t.d);
      if(x.p > 0) h.prices.push({d: t.d, s: t.s, p: x.p, q: x.q || 1, pu: x.pu || (x.q ? x.p / x.q : x.p)});
    }
  }
  // precios apuntados a mano (sin ticket)
  for(const x of S.px || []){ const k = sing(x.n); if(!k || !(x.p > 0)) continue; let h = by.get(k); if(!h){ h = {k, n: x.n, e: x.e, c: x.c, u: '', dates: [], prices: [], count: 0}; by.set(k, h); } h.prices.push({d: x.d, s: x.s, p: x.p, q: x.q || 1, pu: x.p / (x.q || 1)}); h.px = 1; }
  for(const h of by.values()) if(h.px) h.prices.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  HCACHE = by; HCACHE_V = v; return by;
}
/* productos que «suele tocar» comprar ya: los comprados en ≥3 días distintos cuyo intervalo habitual ya se ha cumplido */
function dueSuggestions(n = 10){
  const t = today(), onList = new Set(S.items.filter(i => !i.cart).map(i => sing(i.n))), out = [];
  for(const h of hist().values()){
    if(h.dates.length < 3 || onList.has(h.k)) continue;
    const gaps = []; for(let i = 1; i < h.dates.length; i++) gaps.push(diffD(h.dates[i - 1], h.dates[i]));
    const every = Math.max(1, median(gaps)), since = diffD(h.dates[h.dates.length - 1], t);
    if(since >= every * .85) out.push({h, every: Math.round(every), since, score: since / every});
  }
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}
function recentProducts(n = 16){
  const onList = new Set(S.items.filter(i => !i.cart).map(i => sing(i.n)));
  return [...hist().values()].filter(h => h.dates.length && !onList.has(h.k)).sort((a, b) => b.dates[b.dates.length - 1] < a.dates[a.dates.length - 1] ? -1 : b.dates[b.dates.length - 1] > a.dates[a.dates.length - 1] ? 1 : b.count - a.count).slice(0, n);
}
function lastPrice(n, storeId){
  const h = hist().get(sing(n)); if(!h || !h.prices.length) return null;
  const ps = storeId ? h.prices.filter(p => p.s === storeId) : [];
  return (ps.length ? ps : h.prices)[(ps.length ? ps : h.prices).length - 1];
}
function estimate(items, storeId){
  let tot = 0, known = 0;
  for(const i of items){ const lp = lastPrice(i.n, storeId); if(lp){ const units = i.q && lp.q && (i.u === '' || i.u === 'ud' || !i.u) ? i.q / (lp.q || 1) : 1; tot += lp.p * (units > 0 && units < 20 ? units : 1); known++; } }
  return {tot, known};
}
const storeOf = id => S.stores.find(s => s.id === id) || null;
const storeName = id => (storeOf(id) || {}).n || 'Sin tienda';
const storeEmoji = id => (storeOf(id) || {}).e || '🏪';
const catOrder = storeId => { const s = storeOf(storeId); return s && s.ord ? s.ord : CAT_IDS; };
function groupByCat(items, storeId){
  const ord = catOrder(storeId), g = new Map();
  for(const c of ord) g.set(c, []);
  for(const i of items){ const c = CAT_MAP[i.c] ? i.c : 'otr'; if(!g.has(c)) g.set(c, []); g.get(c).push(i); }
  for(const arr of g.values()) arr.sort((a, b) => (b.urg - a.urg) || a.n.localeCompare(b.n, 'es'));
  return [...g.entries()].filter(([, a]) => a.length);
}
function monthKey(d){ return d.slice(0, 7); }
const tripsOfMonth = m => S.trips.filter(t => t.d.slice(0, 7) === m);
