/* ============================================================
   Cesta · interfaz común: iconos, navegación, hojas, avisos
   ============================================================ */
const ICONS = {
  cart:'<path d="M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/>',
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  menu:'<path d="M7 3v8a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9 13v8"/><path d="M17 21V3c-2 1.2-3 3.6-3 7s1 4 3 4"/>',
  bars:'<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  box:'<path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.6 3.5-5.5 6.5-5.5s5.5 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.6"/><path d="M17.5 14.2c2 .2 3.4 1.6 4 4"/>',
  send:'<path d="M4 12 20 4l-6 16-3-7z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  left:'<path d="m15 18-6-6 6-6"/>', right:'<path d="m9 18 6-6-6-6"/>',
  up:'<path d="m18 15-6-6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  scan:'<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 8.5v7M11 8.5v7M13.5 8.5v7M16 8.5v7"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  cam:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  play:'<path d="M7 4v16l13-8z"/>',
  share:'<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sync:'<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>',
  cloudoff:'<path d="M3 3l18 18"/><path d="M8.5 6.3A6 6 0 0 1 18 10h1a3.5 3.5 0 0 1 2 6.4M17 18H7a4.5 4.5 0 0 1-1.3-8.8"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  upload:'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  flame:'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.2 1.5 1.6 2.5 1.8C11 7.5 11.5 5 12 3z"/>',
  receipt:'<path d="M6 3h12v18l-2-1.3L14 21l-2-1.3L10 21l-2-1.3L6 21z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  spark:'<path d="M12 3l1.6 4.6L18 9.2l-4.4 1.6L12 15.4l-1.6-4.6L6 9.2l4.4-1.6z"/><path d="M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  logo:'<path d="M4.5 9.5h15l-1.6 9.2a2 2 0 0 1-2 1.8H8.1a2 2 0 0 1-2-1.8z"/><path d="M8.5 9.5 11 4M15.5 9.5 13 4"/><path d="M9.5 13.5v3M14.5 13.5v3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

const PAGES = {
  inicio: {t:'Inicio', ic:'home'},
  lista:  {t:'Lista', ic:'cart'},
  casa:   {t:'Despensa', ic:'box'},
  menu:   {t:'Menú', ic:'menu'},
  gastos: {t:'Gastos', ic:'bars'},
  ajustes:{t:'Ajustes', ic:'set', hide:true},
  super:  {t:'En el súper', ic:'cart', hide:true, full:true},
};
const UI = {page: 'inicio', q: '', month: null, week: null, panF: '', open: {}, flash: null, sheet: null, superStore: '', price: ''};

function shell(){
  document.body.innerHTML = `
  <div class="app">
    <header class="top" id="top"></header>
    <main id="page"></main>
  </div>
  <nav class="bot" id="bot"></nav>
  <div id="toast"></div><div id="sheet-root"></div>
  <input type="file" id="file-in" class="hidden" accept=".json">`;
}
function renderNav(){
  const pend = pending().length, low = S.pantry.filter(p => p.st !== 'ok').length;
  const b = k => `<a href="#${k}" class="${UI.page === k ? 'on' : ''}">${ic(PAGES[k].ic)}<span>${PAGES[k].t}</span>${k === 'lista' && pend ? `<i class="cnt">${pend}</i>` : ''}${k === 'casa' && low ? `<i class="cnt warn">${low}</i>` : ''}</a>`;
  $('#bot').innerHTML = `<a class="side-brand" href="#inicio">${ic('logo')}<span>Cesta</span></a>` + ['inicio', 'lista', 'casa', 'menu', 'gastos'].map(b).join('') + `<span class="side-sp"></span><button class="side-ai" data-act="ai-open">${ic('spark')}<span>Asistente</span></button><a href="#ajustes" class="side-only ${UI.page === 'ajustes' ? 'on' : ''}">${ic('set')}<span>Ajustes</span></a>`;
  $('#bot').classList.toggle('hidden', !!PAGES[UI.page].full);
  document.body.classList.toggle('full', !!PAGES[UI.page].full);
}
function renderTop(){
  if(PAGES[UI.page].full){ $('#top').innerHTML = ''; $('#top').classList.add('hidden'); return; }
  $('#top').classList.remove('hidden');
  const ppl = S.people.map(p => { const pr = S.pres[p.id]; const shop = pr && pr.on && Date.now() - pr.at < 3 * 3600e3; return `<span class="av-w ${shop ? 'shop' : ''}">${avatar(p.id)}${shop ? '<i title="En el súper">🛒</i>' : ''}</span>`; }).join('');
  $('#top').innerHTML = `<a class="brand" href="#inicio">${ic('logo')}<span>Cesta</span></a>
    <div class="top-r"><span class="ppl">${ppl}</span>${syncDot()}<a class="icon-btn ${UI.page === 'ajustes' ? 'on' : ''}" href="#ajustes" aria-label="Ajustes">${ic('set')}</a></div>`;
}
let LAST_PAGE = null, RENDERING = false, INSTALL_EVT = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL_EVT = e; if(S && UI.page === 'ajustes') render(); });
function render(){
  if(!S || RENDERING) return;
  if(!S.set.guide || !S.people.length){ renderWelcome(); return; }
  const h = (location.hash || '#inicio').slice(1).split('?')[0];
  UI.page = PAGES[h] ? h : 'inicio';
  const fn = {inicio: pgInicio, lista: pgLista, casa: pgCasa, menu: pgMenu, gastos: pgGastos, ajustes: pgAjustes, super: pgSuper}[UI.page];
  const y = window.scrollY, same = LAST_PAGE === UI.page;
  RENDERING = true;
  try{
    renderTop(); renderNav();
    let html;
    try{ html = fn(); }catch(e){ console.error(e); html = `<div class="empty">Algo ha fallado al dibujar esta página: ${esc(e.message)}</div>`; }
    const pg = $('#page');
    pg.className = 'pg-' + UI.page;
    // conservar lo que se está escribiendo en el buscador
    const q = $('#add-q'), hadFocus = q && document.activeElement === q, qv = q ? q.value : '', sel = q ? q.selectionStart : 0;
    pg.innerHTML = (S.demo && !PAGES[UI.page].full ? demoBar() : '') + html;
    if(hadFocus){ const n = $('#add-q'); if(n){ n.value = qv; n.focus(); try{ n.setSelectionRange(sel, sel); }catch(e){} } }
    if(same) window.scrollTo(0, y); else window.scrollTo(0, 0);
    LAST_PAGE = UI.page;
    UI.flash = null;
    setTimeout(dishPhotos, 50);
  } finally { RENDERING = false; }
}
const THEME_MQ = matchMedia('(prefers-color-scheme: dark)');
function themeNow(){ const t = (S && S.set.theme) || 'light'; return t === 'auto' ? (THEME_MQ.matches ? 'dark' : 'light') : t; }
function applyTheme(){
  const t = themeNow();
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', t === 'dark' ? '#0a1322' : '#f4f6fa');
  try{ localStorage.setItem(KEY + '.theme', t); }catch(e){}
}

/* ---------- mosaicos ---------- */
const OFF_IMG = 'https://images.openfoodfacts.org/';
/* foto del producto si la tiene (solo de Open Food Facts); si falla la carga, queda el emoji */
function pic(x){
  const e = esc(x.e || catOf(x.c).e), own = x.img && String(x.img).startsWith(OFF_IMG) ? x.img : '', src = own || mdbImg(x);
  return src ? `<span class="ph ${own ? 'off' : ''}"><span class="em">${e}</span><img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.parentNode.classList.add('ok')" onerror="this.remove()"></span>` : e;
}
function tile(i, o = {}){
  const c = catOf(i.c), q = qtyTxt(i.q, i.u);
  const sub = [q, i.nt].filter(Boolean).join(' · ');
  const lp = o.price ? lastPrice(i.n, o.store) : null;
  return `<button class="tile ${i.cart ? 'in' : ''} ${i.urg && !i.cart ? 'urg' : ''} ${UI.flash === i.id ? 'flash' : ''} ${o.big ? 'big' : ''}" style="--cc:${c.col}" data-act="${o.act || 'it-tap'}" data-id="${esc(i.id)}" data-lp="it">
    <span class="te">${pic(i)}</span>
    <span class="tn">${esc(i.n)}</span>
    ${sub ? `<span class="tq">${esc(sub)}</span>` : ''}
    ${lp ? `<span class="tp">≈ ${fmt(lp.p)}</span>` : ''}
    ${i.urg && !i.cart ? `<span class="tu" title="Urgente">${ic('flame')}</span>` : ''}
    ${S.people.length > 1 && i.by && !o.noWho ? `<span class="tw" style="--c:${pcol(i.by)}" title="Lo añadió ${esc(pname(i.by))}">${esc(pinit(i.by))}</span>` : ''}
    ${i.cart ? `<span class="tc">${ic('check')}</span>` : ''}
  </button>`;
}
/* mosaico de producto para añadir (catálogo, sugerencias, recientes) */
function ptile(p, o = {}){
  const c = catOf(p.c);
  return `<button class="tile add ${o.cls || ''}" style="--cc:${c.col}" data-act="${o.act || 'p-add'}" data-n="${esc(p.n)}" data-e="${esc(p.e || '')}" data-c="${esc(p.c || '')}" ${p.img ? `data-img="${esc(p.img)}"` : ''} ${o.q ? `data-q="${esc(o.q)}" data-u="${esc(o.u || '')}"` : ''} ${o.attrs || ''}>
    <span class="te">${pic(p)}</span><span class="tn">${esc(p.n)}</span>${o.sub ? `<span class="tq">${o.sub}</span>` : ''}${o.badge ? `<span class="tb">${o.badge}</span>` : ''}</button>`;
}
const catHead = (cid, n, right = '') => { const c = catOf(cid); return `<div class="ch" style="--cc:${c.col}"><span class="che">${c.e}</span><span class="chn">${esc(c.n)}</span><span class="chc">${n}</span>${right}</div>`; };

/* ---------- hojas (ventanas desde abajo) ---------- */
function openSheet({title, body, foot = '', cls = '', onClose = null}){
  const root = $('#sheet-root');
  root.innerHTML = `<div class="sh-bg" data-act="sheet-close"></div><div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="sh-grab"></div><div class="sh-h"><h3>${title}</h3><button class="icon-btn" data-act="sheet-close" aria-label="Cerrar">${ic('x')}</button></div><div class="sh-b">${body}</div>${foot ? `<div class="sh-f">${foot}</div>` : ''}</div>`;
  root.classList.add('on'); document.body.classList.add('noscroll');
  const tt = $('#toast'); if(tt){ tt.classList.remove('on'); clearTimeout(TOAST_T); }
  UI.sheet = {onClose};
  requestAnimationFrame(() => root.classList.add('in'));
}
function sheetBody(html){ const b = $('#sheet-root .sh-b'); if(b) b.innerHTML = html; }
function sheetFoot(html){ let f = $('#sheet-root .sh-f'); if(!f && html){ const s = $('#sheet-root .sheet'); if(!s) return; f = document.createElement('div'); f.className = 'sh-f'; s.appendChild(f); } if(f) f.innerHTML = html; }
function closeSheet(){
  const root = $('#sheet-root'); if(!root.classList.contains('on')) return;
  const cb = UI.sheet && UI.sheet.onClose; UI.sheet = null;
  root.classList.remove('in'); document.body.classList.remove('noscroll');
  setTimeout(() => { if(!UI.sheet){ root.classList.remove('on'); root.innerHTML = ''; } }, 220);
  if(cb) cb();
  if(UI.dirty){ UI.dirty = false; render(); }
}
const sheetOpen = () => !!UI.sheet;

/* ---------- avisos ---------- */
let TOAST_T = null, UNDO = null;
function toast(msg, undo, ms = 3800){
  const el = $('#toast'); if(!el) return;
  UNDO = undo || null;
  el.innerHTML = `<div class="toast"><span>${msg}</span>${undo ? `<button data-act="undo">${ic('undo')} Deshacer</button>` : ''}</div>`;
  el.classList.add('on'); clearTimeout(TOAST_T);
  TOAST_T = setTimeout(() => { el.classList.remove('on'); UNDO = null; }, undo ? Math.max(ms, 5000) : ms);
}
const buzz = (ms = 12) => { try{ const ua = navigator.userActivation; if(ua && !ua.hasBeenActive) return; navigator.vibrate && navigator.vibrate(ms); }catch(e){} };

/* ---------- controles ---------- */
const field = (label, inner, cls = '') => `<label class="fld ${cls}"><span>${label}</span>${inner}</label>`;
const inp = (id, v = '', a = '') => `<input class="inp" id="${id}" value="${esc(v)}" ${a}>`;
const chips = (name, opts, cur, act = 'chip') => `<div class="chips" data-name="${name}">${opts.map(([v, t]) => `<button class="chip ${String(v) === String(cur) ? 'on' : ''}" data-act="${act}" data-name="${name}" data-v="${esc(v)}">${t}</button>`).join('')}</div>`;
const chipVal = (name, root = document) => { const c = $(`.chips[data-name="${name}"] .chip.on`, root); return c ? c.dataset.v : ''; };
const EMOJIS = '🥦🥕🍅🥔🧅🧄🥬🥒🫑🍆🌽🍄🥑🍌🍎🍐🍊🍋🍇🍓🫐🍉🍈🍍🥝🍑🥭🍒🥥🥖🍞🥐🫓🥨🍔🌭🍕🍗🥩🍖🥓🐔🦃🐟🍣🍤🦑🐙🦪🧀🥚🥛🧈🥣🍮🍝🍚🫘🫒🧂🥫🍯🍓🍫🍪🧁🍩🍿🥜🍬☕🍵🧃🥤💧🍺🍷🍾🧊🍦🧻🧴🧼🪥🪒🧺🧽🧹🗑️💡🔋🐶🐱🐾💊🩹🎁🛍️🌮🌯🥙🥘🍲🍛🍜🥗🍱🥟🍳🧇🥞🍰🎂'.match(/\p{Extended_Pictographic}️?/gu);
const emojiPicker = (cur) => `<div class="emo">${[...new Set(EMOJIS)].map(e => `<button class="${e === cur ? 'on' : ''}" data-act="emo" data-v="${e}">${e}</button>`).join('')}</div>`;

/* ---------- pulsación larga en los mosaicos ---------- */
let LP = {t: null, fired: false, x: 0, y: 0};
function bindLongPress(){
  const start = e => {
    const el = e.target.closest('[data-lp]'); if(!el) return;
    LP.fired = false; LP.x = e.clientX; LP.y = e.clientY; clearTimeout(LP.t);
    LP.t = setTimeout(() => { LP.fired = true; buzz(20); if(el.dataset.lp === 'it') itemSheet(el.dataset.id); else if(el.dataset.lp === 'pan') panSheet(el.dataset.id); }, 480);
  };
  const cancel = e => { if(e && e.type === 'pointermove' && Math.hypot(e.clientX - LP.x, e.clientY - LP.y) < 10) return; clearTimeout(LP.t); };
  document.addEventListener('pointerdown', start, {passive: true});
  ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(t => document.addEventListener(t, cancel, {passive: true}));
  document.addEventListener('contextmenu', e => { const el = e.target.closest('[data-lp]'); if(el){ e.preventDefault(); clearTimeout(LP.t); LP.fired = true; if(el.dataset.lp === 'it') itemSheet(el.dataset.id); else panSheet(el.dataset.id); } });
}

/* ---------- gráficas sencillas (SVG) ---------- */
function barChart(rows, o = {}){
  // rows: [{l, v, hi}]
  const W = 320, H = 130, max = Math.max(1, ...rows.map(r => r.v)), bw = W / rows.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="${esc(o.label || 'Gráfica')}">${rows.map((r, i) => {
    const h = Math.max(r.v > 0 ? 3 : 0, (r.v / max) * H), x = i * bw + bw * .18, w = bw * .64;
    return `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" rx="5" class="${r.hi ? 'hi' : ''}"><title>${esc(r.l)}: ${fmt(r.v)}</title></rect>${r.v > 0 ? `<text x="${x + w / 2}" y="${H - h - 5}" class="v">${fmt0(r.v).replace(' €', '')}</text>` : ''}<text x="${x + w / 2}" y="${H + 16}" class="l">${esc(r.l)}</text>`;
  }).join('')}</svg>`;
}
function hbars(rows){
  const max = Math.max(1, ...rows.map(r => r.v));
  return `<div class="hbars">${rows.map(r => `<div class="hb"><span class="hbl">${r.l}</span><span class="hbt"><i style="width:${clamp(r.v / max * 100, 2, 100)}%;${r.col ? 'background:' + r.col : ''}"></i></span><span class="hbv">${r.vt || fmt(r.v)}</span></div>`).join('')}</div>`;
}
