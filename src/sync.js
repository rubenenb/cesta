/* ============================================================
   Cesta · sincronización con un repositorio privado de GitHub
   Carpeta cesta/ del repositorio: lista.json.gz (lo que hay que comprar, cambia mucho), base.json.gz,
   menu.json.gz y compras-AAAA.json.gz = gzip de {v:1, app:'cesta', p:{ruta: valor}, mt:{ruta: ms}}.
   Gana la marca de tiempo más reciente; un borrado viaja como mt sin valor.
   ============================================================ */
const GHK = {cfg: KEY + '.gh', st: KEY + '.ghs'};
const GH_API = 'https://api.github.com', GH_DIR = 'cesta';
const LOCAL_SET = ['theme', 'me', 'list', 'guide', 'hintLong', 'lastBackup'];
const GZ_OK = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
let GH = null, GHS = null, GH_BUSY = false, GH_AGAIN = false, GH_T = null, GH_APPLYING = false, GH_LAST_PUT = 0;
let GSTAT = {st: 'off', msg: '', at: 0};

function lsGet(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function lsSet(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
const ghBlank = () => ({mt: {}, hash: {}, rsha: {}, dirty: {}, last: null, etag: ''});
function ghLoad(){ GH = lsGet(GHK.cfg, null); GHS = Object.assign(ghBlank(), lsGet(GHK.st, {})); if(GH) GSTAT = {st: 'idle', msg: '', at: GHS.last || 0}; }
function ghPersist(){ lsSet(GHK.st, GHS); }

/* ---------- registros ---------- */
function stableStr(v){
  if(v === null || typeof v !== 'object') return JSON.stringify(v);
  if(Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
}
function hashStr(s){ let h = 0x811c9dc5; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + s.length.toString(36); }
const encK = s => encodeURIComponent(String(s));
function toRecords(st){
  const r = {};
  const set = Object.assign({}, st.set); LOCAL_SET.forEach(k => delete set[k]); r['set'] = set;
  r['meta'] = {created: st.created || null};
  const each = (arr, pre, withOrder) => (arr || []).forEach((x, i) => { r[pre + encK(x.id)] = withOrder ? Object.assign({}, x, {o: i}) : x; });
  each(st.people, 'per/', true); each(st.lists, 'lst/', true); each(st.stores, 'sto/', true);
  each(st.pantry, 'pan/'); each(st.catalog, 'cat/'); each(st.recipes, 'rec/'); each(st.items, 'it/'); each(st.px, 'px/');
  for(const [k, v] of Object.entries(st.pres || {})) r['pres/' + encK(k)] = v;
  for(const [k, v] of Object.entries(st.menu || {})) if(v && Object.keys(v).length) r['menu/' + encK(k)] = v;
  for(const t of st.trips || []) r['trip/' + (t.d || '0000').slice(0, 4) + '/' + encK(t.id)] = t;
  return r;
}
function fromRecords(r, keepSet){
  const n = blank(); n.lists = []; n.stores = [];
  const strip = x => { const y = Object.assign({}, x); delete y.o; return y; };
  const byO = (a, b) => (a.o ?? 0) - (b.o ?? 0);
  const people = [], lists = [], stores = [];
  for(const [p, v] of Object.entries(r)){
    const i = p.indexOf('/'), pre = i < 0 ? p : p.slice(0, i), key = i < 0 ? '' : decodeURIComponent(p.slice(i + 1));
    if(p === 'set') n.set = Object.assign({}, n.set, v);
    else if(p === 'meta'){ if(v && v.created) n.created = v.created; }
    else if(pre === 'per') people.push(v); else if(pre === 'lst') lists.push(v); else if(pre === 'sto') stores.push(v);
    else if(pre === 'pan') n.pantry.push(v); else if(pre === 'cat') n.catalog.push(v); else if(pre === 'rec') n.recipes.push(v);
    else if(pre === 'it') n.items.push(v); else if(pre === 'trip') n.trips.push(v); else if(pre === 'px') n.px.push(v);
    else if(pre === 'pres') n.pres[key] = v; else if(pre === 'menu') n.menu[key] = v;
  }
  n.people = people.sort(byO).map(strip); n.lists = lists.sort(byO).map(strip); n.stores = stores.sort(byO).map(strip);
  if(!n.lists.length) n.lists = blank().lists;
  if(!n.stores.length) n.stores = blank().stores;
  if(keepSet) for(const k of LOCAL_SET) if(keepSet[k] !== undefined) n.set[k] = keepSet[k];
  return n;
}
const fileOf = p => /^(it|pres|lst)\//.test(p) ? 'lista.json.gz' : p.startsWith('px/') ? 'precios.json.gz' : p.startsWith('menu/') ? 'menu.json.gz' : p.startsWith('trip/') ? 'compras-' + p.slice(5, 9) + '.json.gz' : 'base.json.gz';
function hashes(recs){ const h = {}; for(const [p, v] of Object.entries(recs)) h[p] = hashStr(stableStr(v)); return h; }
function ghDiff(){
  const recs = toRecords(S), now = Date.now(), h = hashes(recs);
  for(const [p, x] of Object.entries(h)) if(GHS.hash[p] !== x){ GHS.mt[p] = Math.max(now, (GHS.mt[p] || 0) + 1); GHS.dirty[fileOf(p)] = 1; }
  for(const p of Object.keys(GHS.hash)) if(!(p in h)){ GHS.mt[p] = Math.max(now, (GHS.mt[p] || 0) + 1); GHS.dirty[fileOf(p)] = 1; }
  GHS.hash = h;
  return recs;
}

/* ---------- API de GitHub ---------- */
function ghErr(kind, msg){ const e = new Error(msg); e.kind = kind; return e; }
async function ghFetch(method, path, o = {}){
  const cfg = o.cfg || GH;
  const url = GH_API + '/repos/' + encK(cfg.owner) + '/' + encK(cfg.repo) + (path ? '/contents/' + path.split('/').map(encK).join('/') : '');
  const headers = {Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', Accept: o.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json'};
  if(o.body) headers['Content-Type'] = 'application/json';
  if(o.etag) headers['If-None-Match'] = o.etag;
  let r;
  try{ r = await fetch(url, {method, headers, body: o.body ? JSON.stringify(o.body) : undefined, cache: 'no-store'}); }
  catch(e){ throw ghErr('net', 'Sin conexión con GitHub.'); }
  if(r.status === 401) throw ghErr('auth', 'La clave de GitHub no es válida o ha caducado.');
  if(r.status === 403){ const rem = r.headers.get('x-ratelimit-remaining'); throw ghErr(rem === '0' ? 'rate' : 'perm', rem === '0' ? 'GitHub pide esperar un poco (demasiadas peticiones). Se reintentará solo.' : 'La clave no tiene permiso para escribir en ese repositorio (Contents: Read and write).'); }
  return r;
}
async function gz(str){ const s = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
async function gunzip(buf){ const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }
function b64(u8){ let s = ''; for(let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
/* lista la carpeta; con etag devuelve null si no ha cambiado nada desde la última vez */
async function ghList(useEtag){
  const r = await ghFetch('GET', GH_DIR, {etag: useEtag && GHS.etag ? GHS.etag : ''});
  if(r.status === 304) return null;
  if(r.status === 404){ GHS.etag = ''; return []; }
  if(!r.ok) throw ghErr('http', 'GitHub respondió ' + r.status + ' al leer los datos.');
  GHS.etag = r.headers.get('etag') || '';
  const j = await r.json(); return Array.isArray(j) ? j : [];
}
async function ghGetFile(name){
  const r = await ghFetch('GET', GH_DIR + '/' + name, {raw: true});
  if(r.status === 404) return null;
  if(!r.ok) throw ghErr('http', 'GitHub respondió ' + r.status + ' al descargar ' + name + '.');
  const o = JSON.parse(await gunzip(await r.arrayBuffer()));
  if(o.app && o.app !== 'cesta') throw ghErr('repo', 'Esa carpeta del repositorio tiene datos de otra app.');
  return {p: o.p || {}, mt: o.mt || {}};
}
async function ghPut(name, bytes, sha){
  const body = {message: 'Cesta: ' + name.replace('.json.gz', ''), content: b64(bytes)};
  if(sha) body.sha = sha;
  const r = await ghFetch('PUT', GH_DIR + '/' + name, {body});
  if(r.status === 409 || r.status === 422) return {conflict: true};
  if(!r.ok) throw ghErr('http', 'GitHub respondió ' + r.status + ' al subir ' + name + '.');
  const j = await r.json(); return {sha: j.content && j.content.sha};
}

/* ---------- sincronizar ---------- */
function setStat(st, msg){ GSTAT = {st, msg: msg || '', at: st === 'ok' ? Date.now() : GSTAT.at}; paintSync(); }
function ghSchedule(ms = 2500){
  if(!GH || GH_APPLYING) return;
  if(GSTAT.st !== 'error' && GSTAT.st !== 'busy'){ GSTAT.st = 'pending'; paintSync(); }
  // GitHub limita las escrituras seguidas: deja al menos 4 s entre subidas
  const wait = Math.max(ms, 4000 - (Date.now() - GH_LAST_PUT));
  clearTimeout(GH_T); GH_T = setTimeout(() => ghSync(), wait);
}
async function ghSync(opts = {}){
  if(!GH || !GZ_OK || (S && S.demo)) return false;
  if(GH_BUSY){ GH_AGAIN = true; return false; }
  if(navigator.onLine === false){ setStat('offline', 'Sin conexión: se subirá al volver.'); return false; }
  GH_BUSY = true; clearTimeout(GH_T); if(!opts.quiet) setStat('busy');
  let ok = false;
  const before = S ? toRecords(S) : {};
  const news = [];
  try{
    for(let attempt = 0; attempt < 4; attempt++){
      let local, mt;
      if(opts.take){ local = {}; mt = {}; GHS = ghBlank(); }
      else { local = Object.assign({}, ghDiff()); mt = GHS.mt; }
      if(opts.merge && attempt === 0){ for(const p of Object.keys(local)) mt[p] = 1; GHS.dirty = {}; }
      const list = await ghList(attempt === 0 && !opts.take && !opts.merge && !opts.full);
      let changed = false;
      if(list){
        const remote = {}; for(const e of list) if(e.type === 'file' && /\.json\.gz$/.test(e.name)) remote[e.name] = e.sha;
        for(const [name, sha] of Object.entries(remote)){
          if(!opts.take && !opts.merge && GHS.rsha[name] === sha) continue;
          const f = await ghGetFile(name); if(!f) continue;
          for(const [p, m] of Object.entries(f.mt)){
            if(m > (mt[p] || 0)){ mt[p] = m; if(p in f.p) local[p] = f.p[p]; else delete local[p]; changed = true; }
          }
          for(const p of Object.keys(mt)) if(fileOf(p) === name && (mt[p] || 0) > (f.mt[p] || 0)) GHS.dirty[name] = 1;
          GHS.rsha[name] = sha;
        }
        for(const p of Object.keys(mt)){ const f = fileOf(p); if(!(f in remote)) GHS.dirty[f] = 1; }
        for(const f of Object.keys(GHS.rsha)) if(!(f in remote)) delete GHS.rsha[f];
      }
      GHS.mt = mt;
      if(changed || opts.take){
        for(const p of Object.keys(local)) if(!(p in before)) news.push([p, local[p]]);
        ghApply(fromRecords(local, S.set));
      }
      let conflict = false;
      for(const name of Object.keys(GHS.dirty)){
        const p = {}, m = {};
        for(const [k, v] of Object.entries(GHS.mt)) if(fileOf(k) === name){ m[k] = v; if(k in local) p[k] = local[k]; }
        if(!Object.keys(m).length){ delete GHS.dirty[name]; continue; }
        const res = await ghPut(name, await gz(JSON.stringify({v: 1, app: 'cesta', p, mt: m})), GHS.rsha[name]);
        GH_LAST_PUT = Date.now();
        if(res.conflict){ conflict = true; GHS.etag = ''; break; }
        GHS.rsha[name] = res.sha; delete GHS.dirty[name]; GHS.etag = '';
      }
      ghPersist();
      opts = {};
      if(!conflict){ ok = true; break; }
      await new Promise(r => setTimeout(r, 600 + attempt * 900));
    }
    GHS.last = Date.now(); ghPersist();
    setStat(ok ? 'ok' : 'error', ok ? '' : 'Otro móvil estaba guardando a la vez. Se reintentará.');
    if(news.length) announce(news);
  }catch(e){
    console.warn('sync', e);
    setStat(e.kind === 'net' ? 'offline' : 'error', e.message);
  }finally{
    GH_BUSY = false;
    if(GH_AGAIN){ GH_AGAIN = false; ghSchedule(800); }
  }
  return ok;
}
/* guarda lo recibido sin marcarlo como cambio propio */
function ghApply(nS){
  GH_APPLYING = true;
  try{
    const keepUI = S && S.set;
    S = migrate(nS);
    if(keepUI) for(const k of LOCAL_SET) S.set[k] = keepUI[k];
    HCACHE = null; KIDX = null;
    try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){}
    GHS.hash = hashes(toRecords(S));
    applyTheme();
    if(!sheetOpen()) render(); else { renderTop(); renderNav(); }
  } finally { GH_APPLYING = false; }
}
/* avisa de lo que ha hecho la otra persona */
function announce(news){
  const mine = S.set.me, add = [], trips = [];
  for(const [p, v] of news){
    if(p.startsWith('it/') && v && v.by && v.by !== mine && !v.cart) add.push(v);
    if(p.startsWith('trip/') && v && v.by && v.by !== mine) trips.push(v);
  }
  if(trips.length){ const t = trips[trips.length - 1]; toast(`🧾 ${esc(pname(t.by))} ha guardado la compra en ${esc(storeName(t.s))}${t.tot ? ' · ' + fmt(t.tot) : ''}`); return; }
  if(add.length){
    const who = pname(add[0].by), names = add.slice(0, 4).map(i => esc(i.e) + ' ' + esc(i.n)).join(', ') + (add.length > 4 ? ' y ' + (add.length - 4) + ' más' : '');
    toast(`${esc(who)} ha añadido ${names}`); buzz(30);
    for(const i of add) UI.flash = i.id;
    if(!sheetOpen()) render();
  }
}

/* ---------- conectar ---------- */
async function ghCheck(cfg){
  const r = await ghFetch('GET', '', {cfg});
  if(r.status === 404) throw ghErr('repo', `No encuentro «${cfg.owner}/${cfg.repo}», o la clave no tiene acceso a ese repositorio.`);
  if(!r.ok) throw ghErr('http', 'GitHub respondió ' + r.status + '.');
  if(!(await r.json()).private) throw ghErr('public', 'Ese repositorio es público: cualquiera podría ver su compra. Hazlo privado (Settings → Danger Zone → Change visibility) y vuelve a conectar.');
}
async function ghConnect(){
  const msg = t => { const el = $('#gh-msg'); if(el){ el.className = 'note bad-t'; el.textContent = t; } };
  if(!GZ_OK) return msg('Este navegador es demasiado antiguo para sincronizar. Actualízalo.');
  const owner = ($('#gh-o').value || '').trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').split('/')[0];
  const repo = (($('#gh-r').value || '').trim().split('/').pop()) || 'cesta-datos';
  const token = ($('#gh-t').value || '').trim();
  if(!owner || !token) return msg('Falta tu usuario de GitHub o la clave.');
  const cfg = {owner, repo, token}, btn = $('[data-act="gh-connect"]');
  if(btn){ btn.disabled = true; btn.textContent = 'Comprobando…'; }
  try{
    await ghCheck(cfg);
    GH = cfg;
    const remoteHas = ((await ghList(false)) || []).some(e => /\.json\.gz$/.test(e.name));
    const localHas = S.items.length || S.trips.length || S.pantry.length > 16 || S.recipes.length;
    const start = mode => { lsSet(GHK.cfg, GH); GHS = ghBlank(); ghPersist(); closeSheet();
      ghSync(mode === 'take' ? {take: true} : mode === 'merge' ? {merge: true} : {}).then(ok => { toast(ok ? 'Sincronización activada.' : 'Conectado. ' + esc(GSTAT.msg || '')); render(); }); render(); };
    if(remoteHas && localHas){
      openSheet({title: 'Ya hay datos en los dos sitios', body: `<p class="lead-s">El repositorio ya tiene una lista de Cesta y este móvil también.<br><br><b>Juntar</b>: se queda todo.<br><b>Usar los del repositorio</b>: este móvil pasa a tener exactamente lo mismo que el repositorio.</p>`,
        foot: '<button class="btn" data-act="gh-mode" data-v="merge">Juntar</button><span class="sp"></span><button class="btn pri" data-act="gh-mode" data-v="take">Usar los del repositorio</button>'});
      UI.ghStart = start;
    } else start(remoteHas ? 'take' : 'push');
  }catch(e){ GH = lsGet(GHK.cfg, null); msg(e.message); }
  finally{ const b = $('[data-act="gh-connect"]'); if(b){ b.disabled = false; b.textContent = 'Conectar'; } }
}
function ghDisconnect(){
  confirmSheet('Este móvil dejará de sincronizar. Los datos se quedan aquí y en el repositorio.', 'Desconectar', () => { lsSet(GHK.cfg, null); lsSet(GHK.st, null); GH = null; GHS = ghBlank(); GSTAT = {st: 'off', msg: '', at: 0}; render(); toast('Sincronización desactivada en este móvil.'); });
}

/* ---------- invitación (un enlace con todo lo necesario para unir otro móvil) ---------- */
const b64u = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function inviteLink(withAI){
  const o = {o: GH.owner, r: GH.repo, t: GH.token, h: S.set.home};
  if(withAI && aiCfg().key){ o.k = aiCfg().key; o.m = aiCfg().model || ''; }
  return location.origin + location.pathname.replace(/index\.html$/, '') + '#unir=' + b64u(JSON.stringify(o));
}
function parseInvite(txt){
  const m = String(txt || '').match(/unir=([A-Za-z0-9_-]+)/); if(!m) return null;
  try{ const o = JSON.parse(unb64u(m[1])); return o && o.o && o.r && o.t ? o : null; }catch(e){ return null; }
}
async function joinWith(o){
  const cfg = {owner: o.o, repo: o.r, token: o.t};
  UI.invite = true; GSTAT = {st: 'busy', msg: 'Comprobando el acceso…', at: 0}; render();
  try{
    await ghCheck(cfg);
    GH = cfg; lsSet(GHK.cfg, GH); GHS = ghBlank(); ghPersist();
    if(o.k){ const c = aiCfg(); c.key = o.k; if(o.m) c.model = o.m; aiPut(c); }
    const keep = {theme: S.set.theme};
    S = blank(); Object.assign(S.set, keep); save({quiet: true});
    GSTAT.msg = 'Descargando la lista compartida…'; render();
    const ok = await ghSync({take: true});
    if(!ok) throw ghErr('sync', GSTAT.msg || 'No se ha podido descargar la lista.');
    if(!S.people.length){ S.set.guide = false; UI.invite = null; }
    render();
  }catch(e){ GSTAT = {st: 'error', msg: e.message, at: 0}; UI.inviteData = o; render(); }
}
function inviteSheet(){
  const has = !!aiCfg().key;
  const body = withAI => `<p class="lead-s">Manda este enlace a la otra persona (por WhatsApp, por ejemplo) y que lo abra en su móvil. Se conectará a su lista sin tener que configurar nada.</p>
    <div class="linkbox" id="inv-l">${esc(inviteLink(withAI))}</div>
    ${has ? `<label class="tgl"><input type="checkbox" id="inv-ai" ${withAI ? 'checked' : ''} data-ch="inv-ai"><span></span>Incluir también la clave de la IA (usará tu saldo de la API)</label>` : ''}
    <div class="note">⚠️ El enlace incluye la clave de acceso a su repositorio de la compra (solo a ese). Mándalo solo a quien vaya a usar la lista. Si se pierde, borra la clave en GitHub y crea otra.</div>`;
  openSheet({title: 'Invitar a la lista', body: body(false), foot: `<button class="btn" data-act="inv-copy">Copiar</button><span class="sp"></span>${navigator.share ? `<button class="btn pri" data-act="inv-share">${ic('share')} Enviar</button>` : ''}`});
  UI.invBody = body;
}
Object.assign(CH, {'inv-ai': el => { sheetBody(UI.invBody(el.checked)); }});
Object.assign(ACT, {
  'gh-connect': () => ghConnect(),
  'gh-mode': el => { const f = UI.ghStart; UI.ghStart = null; if(f) f(el.dataset.v); },
  'gh-sync': () => ghSync({full: true}).then(ok => toast(ok ? 'Sincronizado.' : esc(GSTAT.msg || 'No se pudo sincronizar.'))),
  'gh-off': () => ghDisconnect(),
  'invite': () => inviteSheet(),
  'inv-copy': async () => { const t = $('#inv-l').textContent; try{ await navigator.clipboard.writeText(t); toast('Enlace copiado.'); }catch(e){ const r = document.createRange(); r.selectNodeContents($('#inv-l')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Selecciona y copia el enlace.'); } },
  'inv-share': async () => { const t = $('#inv-l').textContent; try{ await navigator.share({title: 'Cesta', text: 'Únete a nuestra lista de la compra:', url: t}); }catch(e){} },
  'wl-link': () => { const o = parseInvite(($('#wl-link') || {}).value); if(!o) return toast('Ese enlace no parece una invitación de Cesta.'); joinWith(o); },
  'wl-retry': () => { if(UI.inviteData) joinWith(UI.inviteData); else { UI.invite = null; render(); } },
});

/* ---------- estado en pantalla ---------- */
function syncLabel(){
  if(!GH) return '';
  const a = GSTAT.at ? ago(GSTAT.at) : '';
  return {busy: 'Sincronizando…', pending: 'Cambios por subir', ok: 'Sincronizado ' + a, idle: GSTAT.at ? 'Sincronizado ' + a : 'Conectado', offline: 'Sin conexión · pendiente', error: 'Error al sincronizar'}[GSTAT.st] || '';
}
function syncDot(){
  if(!GH) return '';
  return `<a href="#ajustes" class="sdot ${GSTAT.st}" id="sync-dot" title="${esc(syncLabel() + (GSTAT.msg ? ' · ' + GSTAT.msg : ''))}" aria-label="${esc(syncLabel())}">${ic(GSTAT.st === 'offline' || GSTAT.st === 'error' ? 'cloudoff' : 'sync')}</a>`;
}
function paintSync(){
  const d = $('#sync-dot'); if(d){ d.className = 'sdot ' + GSTAT.st; d.title = syncLabel() + (GSTAT.msg ? ' · ' + GSTAT.msg : ''); d.innerHTML = ic(GSTAT.st === 'offline' || GSTAT.st === 'error' ? 'cloudoff' : 'sync'); }
  const el2 = $('#sync-st2'); if(el2) el2.innerHTML = esc(syncLabel()) + (GSTAT.msg && GSTAT.st !== 'ok' ? `<br><span class="${GSTAT.st === 'error' ? 'bad-t' : 'dim'}">${esc(GSTAT.msg)}</span>` : '');
  const w = $('#wl-msg'); if(w && GSTAT.msg) w.textContent = GSTAT.msg;
}
function syncSection(){
  if(S.demo) return `<section class="card"><h3>Compartir y sincronizar</h3><p class="dim">Los datos de ejemplo no se sincronizan. Para compartir la lista con su pareja, empiecen con los suyos.</p><button class="btn pri" data-act="demo-exit">Empezar con los míos</button></section>`;
  if(GH) return `<section class="card"><h3>Compartir y sincronizar</h3>
    <div class="kv"><span>Repositorio</span><b>${esc(GH.owner)}/${esc(GH.repo)}</b></div>
    <div class="kv"><span>Estado</span><span id="sync-st2">${esc(syncLabel())}</span></div>
    <button class="btn pri wide" data-act="invite">${ic('link')} Invitar a otra persona</button>
    <div class="row-btns"><button class="btn sm" data-act="gh-sync">${ic('sync')} Sincronizar ahora</button><button class="btn sm ghost" data-act="gh-off">Desconectar este móvil</button></div>
    <div class="note">Con la app abierta se sincroniza cada pocos segundos: lo que añade uno le aparece al otro casi al momento. Funciona sin conexión y sube lo pendiente al volver.</div></section>`;
  return `<section class="card"><h3>Compartir y sincronizar</h3>
    <p class="dim">Para compartir la lista entre los dos móviles, la app guarda los datos en un repositorio <b>privado</b> de tu GitHub (como Pulso y Caudal). Necesitas una clave (fine-grained token) con acceso solo a ese repositorio y permiso <b>Contents: Read and write</b>.</p>
    ${field('Usuario de GitHub', `<input class="inp" id="gh-o" autocomplete="username" autocapitalize="none">`)}
    ${field('Repositorio privado', `<input class="inp" id="gh-r" value="cesta-datos" autocapitalize="none">`)}
    ${field('Clave', `<input class="inp" id="gh-t" type="password" autocomplete="off" placeholder="github_pat_…">`)}
    <button class="btn pri wide" data-act="gh-connect">Conectar</button><div id="gh-msg" class="note"></div>
    <div class="note">Después, desde aquí mismo, mandas un enlace de invitación al otro móvil y queda conectado solo.</div></section>`;
}
let GH_TICK = 0;
function ghBoot(){
  ghLoad();
  if(GH) ghSync();
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') ghSync({quiet: true}); });
  addEventListener('online', () => ghSync());
  addEventListener('focus', () => ghSync({quiet: true}));
  // con la app delante: cada 8 s en la lista o en el súper, cada 30 s en el resto
  setInterval(() => {
    if(!GH || document.visibilityState !== 'visible') return;
    GH_TICK++;
    const fast = UI.page === 'lista' || UI.page === 'super';
    if(fast || GH_TICK % 4 === 0) ghSync({quiet: true});
  }, 8000);
  setInterval(paintSync, 30000);
}
