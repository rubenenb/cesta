/* ============================================================
   Cesta · fotos reales, menús de Pulso, escáner, precios a mano y ofertas
   ============================================================ */

/* ---------- fotos de ingredientes (TheMealDB) y de platos (Wikipedia) ---------- */
const MDB_K = 'cesta.mdb', MDB_URL = 'https://www.themealdb.com/images/ingredients/', WIKI_IMG = 'https://upload.wikimedia.org/';
let MDB = null, MDB_ANY = false;
(function(){ const c = lsGet(MDB_K, null); if(c && Array.isArray(c.l) && Date.now() - c.at < 14 * 864e5) MDB = new Set(c.l); })();
async function mdbLoad(){
  if(MDB || MDB_ANY) return;
  try{
    const r = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?i=list'); if(!r.ok) throw new Error(r.status);
    const l = ((await r.json()).meals || []).map(m => String(m.strIngredient || '').trim().toLowerCase().replace(/\s+/g, '_')).filter(Boolean);
    if(l.length < 50) throw new Error('lista corta');
    MDB = new Set(l); lsSet(MDB_K, {at: Date.now(), l});
  }catch(e){ MDB_ANY = true; }     // sin la lista se prueba el primer nombre; si la foto no existe, queda el emoji
  if(S && S.set.guide && !sheetOpen()) render();
}
function mdbImg(x){
  if(!MDB && !MDB_ANY) return '';
  const p = x.en ? x : keyIndex().get(sing(x.n)); if(!p || !p.en) return '';
  const c = p.en.split('|'), n = MDB ? c.find(k => MDB.has(k)) : c[0];
  return n ? MDB_URL + n + '.png/medium' : '';
}
async function dishPhotos(){
  if(dishPhotos.busy || navigator.onLine === false) return;
  const todo = S.recipes.filter(r => r.img === undefined && r.n).slice(0, 4); if(!todo.length) return;
  dishPhotos.busy = true; let ch = false;
  for(const r of todo){
    try{
      const j = await (await fetch('https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=480&gsrsearch=' + encodeURIComponent(r.n))).json();
      const pg = Object.values((j.query || {}).pages || {})[0], src = pg && pg.thumbnail ? String(pg.thumbnail.source) : '';
      r.img = src.startsWith(WIKI_IMG) ? src : ''; ch = true;
    }catch(e){ break; }
  }
  dishPhotos.busy = false;
  if(ch){ for(const m of Object.values(S.menu)) for(const x of Object.values(m)){ const r = x && S.recipes.find(q => q.id === x.r); if(r) x.img = r.img; } save({quiet: !!S.demo}); if(!sheetOpen()) render(); if(S.recipes.some(r => r.img === undefined)) setTimeout(dishPhotos, 600); }
}
const dishPic = x => { const r = (x.r && S.recipes.find(q => q.id === x.r)) || x, src = r.img || x.img; return src && String(src).startsWith(WIKI_IMG) ? `<span class="dph" style="background-image:url('${esc(src).replace(/'/g, '%27')}')"></span>` : `<span class="dph none">${esc(x.e || r.e || '🍽️')}</span>`; };

/* ---------- precios apuntados a mano (sin ticket) ---------- */
function priceSheet(o){
  UI.px = o;
  const lp = lastPrice(o.n), st = UI.superStore || S.set.store || defStore();
  openSheet({title: `💶 Precio de ${esc(o.n)}`, body: `${field('¿Cuánto cuesta?', `<div class="money"><input id="px-v" inputmode="decimal" placeholder="${lp ? numTxt(lp.p) : '0,00'}"><span>€</span></div>`)}
    ${field('¿Dónde?', chips('pxs', S.stores.map(s => [s.id, esc(s.e) + ' ' + esc(s.n)]), st))}
    <div class="note">${lp ? `Último precio apuntado: <b>${fmt(lp.p)}</b> en ${esc(storeName(lp.s))} (${shortDate(lp.d)}).` : 'Con dos o tres precios apuntados, la app ya compara supermercados y avisa si sube.'}</div>`,
    foot: `<span class="sp"></span><button class="btn pri" data-act="px-save">Guardar precio</button>`});
  setTimeout(() => { const i = $('#px-v'); if(i) i.focus(); }, 250);
}

/* ---------- menús de Pulso ---------- */
const PZ_K = KEY + '.pulso';
const pzSrc = () => (S.set.pulso || []).filter(x => x && x.r && person(x.p));
async function pzFetchOne(src, ws){
  const r = await ghFetch('GET', 'datos/' + ws.slice(0, 7) + '.json.gz', {raw: true, cfg: {owner: GH.owner, repo: src.r, token: GH.token}});
  if(r.status === 404) return null;
  if(!r.ok) throw new Error('GitHub respondió ' + r.status);
  const v = (JSON.parse(await gunzip(await r.arrayBuffer())).p || {})['shop/' + ws];
  return v == null ? [] : typeof v === 'string' ? JSON.parse(v) : v;
}
async function pzRefresh(force){
  const srcs = pzSrc(), ws = monday(today()), c = lsGet(PZ_K, null);
  if(!GH || !srcs.length || pzRefresh.busy) return;
  if(!force && c && c.ws === ws && Date.now() - c.at < 10 * 60e3) return;
  pzRefresh.busy = true;
  const data = {}, err = {};
  await Promise.all(srcs.map(async s => { try{ const v = await pzFetchOne(s, ws); if(v == null) err[s.p] = 'La clave de GitHub no llega a «' + s.r + '» o Pulso aún no ha publicado nada este mes.'; else data[s.p] = v; }catch(e){ err[s.p] = e.message; } }));
  lsSet(PZ_K, {ws, at: Date.now(), data, err}); pzRefresh.busy = false;
  if(!sheetOpen() && (UI.page === 'menu' || UI.page === 'inicio')) render();
}
function pzAgg(c){
  const m = new Map();
  for(const [pid, list] of Object.entries((c && c.data) || {})) for(const x of list || []){
    if(!x || !x.n) continue;
    const dry = /≈\s*([\d.,]+)\s*g en seco/.exec(x.q || ''), g = dry ? parseNum(dry[1]) : +x.g || 0;
    const cnt = !dry && /^([\d.,]+)\s+(?!g\b|kg\b|ml\b|l\b)\S/i.exec(x.q || '');
    const name = String(x.n).replace(/\s*\(.*?\)/g, '').trim(), f = findProduct(name), key = f ? sing(f.p.n) : sing(name);
    const a = m.get(key) || {n: f ? f.p.n : cap1(name), e: f ? f.p.e : '🍽️', c: f ? f.p.c : 'otr', g: 0, cnt: 0, allCnt: true, liq: false, who: {}};
    a.g += g; if(cnt) a.cnt += parseNum(cnt[1]); else a.allCnt = false;
    a.liq = a.liq || x.c === 'beb' || /^(leche|bebida|zumo|agua|caldo)/i.test(name);
    a.who[pid] = (a.who[pid] || 0) + g; m.set(key, a);
  }
  const out = [...m.values()];
  for(const a of out){
    if(a.allCnt && a.cnt > 0){ a.q = Math.ceil(a.cnt); a.u = ''; }
    else if(a.liq){ if(a.g >= 950){ a.q = Math.ceil(a.g / 100) / 10; a.u = 'L'; } else { a.q = Math.ceil(a.g / 50) * 50; a.u = 'ml'; } }
    else if(a.g >= 950){ a.q = Math.ceil(a.g / 100) / 10; a.u = 'kg'; } else { a.q = Math.max(10, Math.ceil(a.g / 10) * 10); a.u = 'g'; }
  }
  return out.sort((a, b) => (CAT_IDS.indexOf(a.c) - CAT_IDS.indexOf(b.c)) || a.n.localeCompare(b.n, 'es'));
}
/* lo que falta: sin lo que ya está en la lista y, salvo que se pida todo, sin lo que la despensa marca como «Hay» */
function pzMissing(agg, all){
  const have = new Set(S.pantry.filter(p => p.st === 'ok').map(p => sing(p.n))), on = new Set(S.items.filter(i => !i.cart).map(i => sing(i.n)));
  return agg.filter(a => !on.has(sing(a.n)) && (all || !have.has(sing(a.n))));
}
function pzCard(mini){
  if(S.demo) return '';
  const srcs = pzSrc();
  if(!srcs.length) return mini ? '' : `<button class="banner-btn" data-act="pz-setup">🥗 <span><b>¿Llevan el menú en Pulso?</b> Conéctenlo y la compra de la semana de cada uno sale sola</span><span class="go">Conectar ${ic('right')}</span></button>`;
  if(!GH) return mini ? '' : `<div class="note">Para leer los menús de Pulso, primero activen la sincronización en Ajustes.</div>`;
  const c = lsGet(PZ_K, null), ws = monday(today());
  if(!c || c.ws !== ws || Date.now() - c.at > 10 * 60e3) setTimeout(pzRefresh, 0);
  if(!c || c.ws !== ws) return mini ? '' : `<section class="card pz"><div class="card-h"><h3>🥗 Menús de Pulso</h3></div><div class="ai-load"><span></span><span></span><span></span><p>Leyendo los menús de la semana…</p></div></section>`;
  const agg = pzAgg(c), miss = pzMissing(agg), home = pzMissing(agg, true).filter(a => !miss.includes(a));
  if(mini) return miss.length ? `<button class="banner-btn in" data-act="pz-add">🥗 <span>Faltan <b>${miss.length} cosas</b> de los menús de Pulso de esta semana</span><span class="go">Añadir ${ic('right')}</span></button>` : '';
  const ppl = srcs.map(s => { const n = (c.data[s.p] || []).length, er = c.err[s.p]; return `<span class="pz-p ${er ? 'bad' : ''}" title="${esc(er || '')}">${avatar(s.p)} ${esc(pname(s.p))} · ${er ? 'sin datos' : n ? n + ' alimentos' : 'sin menú esta semana'}</span>`; }).join('');
  const errs = Object.entries(c.err || {}).map(([p, e]) => `<div class="note bad-t">${esc(pname(p))}: ${esc(e)}</div>`).join('');
  return `<section class="card pz"><div class="card-h"><h3>🥗 Menús de Pulso <small class="dim">esta semana</small></h3><button class="icon-btn" data-act="pz-reload" aria-label="Actualizar">${ic('sync')}</button></div>
    <div class="pz-ppl">${ppl}</div>${errs}
    ${agg.length ? `<div class="pz-l">${agg.map(a => { const ok = !miss.includes(a); return `<span class="${ok ? 'ok' : ''}" title="${esc(Object.entries(a.who).map(([p, g]) => pname(p) + ' ' + Math.round(g) + ' g').join(' · '))}">${pic(a)} ${esc(a.n)} <b>${esc(qtyTxt(a.q, a.u))}</b>${ok ? (home.includes(a) ? ' 🏠' : ' ✓') : ''}</span>`; }).join('')}</div>
    <div class="row-btns"><button class="btn pri" data-act="pz-add" ${miss.length ? '' : 'disabled'}>${ic('cart')} ${miss.length ? `Añadir ${miss.length} a la lista` : 'Todo en la lista o en casa'}</button>${home.length ? `<button class="btn" data-act="pz-add" data-all="1">Añadir también lo de casa · ${home.length}</button>` : ''}</div>
    <div class="note">Cantidades sumadas de los dos para toda la semana (en seco cuando Pulso lo indica). ✓ ya está en la lista · 🏠 la despensa dice que hay.</div>` : (errs ? '' : '<div class="note">Ninguno tiene menú en Pulso esta semana. Cuando lo preparen allí, aparecerá aquí.</div>')}</section>`;
}
function pzSetup(){
  const cur = S.set.pulso || [];
  openSheet({title: '🥗 Menús de Pulso', body: `<p class="lead-s">Cesta lee la lista de la compra que Pulso calcula con el menú de cada uno y junta las cantidades de los dos.</p>
    ${S.people.map(p => { const v = (cur.find(x => x.p === p.id) || {}).r || ''; return field(`${avatar(p.id)} Repositorio de datos de Pulso de ${esc(p.n)}`, `<input class="inp" data-pz="${esc(p.id)}" value="${esc(v)}" placeholder="pulso-datos" autocapitalize="none" autocomplete="off">`); }).join('')}
    <div class="note">Es el repositorio privado donde cada perfil de Pulso guarda sus datos (déjenlo vacío si esa persona no usa Pulso). La clave de GitHub de Cesta tiene que poder leer esos repositorios, y cada uno debe abrir Pulso una vez para que publique su lista.</div>`,
    foot: `<span class="sp"></span><button class="btn pri" data-act="pz-save">Guardar</button>`});
}

/* ---------- escáner de códigos de barras ---------- */
const SCAN = {stream: null, t: null, last: '', native: null, on: false};
const eanOk = c => { if(!/^(\d{8}|\d{12,13})$/.test(c)) return false; const d = c.split('').map(Number), k = d.pop(); let s = 0; d.reverse().forEach((v, i) => { s += v * (i % 2 ? 1 : 3); }); return (10 - s % 10) % 10 === k; };
async function scanDecode(canvas){
  if(SCAN.native){ try{ const r = await SCAN.native.detect(canvas); return r && r[0] ? r[0].rawValue : null; }catch(e){ return null; } }
  if(typeof Quagga === 'undefined') return null;
  // primero una pasada rápida por el centro de la imagen (donde está la guía); si no sale, buscando el código por toda ella
  const src = canvas.toDataURL('image/jpeg', .92), base = {src, numOfWorkers: 0, inputStream: {size: Math.max(canvas.width, 640)}, decoder: {readers: ['ean_reader', 'ean_8_reader']}};
  const run = extra => new Promise(res => { try{ Quagga.decodeSingle(Object.assign({}, base, extra), r => res(r && r.codeResult ? r.codeResult.code : null)); }catch(e){ res(null); } });
  return (await run({locate: false})) || (await run({locate: true, locator: {patchSize: 'large', halfSample: false}}));
}
function scanStop(){ SCAN.on = false; clearTimeout(SCAN.t); if(SCAN.stream){ SCAN.stream.getTracks().forEach(t => t.stop()); SCAN.stream = null; } }
async function scanOpen(){
  openSheet({title: 'Escanear producto', cls: 'scan-sh', onClose: () => { scanStop(); if(UI.dirty){ UI.dirty = false; render(); } },
    body: `<div id="scan-v"><video id="scan-vid" playsinline autoplay muted></video><div class="scan-fr"><i></i></div><p class="scan-h">Apunten al código de barras</p></div>
      <div class="scan-man"><input class="inp" id="scan-code" inputmode="numeric" placeholder="…o escriban el número del código" data-enter="scan-manual"><button class="btn" data-act="scan-manual">Buscar</button></div><div id="scan-res"></div>`});
  if(SCAN.native === null){ SCAN.native = false; try{ if('BarcodeDetector' in window){ const f = await BarcodeDetector.getSupportedFormats(); if(f.includes('ean_13')) SCAN.native = new BarcodeDetector({formats: ['ean_13', 'ean_8', 'upc_a']}); } }catch(e){} }
  scanStart();
}
async function scanStart(){
  const v = $('#scan-vid'), box = $('#scan-v'); if(!v) return;
  $('#scan-res').innerHTML = ''; box.classList.remove('hidden'); SCAN.last = '';
  try{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    SCAN.stream = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}});
    if(!$('#scan-vid')){ scanStop(); return; }
    v.srcObject = SCAN.stream; await v.play().catch(() => {});
    SCAN.on = true; scanLoop();
  }catch(e){ box.classList.add('hidden'); $('#scan-res').innerHTML = `<div class="note">No se puede usar la cámara aquí${e && e.name === 'NotAllowedError' ? ' (falta el permiso)' : ''}. Escriban el número que hay debajo del código de barras.</div>`; }
}
async function scanLoop(){
  if(!SCAN.on) return;
  const v = $('#scan-vid'); if(!v){ scanStop(); return; }
  if(v.videoWidth){
    const c = scanLoop.c || (scanLoop.c = document.createElement('canvas')), w = v.videoWidth, h = v.videoHeight, ch = Math.round(h * .5);
    c.width = Math.min(960, w); c.height = Math.round(ch * c.width / w);
    c.getContext('2d').drawImage(v, 0, (h - ch) / 2, w, ch, 0, 0, c.width, c.height);
    const code = await scanDecode(c);
    if(code && eanOk(code)){ if(SCAN.native || code === SCAN.last){ buzz(40); scanStop(); return scanFound(code); } SCAN.last = code; }
  }
  if(SCAN.on) SCAN.t = setTimeout(scanLoop, SCAN.native ? 160 : 60);
}
async function offByCode(code){
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_es,brands,quantity,image_front_small_url,categories_tags`);
  const j = await r.json(); if(!j || j.status !== 1 || !j.product) return null;
  const h = j.product, n = cap1(String(h.product_name_es || h.product_name || '').replace(/\s+/g, ' ').trim()).slice(0, 44); if(n.length < 2) return null;
  const br = String(h.brands || '').split(',')[0].trim().slice(0, 26), c = offCat(h.categories_tags, n), fp = findProduct(n), img = String(h.image_front_small_url || '');
  return {n, br, c, e: fp ? fp.p.e : catOf(c).e, nt: [br, String(h.quantity || '').slice(0, 16)].filter(Boolean).join(' · '), img: img.startsWith(OFF_IMG) ? img : '', ean: code};
}
/* precios vistos por otros compradores (Open Prices, de Open Food Facts); si no responde, no se muestra nada */
async function openPrices(code){
  try{
    const j = await (await fetch(`https://prices.openfoodfacts.org/api/v1/prices?product_code=${code}&currency=EUR&order_by=-date&size=5`)).json();
    return (j.items || []).filter(p => p && p.price > 0).slice(0, 3).map(p => ({p: +p.price, d: String(p.date || ''), w: [(p.location || {}).osm_name, (p.location || {}).osm_address_city].filter(Boolean).join(', ')}));
  }catch(e){ return []; }
}
async function scanFound(code){
  const box = $('#scan-v'), res = $('#scan-res'); if(!res) return;
  if(box) box.classList.add('hidden');
  res.innerHTML = aiLoading('Buscando el producto…');
  let p = S.catalog.find(x => x.ean === code); if(p) p = {n: p.n, br: (p.al || [])[0] || '', c: p.c, e: p.e, nt: p.nt || '', img: p.img, ean: code};
  if(!p){ try{ p = await offByCode(code); }catch(e){ p = null; } }
  if(!$('#scan-res')) return;
  UI.scan = {code, p};
  if(!p){ res.innerHTML = `<div class="scan-card"><div class="sc-e">🤷</div><div class="sc-t"><b>No conozco este código</b><small>${esc(code)}</small></div></div>${field('¿Qué producto es?', `<input class="inp" id="scan-name" placeholder="Nombre del producto" data-enter="scan-name">`)}<div class="row-btns"><button class="btn pri" data-act="scan-name">${ic('cart')} Añadir a la lista</button><button class="btn" data-act="scan-again">Escanear otro</button></div>`; return; }
  const pend = S.items.find(i => !i.cart && (i.ean === code || sameName(i.n, p.n) || (findProduct(i.n) && findProduct(p.n) && findProduct(i.n).p === findProduct(p.n).p)));
  let auto = '';
  if(UI.page === 'super' && pend){ pend.cart = Date.now(); pend.cby = S.set.me; if(!pend.img && p.img) pend.img = p.img; pend.ean = code; save({fast: true}); UI.dirty = true; auto = `<div class="ai-note ok">${ic('check')}<p><b>${esc(pend.n)}</b> estaba en la lista: ya está en el carro.</p></div>`; }
  const lp = lastPrice(p.n);
  res.innerHTML = `${auto}<div class="scan-card"><div class="sc-e">${pic(p)}</div><div class="sc-t"><b>${esc(p.n)}</b><small>${esc(p.nt || catOf(p.c).n)}</small>${lp ? `<small>Su último precio: <b>${fmt(lp.p)}</b> en ${esc(storeName(lp.s))}</small>` : ''}</div></div><div id="scan-op"></div>
    <div class="row-btns">${auto ? '' : `<button class="btn pri" data-act="scan-add">${ic('cart')} ${pend ? 'Ya está en la lista' : 'A la lista'}</button>`}<button class="btn" data-act="scan-pan">🏠 A la despensa</button><button class="btn" data-act="scan-px">💶 Apuntar precio</button><button class="btn ghost" data-act="scan-again">Escanear otro</button></div>`;
  openPrices(code).then(ps => { const el = $('#scan-op'); if(el && ps.length) el.innerHTML = `<div class="note">Precios vistos por otros compradores: ${ps.map(x => `<b>${fmt(x.p)}</b>${x.w ? ' · ' + esc(x.w) : ''}${x.d ? ' (' + esc(x.d.slice(0, 10)) + ')' : ''}`).join(' — ')}</div>`; });
}
function scanRemember(p){ if(!S.catalog.some(x => x.ean === p.ean)){ S.catalog.unshift({id: 'c' + uid(), n: p.n, e: p.e, c: p.c, u: '', al: p.br && !sameName(p.br, p.n) ? [p.br] : [], img: p.img, ean: p.ean, nt: p.nt}); S.catalog = S.catalog.slice(0, 400); } }

/* ---------- ofertas de la semana (IA con búsqueda en la web) ---------- */
const OF_K = 'cesta.ofertas';
async function aiOffers(){
  const used = new Map(); for(const t of S.trips) used.set(t.s, (used.get(t.s) || 0) + 1);
  const stores = (used.size ? [...used.entries()].sort((a, b) => b[1] - a[1]).map(x => storeName(x[0])) : S.stores.map(s => s.n)).filter(n => !/^(otro|mercado|sin tienda)/i.test(n)).slice(0, 3);
  const want = [...new Set(pending().map(i => i.n).concat([...hist().values()].filter(h => h.dates.length >= 2).sort((a, b) => b.dates.length - a.dates.length).slice(0, 25).map(h => h.n)))].slice(0, 45);
  const sys = [SK.base, SK.offers].join('\n\n');
  const tools = [{type: 'web_search_20250305', name: 'web_search', max_uses: 4, user_location: {type: 'approximate', country: 'ES', timezone: 'Europe/Madrid'}}, TOOLS.ofertas];
  const msgs = [{role: 'user', content: `Hoy es ${today()}. Supermercados de la casa: ${stores.join(', ') || 'los principales de España'}.\nLo que tienen en la lista o compran a menudo: ${want.join(', ') || 'compra básica de una casa'}.\nBusca las ofertas vigentes esta semana y entrégalas con la herramienta «ofertas».`}];
  for(let k = 0; k < 5; k++){
    const j = await aiCall({system: sys, messages: msgs, tools, max: 12000, effort: 'medium', allowCut: true});
    const tu = (j.content || []).find(b => b.type === 'tool_use' && b.name === 'ofertas');
    if(tu) return aiFix(tu.input, TOOLS.ofertas.input_schema);
    msgs.push({role: 'assistant', content: j.content});
    if(j.stop_reason === 'pause_turn') continue;                    // búsqueda larga: se reenvía tal cual para que siga
    msgs.push({role: 'user', content: 'Ahora entrégalo llamando a la herramienta «ofertas» (lista vacía si no has encontrado ofertas fiables).'});
  }
  throw new Error('La IA no ha devuelto las ofertas. Prueben otra vez.');
}
function offersBody(o){
  const L = (o.ofertas || []).filter(x => x && x.producto && x.tienda);
  if(!L.length) return `<div class="empty">No he encontrado ofertas fiables esta semana para sus supermercados.${o.nota ? '<br>' + esc(o.nota) : ''}</div>`;
  UI.offers = L;
  const on = new Set(pending().map(i => sing(i.n)));
  return `${o.nota ? `<div class="ai-note">${ic('spark')}<p>${esc(o.nota)}</p></div>` : ''}<div class="offs">${L.map((x, k) => { const ok = /^https?:\/\//.test(x.fuente || ''); return `<div class="off"><div class="off-h"><b>${esc(x.producto)}</b><span class="off-p">${esc(x.precio || '')}</span></div><small>${esc(x.tienda)}${x.antes ? ' · antes ' + esc(x.antes) : ''}${x.hasta ? ' · hasta ' + esc(x.hasta) : ''}</small><div class="off-b2">${ok ? `<a class="lnk" href="${esc(x.fuente)}" target="_blank" rel="noopener noreferrer">Ver fuente</a>` : ''}<button class="btn sm" data-act="offer-add" data-k="${k}" ${on.has(sing(x.lista || x.producto)) ? 'disabled' : ''}>${ic('cart')} ${on.has(sing(x.lista || x.producto)) ? 'En la lista' : 'A la lista'}</button></div></div>`; }).join('')}</div><div class="note">Encontradas hoy en la web por la IA. Pueden cambiar por tienda o agotarse: compruébenlas antes de contar con ellas.</div>`;
}

Object.assign(ACT, {
  'px-open': el => priceSheet({n: el.dataset.n, e: el.dataset.e, c: el.dataset.c}),
  'px-save': () => {
    const o = UI.px, v = parseNum($('#px-v').value); if(!o) return closeSheet();
    if(!isFinite(v) || v <= 0) return toast('Pongan el precio.');
    S.px.push({id: uid(), n: o.n, e: o.e || emojiFor(o.n), c: o.c || 'otr', s: chipVal('pxs') || defStore(), p: Math.round(v * 100) / 100, q: 1, d: today(), by: S.set.me});
    closeSheet(); commit(); toast(`💶 Precio de ${esc(o.n)} guardado`);
  },
  'pz-setup': () => pzSetup(),
  'pz-save': () => { S.set.pulso = $$('[data-pz]').map(el => ({p: el.dataset.pz, r: el.value.trim().split('/').pop()})).filter(x => x.r); lsSet(PZ_K, null); closeSheet(); commit(); pzRefresh(true); },
  'pz-reload': () => { toast('Leyendo los menús de Pulso…', null, 1500); pzRefresh(true); },
  'pz-add': el => { const c = lsGet(PZ_K, null); if(!c) return; const miss = pzMissing(pzAgg(c), !!(el && el.dataset.all)); const r = addParsed(miss.map(a => ({n: a.n, e: a.e, c: a.c, q: a.q, u: a.u, nt: 'Menú de Pulso'})), 'pulso'); commit({fast: true}); toast(`🥗 ${addMsg(r)} de los menús de Pulso`); },
  'scan': () => scanOpen(),
  'scan-again': () => scanStart(),
  'scan-manual': () => { const c = ($('#scan-code').value || '').replace(/\D/g, ''); if(!eanOk(c)) return toast('Ese número no parece un código de barras completo.'); scanStop(); scanFound(c); },
  'scan-add': () => { const p = UI.scan && UI.scan.p; if(!p) return; const r = addItem({n: p.n, e: p.e, c: p.c, nt: p.nt, img: p.img, keepName: true}, {ean: p.ean}); scanRemember(p); save({fast: true}); renderNav(); UI.dirty = true; toast(r.dup ? `${esc(p.n)} ya estaba en la lista` : `${esc(p.e)} ${esc(p.n)} añadido`, null, 2000); scanStart(); },
  'scan-pan': () => { const p = UI.scan && UI.scan.p; if(!p) return; panNew({n: p.n, e: p.e, c: p.c}); scanRemember(p); save(); UI.dirty = true; toast(`${esc(p.n)} en la despensa`, null, 2000); scanStart(); },
  'scan-px': () => { const p = UI.scan && UI.scan.p; if(!p) return; scanRemember(p); scanStop(); priceSheet({n: p.n, e: p.e, c: p.c}); },
  'scan-name': () => { const n = ($('#scan-name').value || '').trim(), code = UI.scan && UI.scan.code; if(!n) return toast('Escriban el nombre.'); const f = findProduct(n), p = {n: cap1(n), e: f ? f.p.e : '🛍️', c: f ? f.p.c : 'otr', br: '', nt: '', img: '', ean: code}; addItem({n: p.n, e: p.e, c: p.c, keepName: true}, {ean: code}); scanRemember(p); save({fast: true}); renderNav(); UI.dirty = true; aiClassifyLater(); toast(`${esc(p.n)} añadido; la próxima vez lo reconozco`, null, 2400); scanStart(); },
  'offers': () => aiGo('Ofertas de la semana', 'Buscando ofertas en la web… (puede tardar un minuto)', aiOffers, (o, set) => { lsSet(OF_K, {at: Date.now(), o}); UI.dirty = true; set(offersBody(o)); sheetFoot('<button class="btn wide" data-act="sheet-close">Cerrar</button>'); }),
  'offers-last': () => { const c = lsGet(OF_K, null); if(!c) return ACT.offers(); openSheet({title: ic('spark') + ' Ofertas · ' + ago(c.at), cls: 'ai-sh', body: `<div class="ai-w">${offersBody(c.o)}</div>`, foot: `<button class="btn ghost" data-act="offers">Buscar de nuevo</button><span class="sp"></span><button class="btn pri" data-act="sheet-close">Cerrar</button>`}); },
  'offer-add': el => { const x = (UI.offers || [])[+el.dataset.k]; if(!x) return; const r = addParsed([{n: x.lista || x.producto, nt: `Oferta ${x.tienda}${x.precio ? ' · ' + x.precio : ''}`}], 'oferta'); save({fast: true}); renderNav(); UI.dirty = true; el.disabled = true; el.textContent = 'En la lista'; toast(addMsg(r), null, 2000); aiClassifyLater(); },
});
