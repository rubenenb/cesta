/* ============================================================
   Cesta · acciones y hojas de edición
   ============================================================ */
const ACT = {}, CH = {}, IN = {};

/* ---------- confirmar ---------- */
function confirmSheet(msg, okTxt, fn, bad = true){
  openSheet({title: 'Confirmar', body: `<p class="lead-s">${msg}</p>`, foot: `<button class="btn ghost" data-act="sheet-close">Cancelar</button><span class="sp"></span><button class="btn ${bad ? 'bad' : 'pri'}" data-act="confirm-ok">${okTxt}</button>`});
  UI.confirm = fn;
}

/* ---------- artículos de la lista ---------- */
function itemSheet(id){
  const i = S.items.find(x => x.id === id); if(!i) return;
  UI.edit = {id, e: i.e};
  const inPan = S.pantry.some(p => sameName(p.n, i.n));
  openSheet({title: 'Editar producto', body: `
    <div class="ed-top"><button class="ed-e" data-act="emo-toggle" aria-label="Cambiar emoji">${esc(i.e)}</button><input class="inp big" id="it-n" value="${esc(i.n)}" aria-label="Nombre"></div>
    <div id="emo-box" class="hidden">${emojiPicker(i.e)}</div>
    <div class="qrow"><div class="qty"><button data-act="qty" data-d="-1" aria-label="Menos">${ic('minus')}</button><input id="it-q" inputmode="decimal" value="${i.q != null ? numTxt(i.q) : ''}" placeholder="—" aria-label="Cantidad"><button data-act="qty" data-d="1" aria-label="Más">${ic('plus')}</button></div></div>
    ${chips('u', UNITS.map(([v, t]) => [v, v ? t : 'sin unidad']), i.u || '')}
    ${field('Nota', inp('it-nt', i.nt, 'placeholder="Marca, tamaño, sin lactosa…"'))}
    <label class="tgl"><input type="checkbox" id="it-urg" ${i.urg ? 'checked' : ''}><span></span>🔥 Urgente</label>
    ${field('Pasillo', chips('c', CATS.map(c => [c.id, c.e + ' ' + c.n]), i.c))}
    ${S.lists.length > 1 ? field('Lista', chips('l', S.lists.map(l => [l.id, l.e + ' ' + l.n]), i.l)) : ''}
    <label class="tgl"><input type="checkbox" id="it-pan" ${inPan ? 'checked' : ''}><span></span>🏠 Controlarlo en la despensa</label>
    <button class="btn sm" data-act="px-open" data-n="${esc(i.n)}" data-e="${esc(i.e)}" data-c="${esc(i.c)}">💶 Apuntar su precio</button>
    <div class="meta">${i.by ? `Lo añadió ${esc(pname(i.by))} · ${ago(i.at)}` : ''}${i.cart ? ` · en el carro${i.cby ? ' (' + esc(pname(i.cby)) + ')' : ''}` : ''}</div>`,
    foot: `<button class="btn ghost bad-t" data-act="it-del">${ic('trash')} Quitar</button><span class="sp"></span><button class="btn pri" data-act="it-save">Guardar</button>`});
}
Object.assign(ACT, {
  'sheet-close': () => closeSheet(),
  'confirm-ok': () => { const f = UI.confirm; UI.confirm = null; closeSheet(); if(f) f(); },
  'undo': () => { const f = UNDO; UNDO = null; $('#toast').classList.remove('on'); if(f){ f(); commit({fast: true}); } },
  'chip': el => { const g = el.closest('.chips'); $$('.chip', g).forEach(c => c.classList.toggle('on', c === el)); },
  'emo-toggle': () => { const b = $('#emo-box'); if(b) b.classList.toggle('hidden'); },
  'emo': el => { UI.edit = UI.edit || {}; UI.edit.e = el.dataset.v; $$('.emo button').forEach(b => b.classList.toggle('on', b === el)); const t = $('.ed-e'); if(t) t.textContent = el.dataset.v; $('#emo-box').classList.add('hidden'); if(UI.rec) UI.rec.e = el.dataset.v; },
  'qty': el => { const q = $('#it-q'); let v = parseNum(q.value); if(!isFinite(v)) v = 0; const u = chipVal('u'), step = ['kg', 'L'].includes(u) ? .5 : ['g', 'ml'].includes(u) ? 100 : 1; v = Math.max(0, Math.round((v + step * +el.dataset.d) * 100) / 100); q.value = v ? numTxt(v) : ''; },
  'it-save': () => {
    const i = S.items.find(x => x.id === UI.edit.id); if(!i) return closeSheet();
    const n = $('#it-n').value.trim(); if(!n) return toast('Ponle un nombre.');
    const q = parseNum($('#it-q').value);
    Object.assign(i, {n: cap1(n), e: UI.edit.e || i.e, q: isFinite(q) && q > 0 ? q : null, u: chipVal('u'), nt: $('#it-nt').value.trim(), urg: $('#it-urg').checked, c: chipVal('c') || i.c, at: Date.now(), guess: 0});
    if($('.chips[data-name="l"]')) i.l = chipVal('l') || i.l;
    const pan = $('#it-pan').checked, ex = S.pantry.find(p => sameName(p.n, i.n));
    if(pan && !ex) S.pantry.push({id: uid(), n: i.n, e: i.e, c: i.c, st: 'low', at: Date.now(), auto: true, exp: ''});
    if(!pan && ex) S.pantry = S.pantry.filter(p => p !== ex);
    closeSheet(); commit({fast: true});
  },
  'it-del': () => { const i = S.items.find(x => x.id === UI.edit.id); if(!i) return closeSheet(); S.items = S.items.filter(x => x !== i); closeSheet(); commit({fast: true}); toast(`${esc(i.e)} ${esc(i.n)} quitado`, () => S.items.push(i)); },
  'it-tap': el => {
    if(LP.fired){ LP.fired = false; return; }
    const i = S.items.find(x => x.id === el.dataset.id); if(!i) return;
    i.cart = i.cart ? 0 : Date.now(); i.cby = i.cart ? S.set.me : ''; UI.flash = i.id; buzz();
    if(!S.set.hintLong && i.cart && inCart().length >= 2) S.set.hintLong = true;
    commit({fast: true});
  },
  'hint-ok': () => { S.set.hintLong = true; commit({quiet: true}); },
  'list-sel': el => { S.set.list = el.dataset.id; save({quiet: true}); render(); },
  'list-new': () => listSheet(null),
  'list-edit': el => listSheet(el.dataset.id),
  'list-save': () => {
    const n = $('#ls-n').value.trim(); if(!n) return toast('Ponle un nombre a la lista.');
    let l = S.lists.find(x => x.id === UI.edit.id);
    if(!l){ l = {id: uid(), n, e: UI.edit.e || '🛒'}; S.lists.push(l); S.set.list = l.id; }
    else Object.assign(l, {n, e: UI.edit.e || l.e});
    closeSheet(); commit();
  },
  'list-del': () => {
    const l = S.lists.find(x => x.id === UI.edit.id); if(!l || S.lists.length < 2) return;
    confirmSheet(`¿Borrar la lista «${esc(l.n)}» y sus ${S.items.filter(i => i.l === l.id).length} productos?`, 'Borrar lista', () => { S.lists = S.lists.filter(x => x !== l); S.items = S.items.filter(i => i.l !== l.id); if(S.set.list === l.id) S.set.list = S.lists[0].id; commit(); });
  },
  'acc': el => { UI.open[el.dataset.id] = !UI.open[el.dataset.id]; render(); },
});
function listSheet(id){
  const l = id ? S.lists.find(x => x.id === id) : null;
  UI.edit = {id, e: l ? l.e : '🛒'};
  openSheet({title: l ? 'Editar lista' : 'Nueva lista', body: `<div class="ed-top"><button class="ed-e" data-act="emo-toggle">${esc(UI.edit.e)}</button><input class="inp big" id="ls-n" value="${esc(l ? l.n : '')}" placeholder="Ej.: Lidl, Farmacia, Cumpleaños…"></div><div id="emo-box" class="hidden">${emojiPicker(UI.edit.e)}</div><div class="note">Puedes tener listas aparte para otra tienda o para una ocasión. La lista principal es la de todos los días.</div>`,
    foot: `${l && S.lists.length > 1 ? `<button class="btn ghost bad-t" data-act="list-del">${ic('trash')} Borrar</button>` : ''}<span class="sp"></span><button class="btn pri" data-act="list-save">Guardar</button>`});
}

/* ---------- añadir ---------- */
function addParsed(list, src = ''){
  let added = 0, dup = 0, last = null;
  for(const o of list){ if(!o.n) continue; const r = addItem(o, src ? {src} : {}); if(r.dup) dup++; else { added++; last = r.it; } }
  if(last) UI.flash = last.id;
  return {added, dup, last};
}
function addMsg(r){
  if(r.added === 1 && !r.dup) return `${esc(r.last.e)} ${esc(r.last.n)} añadido`;
  return [r.added ? `${r.added} añadidos` : '', r.dup ? `${r.dup} ya ${r.dup === 1 ? 'estaba' : 'estaban'}` : ''].filter(Boolean).join(' · ') || 'Nada que añadir';
}
Object.assign(IN, {'add-q': el => addSuggest(el.value), 'price-q': el => { UI.price = el.value; const h = hist(); const priced = [...h.values()].filter(x => x.prices.length); const q = el.value; const l = $('#price-l'); if(l) l.innerHTML = priceRows(q ? priced.filter(x => sing(x.n).includes(sing(q))) : priced.slice(0, 6)); }});
Object.assign(ACT, {
  'add-enter': () => {
    const q = $('#add-q'); if(!q || !q.value.trim()) return;
    const parts = splitInput(q.value).map(parseOne), before = new Set(S.items.map(i => i.id));
    const r = addParsed(parts, UI.page === 'super' ? 'super' : '');
    q.value = ''; addSuggest('');
    commit({fast: true}); toast(addMsg(r), r.added ? () => { S.items = S.items.filter(i => before.has(i.id)); } : null);
    aiClassifyLater();
  },
  'add-pick': el => {
    const q = $('#add-q'), o = {n: el.dataset.n, e: el.dataset.e, c: el.dataset.c, img: el.dataset.img, keepName: !!el.dataset.img};
    if(el.dataset.q) o.q = +el.dataset.q; if(el.dataset.u) o.u = el.dataset.u;
    const r = addParsed([o], UI.page === 'super' ? 'super' : '');
    if(q) q.value = ''; addSuggest('');
    commit({fast: true}); toast(addMsg(r), r.added ? () => { S.items = S.items.filter(i => i !== r.last); } : null);
  },
  'p-add': el => {
    const r = addParsed([{n: el.dataset.n, e: el.dataset.e, c: el.dataset.c, img: el.dataset.img, keepName: !!el.dataset.img}]);
    buzz(); commit({fast: true});
    toast(r.dup ? `${esc(el.dataset.e)} ${esc(el.dataset.n)} ya está en la lista` : addMsg(r), r.added ? () => { S.items = S.items.filter(i => i !== r.last); } : null, 2600);
  },
  'due-all': () => { const r = addParsed(dueSuggestions(12).map(d => ({n: d.h.n, e: d.h.e, c: d.h.c})), 'sug'); commit({fast: true}); toast(addMsg(r)); },
  'pan-all': () => { const r = addParsed(S.pantry.filter(p => p.st !== 'ok').map(p => ({n: p.n, e: p.e, c: p.c, urg: p.st === 'out'})), 'pan'); commit({fast: true}); toast(addMsg(r)); },
  'voice': () => voice(),
});

/* ---------- dictado ---------- */
let REC = null;
function voice(){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const q = $('#add-q');
  if(!SR){ if(q) q.focus(); toast('Pulsa el 🎙️ del teclado para dictar. Separa los productos con «y» o comas.', null, 5000); return; }
  if(REC){ try{ REC.stop(); }catch(e){} return; }
  const r = REC = new SR(); r.lang = 'es-ES'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let txt = '';
  document.body.classList.add('listening');
  toast('🎙️ Te escucho… di lo que hace falta, por ejemplo «leche, dos kilos de pollo y pan».', null, 9000);
  r.onresult = e => { txt = Array.from(e.results).map(x => x[0].transcript).join(' '); if(q) q.value = txt; };
  r.onerror = e => { if(e.error === 'not-allowed') toast('El navegador no deja usar el micrófono. Usa el 🎙️ del teclado.'); };
  r.onend = () => {
    REC = null; document.body.classList.remove('listening'); $('#toast').classList.remove('on');
    txt = txt.trim(); if(!txt) return;
    if(aiOn()) aiParse(txt); else { if(q) q.value = txt; ACT['add-enter'](); }
  };
  try{ r.start(); }catch(e){ REC = null; document.body.classList.remove('listening'); toast('No se ha podido abrir el micrófono.'); }
}

/* ---------- modo súper y terminar compra ---------- */
let WAKE = null;
async function wake(on){
  try{ if(on && 'wakeLock' in navigator && !WAKE){ WAKE = await navigator.wakeLock.request('screen'); WAKE.addEventListener('release', () => { WAKE = null; }); } else if(!on && WAKE){ await WAKE.release(); WAKE = null; } }catch(e){}
}
function setPres(on, store){
  const id = S.set.me; if(!id) return;
  const cur = S.pres[id];
  if(on && cur && cur.on && cur.s === store && Date.now() - cur.at < 30 * 60e3) return;
  if(!on && (!cur || !cur.on)) return;
  S.pres[id] = on ? {on: 1, s: store, at: Date.now()} : {on: 0, at: Date.now()};
  save({fast: true});
}
Object.assign(ACT, {
  'super-exit': () => { setPres(false); wake(false); location.hash = '#lista'; },
  'super-store': el => { UI.superStore = el.dataset.id; S.set.store = el.dataset.id; setPres(true, el.dataset.id); render(); },
  'finish': () => finishSheet(),
  'fin-save': () => saveTrip(),
});
function finishSheet(){
  const cart = inCart(), pend = pending();
  if(!cart.length) return toast('Primero toca en la lista lo que han cogido.');
  const st = UI.superStore || S.set.store || defStore(), est = estimate(cart, st);
  UI.ticket = null;
  openSheet({title: 'Terminar la compra', body: `
    <p class="dim">${cart.length} ${cart.length === 1 ? 'producto' : 'productos'} en el carro${pend.length ? ` · ${pend.length} siguen en la lista para la próxima` : ''}.</p>
    ${field('¿Dónde han comprado?', chips('fs', S.stores.map(s => [s.id, esc(s.e) + ' ' + esc(s.n)]), st))}
    ${field('Total pagado', `<div class="money"><input id="fin-tot" inputmode="decimal" placeholder="0,00" aria-label="Total pagado"><span>€</span></div>`)}
    ${est.known ? `<div class="note" style="margin-top:-6px">Según precios anteriores, unos <b>${fmt(est.tot)}</b> (${est.known} de ${cart.length} productos).</div>` : ''}
    ${S.people.length > 1 ? field('¿Quién ha pagado?', chips('fp', S.people.map(p => [p.id, avatar(p.id) + ' ' + esc(p.n)]), S.set.me)) : ''}
    ${field('Fecha', `<input type="date" class="inp" id="fin-d" value="${today()}" max="${today()}">`)}
    ${aiOn() ? `<label class="btn ai-b wide"><input type="file" accept="image/*" hidden data-ch="fin-ticket">${ic('receipt')} Leer el ticket con IA</label><div id="fin-tk" class="tk-box"></div>` : `<div class="note">Con la IA activada podrías hacer una foto del ticket y se apuntarían los precios de cada producto.</div>`}`,
    foot: `<button class="btn pri wide" data-act="fin-save">${ic('check')} Guardar compra</button>`});
}
/* empareja las líneas del ticket con lo que había en el carro */
function mergeTicket(its, lines){
  const free = new Set(its.map((_, k) => k));
  const score = (a, b) => { if(sameName(a, b)) return 1; const fa = findProduct(a), fb = findProduct(b); if(fa && fb && fa.p === fb.p) return .8; const wa = sing(a).split(' ').filter(w => w.length > 2 && !STOP.has(w)), wb = new Set(sing(b).split(' ')); const hit = wa.filter(w => wb.has(w)).length; return hit ? hit / Math.max(wa.length, wb.size) * .7 : 0; };
  for(const l of lines){
    let best = -1, bs = 0;
    for(const k of free){ const s = Math.max(score(its[k].n, l.n), l.raw ? score(its[k].n, l.raw) : 0); if(s > bs){ bs = s; best = k; } }
    const p = isFinite(+l.p) && +l.p > 0 ? Math.round(+l.p * 100) / 100 : null;
    if(best >= 0 && bs >= .34){ const it = its[best]; free.delete(best); if(p){ it.p = p; if(l.q) it.q = it.q || l.q; it.pu = l.q && l.q > 0 ? p / l.q : p; } }
    else if(l.n) its.push({n: cap1(l.n), e: l.e || emojiFor(l.n, l.c), c: CAT_MAP[l.c] ? l.c : (findProduct(l.n) || {p: {c: 'otr'}}).p.c, q: l.q || null, u: l.u || '', p, pu: p && l.q ? p / l.q : p, x: 1});
  }
  return its;
}
function saveTrip(){
  const cart = inCart(); if(!cart.length) return closeSheet();
  const s = chipVal('fs') || defStore(), totIn = parseNum($('#fin-tot').value), pay = chipVal('fp') || S.set.me, d = ($('#fin-d') || {}).value || today();
  let its = cart.map(i => ({n: i.n, e: i.e, c: i.c, q: i.q, u: i.u}));
  if(UI.ticket) its = mergeTicket(its, UI.ticket.lines || []);
  const tot = isFinite(totIn) && totIn > 0 ? Math.round(totIn * 100) / 100 : (UI.ticket && UI.ticket.total > 0 ? Math.round(UI.ticket.total * 100) / 100 : null);
  const trip = {id: uid(), d, t: Date.now(), s, tot, pay, by: S.set.me, l: S.set.list, it: its, tk: UI.ticket ? 1 : 0};
  S.trips.push(trip);
  const gone = new Set(cart.map(i => i.id));
  S.items = S.items.filter(i => !gone.has(i.id));
  for(const x of its){ const p = S.pantry.find(p => sameName(p.n, x.n)); if(p){ p.st = 'ok'; p.at = Date.now(); } }
  S.set.store = s; UI.ticket = null;
  if(S.pres[S.set.me] && S.pres[S.set.me].on) S.pres[S.set.me] = {on: 0, at: Date.now()};
  wake(false); closeSheet();
  if(UI.page === 'super') location.hash = '#lista';
  S.items.forEach(i => { delete i.as; });
  UI.mine = null;
  commit({fast: true});
  setTimeout(() => tripDone(trip), 140);
}

/* ---------- despensa ---------- */
function panSet(p, st){
  p.st = st; p.at = Date.now();
  const onList = S.items.find(i => !i.cart && sameName(i.n, p.n));
  if(st !== 'ok' && S.set.autoLow && p.auto !== false && !onList){ addItem({n: p.n, e: p.e, c: p.c, urg: st === 'out'}, {src: 'pan'}); return 'add'; }
  if(st === 'out' && onList) onList.urg = true;
  if(st === 'ok' && onList && onList.src === 'pan'){ S.items = S.items.filter(i => i !== onList); return 'rm'; }
  return '';
}
function panSheet(id){
  const p = S.pantry.find(x => x.id === id); if(!p) return;
  UI.edit = {id, e: p.e};
  openSheet({title: 'En la despensa', body: `
    <div class="ed-top"><button class="ed-e" data-act="emo-toggle">${esc(p.e)}</button><input class="inp big" id="pn-n" value="${esc(p.n)}"></div>
    <div id="emo-box" class="hidden">${emojiPicker(p.e)}</div>
    ${field('¿Cómo va?', chips('pst', Object.entries(PST).map(([k, v]) => [k, v.e + ' ' + v.t]), p.st))}
    ${field('Caduca <small>(opcional)</small>', `<input type="date" class="inp" id="pn-exp" value="${esc(p.exp || '')}">`)}
    <label class="tgl"><input type="checkbox" id="pn-auto" ${p.auto !== false ? 'checked' : ''}><span></span>Pasarlo a la lista cuando se acabe</label>
    ${field('Pasillo', chips('pc', CATS.map(c => [c.id, c.e + ' ' + c.n]), p.c))}`,
    foot: `<button class="btn ghost bad-t" data-act="pan-del">${ic('trash')} Quitar</button><span class="sp"></span><button class="btn pri" data-act="pan-save">Guardar</button>`});
}
function panAddSheet(){
  UI.panQ = '';
  openSheet({title: 'Añadir a la despensa', body: `<input class="inp" id="pa-q" placeholder="Buscar o escribir un producto…" data-in="pa-q" enterkeyhint="done" data-enter="pa-new"><div id="pa-l">${panAddList('')}</div>`, foot: `<button class="btn pri wide" data-act="sheet-close">Listo</button>`});
}
function panAddList(q){
  const inP = new Set(S.pantry.map(p => sing(p.n)));
  const res = q ? searchProducts(q, 24) : allProducts().filter(p => ['lac', 'des', 'dul', 'hig', 'lim', 'pan'].includes(p.c)).slice(0, 60);
  return `<div class="tiles sug">${q && !res.some(p => sameName(p.n, q)) ? `<button class="tile add new" data-act="pa-new"><span class="te">${esc(emojiFor(q))}</span><span class="tn">Añadir «${esc(cap1(q))}»</span></button>` : ''}${res.map(p => ptile(p, {act: 'pa-add', cls: inP.has(sing(p.n)) ? 'got' : '', badge: inP.has(sing(p.n)) ? '✓' : ''})).join('')}</div>`;
}
const panNew = (o) => { if(S.pantry.some(p => sameName(p.n, o.n))) return false; const f = findProduct(o.n); S.pantry.push({id: uid(), n: f && f.exact ? f.p.n : cap1(o.n), e: o.e || (f ? f.p.e : '🛍️'), c: o.c || (f ? f.p.c : 'otr'), st: o.st || 'ok', at: Date.now(), auto: true, exp: ''}); return true; };
Object.assign(IN, {'pa-q': el => { UI.panQ = el.value; $('#pa-l').innerHTML = panAddList(el.value.trim()); }});
Object.assign(ACT, {
  'pan-f': el => { UI.panF = UI.panF === el.dataset.v ? '' : el.dataset.v; render(); },
  'pan-tap': el => {
    if(LP.fired){ LP.fired = false; return; }
    const p = S.pantry.find(x => x.id === el.dataset.id); if(!p) return;
    const nx = {ok: 'low', low: 'out', out: 'ok'}[p.st] || 'ok', r = panSet(p, nx);
    buzz(); commit({fast: true});
    toast(`${esc(p.e)} ${esc(p.n)}: ${PST[nx].t.toLowerCase()}${r === 'add' ? ' · añadido a la lista 🛒' : r === 'rm' ? ' · quitado de la lista' : ''}`, null, 2200);
  },
  'pan-add': () => panAddSheet(),
  'pa-add': el => { if(panNew({n: el.dataset.n, e: el.dataset.e, c: el.dataset.c})){ buzz(); save(); el.classList.add('got'); el.insertAdjacentHTML('beforeend', '<span class="tb">✓</span>'); } else toast('Ya está en la despensa.', null, 1800); render(); },
  'pa-new': () => { const q = ($('#pa-q') || {}).value || ''; if(!q.trim()) return; panNew({n: q.trim()}); save(); $('#pa-q').value = ''; $('#pa-l').innerHTML = panAddList(''); render(); toast('Añadido a la despensa'); },
  'pan-quick': el => { if(panNew({n: el.dataset.n, e: el.dataset.e, c: el.dataset.c})){ commit(); toast(`${esc(el.dataset.e)} ${esc(el.dataset.n)} en la despensa`); } },
  'pan-save': () => {
    const p = S.pantry.find(x => x.id === UI.edit.id); if(!p) return closeSheet();
    const n = $('#pn-n').value.trim(); if(!n) return toast('Ponle un nombre.');
    const st = chipVal('pst') || p.st;
    Object.assign(p, {n: cap1(n), e: UI.edit.e || p.e, exp: $('#pn-exp').value || '', auto: $('#pn-auto').checked, c: chipVal('pc') || p.c});
    if(st !== p.st) panSet(p, st);
    closeSheet(); commit();
  },
  'pan-del': () => { const p = S.pantry.find(x => x.id === UI.edit.id); S.pantry = S.pantry.filter(x => x !== p); closeSheet(); commit(); toast(`${esc(p.n)} quitado de la despensa`, () => S.pantry.push(p)); },
});

/* ---------- menú y platos ---------- */
function slotSheet(slot){
  const w = weekOf(), x = (S.menu[w] || {})[slot] || {}, d = +slot[0], sl = SLOTS.find(s => s[0] === slot.slice(1));
  UI.edit = {slot, e: x.e || '🍽️'};
  const recs = [...S.recipes].sort((a, b) => a.n.localeCompare(b.n, 'es'));
  openSheet({title: `${DOWL[d]} · ${sl[1]}`, body: `
    <div class="ed-top"><button class="ed-e" data-act="emo-toggle">${esc(UI.edit.e)}</button><input class="inp big" id="sl-n" value="${esc(x.n || '')}" placeholder="¿Qué van a comer?" data-enter="slot-save"></div>
    <div id="emo-box" class="hidden">${emojiPicker(UI.edit.e)}</div>
    ${recs.length ? field('Platos de la casa', `<div class="chips wrap">${recs.map(r => `<button class="chip" data-act="slot-rec" data-id="${esc(r.id)}">${esc(r.e || '🍽️')} ${esc(r.n)}</button>`).join('')}</div>`) : ''}
    ${field('Raciones', `<input class="inp" id="sl-sv" inputmode="numeric" value="${esc(x.sv || Math.max(2, S.people.length))}" style="max-width:110px">`)}`,
    foot: `${x.n ? `<button class="btn ghost" data-act="slot-clear">Quitar</button>` : ''}<span class="sp"></span><button class="btn pri" data-act="slot-save">Guardar</button>`});
}
function recipeFor(n, e){
  let r = S.recipes.find(x => sameName(x.n, n));
  if(!r){ r = {id: uid(), n: cap1(n), e: e || '🍽️', sv: Math.max(2, S.people.length), ing: []}; S.recipes.push(r); }
  return r;
}
function recSheet(id){
  const r = id ? S.recipes.find(x => x.id === id) : null;
  UI.rec = r ? JSON.parse(JSON.stringify(r)) : {id: uid(), n: '', e: '🍽️', sv: Math.max(2, S.people.length), ing: [], isNew: true};
  UI.edit = {e: UI.rec.e};
  openSheet({title: r ? 'Plato' : 'Nuevo plato', body: recBody(), foot: `${r ? `<button class="btn ghost bad-t" data-act="rec-del">${ic('trash')}</button>` : ''}<button class="btn ghost" data-act="rec-to-list">${ic('cart')} A la lista</button><span class="sp"></span><button class="btn pri" data-act="rec-save">Guardar</button>`});
}
function recBody(){
  const r = UI.rec;
  return `<div class="ed-top"><button class="ed-e" data-act="emo-toggle">${esc(r.e)}</button><input class="inp big" id="rc-n" value="${esc(r.n)}" placeholder="Nombre del plato"></div>
    <div id="emo-box" class="hidden">${emojiPicker(r.e)}</div>
    ${field('Raciones', `<input class="inp" id="rc-sv" inputmode="numeric" value="${esc(r.sv || '')}" style="max-width:110px">`)}
    <h4 class="sub-h">Ingredientes</h4>
    <div class="ings">${r.ing.length ? r.ing.map((g, k) => `<div class="ing"><span class="ie">${esc(g.e || emojiFor(g.n, g.c))}</span><input class="inp" data-ing="${k}" data-k="n" value="${esc(g.n)}" aria-label="Ingrediente"><input class="inp q" data-ing="${k}" data-k="q" value="${g.q != null ? esc(numTxt(g.q)) : ''}" inputmode="decimal" placeholder="cant."><select class="inp u" data-ing="${k}" data-k="u">${UNITS.map(([v, t]) => `<option value="${v}" ${v === (g.u || '') ? 'selected' : ''}>${v ? t : '—'}</option>`).join('')}</select><button class="icon-btn" data-act="ing-del" data-i="${k}" aria-label="Quitar">${ic('x')}</button></div>`).join('') : '<div class="dim">Sin ingredientes todavía.</div>'}</div>
    <div class="ing-add"><input class="inp" id="ing-new" placeholder="Añadir: 500 g de pollo, 1 cebolla…" data-enter="ing-add" enterkeyhint="done"><button class="btn" data-act="ing-add">${ic('plus')}</button></div>
    ${aiOn() ? `<button class="btn ai-b wide" data-act="ai-rec">${ic('spark')} ${r.ing.length ? 'Revisar' : 'Rellenar'} ingredientes con IA</button>` : ''}
    ${(r.st || []).length ? `<h4 class="sub-h">Cómo se hace${r.tm ? ` <small>· ${esc(r.tm)}</small>` : ''}</h4><ol class="steps">${r.st.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
    ${aiOn() ? `<button class="btn wide" data-act="ai-steps">${ic('spark')} ${(r.st || []).length ? 'Reescribir la receta' : 'Receta paso a paso'}</button>` : ''}`;
}
function recRead(){
  const r = UI.rec; if(!r) return;
  const n = $('#rc-n'); if(n) r.n = n.value.trim();
  const sv = $('#rc-sv'); if(sv){ const v = parseInt(sv.value, 10); r.sv = v > 0 ? v : null; }
  $$('[data-ing]').forEach(el => { const g = r.ing[+el.dataset.ing]; if(!g) return; const k = el.dataset.k; if(k === 'q'){ const v = parseNum(el.value); g.q = isFinite(v) && v > 0 ? v : null; } else g[k] = k === 'n' ? cap1(el.value.trim()) : el.value; });
  r.ing = r.ing.filter(g => g.n);
}
Object.assign(ACT, {
  'week': el => { UI.week = addD(weekOf(), +el.dataset.n); render(); },
  'week-now': () => { UI.week = null; render(); },
  'slot': el => slotSheet(el.dataset.s),
  'slot-rec': el => { const r = S.recipes.find(x => x.id === el.dataset.id); if(!r) return; $('#sl-n').value = r.n; UI.edit.e = r.e || '🍽️'; $('.ed-e').textContent = UI.edit.e; if(r.sv) $('#sl-sv').value = r.sv; $$('.chips.wrap .chip').forEach(c => c.classList.toggle('on', c === el)); },
  'slot-save': () => {
    const n = $('#sl-n').value.trim(), w = weekOf(), slot = UI.edit.slot;
    S.menu[w] = Object.assign({}, S.menu[w] || {});
    if(!n) delete S.menu[w][slot];
    else { const r = recipeFor(n, UI.edit.e); if(UI.edit.e && UI.edit.e !== '🍽️') r.e = UI.edit.e; const sv = parseInt($('#sl-sv').value, 10); S.menu[w][slot] = {n: r.n, e: r.e, r: r.id, sv: sv > 0 ? sv : null}; }
    closeSheet(); commit();
  },
  'slot-clear': () => { const w = weekOf(); S.menu[w] = Object.assign({}, S.menu[w] || {}); delete S.menu[w][UI.edit.slot]; closeSheet(); commit(); },
  'rec-new': () => recSheet(null),
  'rec-edit': el => recSheet(el.dataset.id),
  'ing-add': () => { recRead(); const el = $('#ing-new'), v = el.value.trim(); if(!v) return; for(const o of splitInput(v).map(parseOne)){ const f = findProduct(o.n); UI.rec.ing.push({n: f && f.exact ? f.p.n : o.n, q: o.q, u: o.u, e: f ? f.p.e : '', c: f ? f.p.c : 'otr'}); } sheetBody(recBody()); setTimeout(() => { const n = $('#ing-new'); if(n) n.focus(); }, 30); },
  'ing-del': el => { recRead(); UI.rec.ing.splice(+el.dataset.i, 1); sheetBody(recBody()); },
  'rec-save': () => {
    recRead(); const r = UI.rec; if(!r.n) return toast('Ponle un nombre al plato.');
    r.e = UI.edit.e || r.e; delete r.isNew;
    const i = S.recipes.findIndex(x => x.id === r.id);
    if(i >= 0) S.recipes[i] = r; else S.recipes.push(r);
    for(const m of Object.values(S.menu)) for(const x of Object.values(m)) if(x && x.r === r.id){ x.n = r.n; x.e = r.e; }
    UI.rec = null; closeSheet(); commit();
  },
  'rec-del': () => { const r = S.recipes.find(x => x.id === UI.rec.id); if(!r) return; confirmSheet(`¿Borrar el plato «${esc(r.n)}»? Se quedará en los menús ya puestos, pero sin ingredientes.`, 'Borrar', () => { S.recipes = S.recipes.filter(x => x !== r); commit(); }); },
  'rec-to-list': () => { recRead(); const r = UI.rec; if(!r.ing.length) return toast('Este plato no tiene ingredientes apuntados.'); const res = addParsed(r.ing.map(g => ({n: g.n, q: g.q, u: g.u, e: g.e, c: g.c})), 'menu'); commit({fast: true}); toast(addMsg(res)); },
  'menu-to-list': async el => {
    const w = (el && el.dataset.w) || weekOf();
    const noRec = menuDishes(w).filter(x => { const r = recipeOf(x); return !r || !(r.ing || []).length; });
    if(noRec.length && aiOn()){ const ok = await aiFillDishes(noRec); if(!ok) return; }
    const miss = menuMissing(w);
    if(!miss.length){ toast(noRec.length && !aiOn() ? 'Los platos no tienen ingredientes apuntados todavía.' : 'Ya tienen todo: está en la lista o en casa. 👌'); return; }
    const res = addParsed(miss.map(g => ({n: g.n, q: g.q ? Math.round(g.q * 100) / 100 : null, u: g.u, e: g.e, c: g.c, nt: g.dishes.size === 1 ? [...g.dishes][0] : ''})), 'menu');
    commit({fast: true}); toast(`🍽️ ${addMsg(res)} desde el menú`);
  },
});

/* ---------- gastos ---------- */
function tripSheet(id){
  const t = S.trips.find(x => x.id === id); if(!t) return;
  UI.edit = {id};
  const its = [...t.it].sort((a, b) => (CAT_IDS.indexOf(a.c) - CAT_IDS.indexOf(b.c)) || a.n.localeCompare(b.n, 'es')), sumL = sum(its, i => i.p);
  openSheet({title: `${esc(storeEmoji(t.s))} ${esc(storeName(t.s))}`, body: `
    <p class="dim">${esc(dayLabel(t.d))}${t.by ? ' · guardada por ' + esc(pname(t.by)) : ''}${t.tk ? ' · leída del ticket' : ''}</p>
    ${field('Total pagado', `<div class="money"><input id="tr-tot" inputmode="decimal" value="${t.tot ? numTxt(t.tot) : ''}" placeholder="0,00"><span>€</span></div>`)}
    ${S.people.length > 1 ? field('Pagó', chips('tp', S.people.map(p => [p.id, avatar(p.id) + ' ' + esc(p.n)]), t.pay || t.by)) : ''}
    ${field('Supermercado', chips('ts', S.stores.map(s => [s.id, esc(s.e) + ' ' + esc(s.n)]), t.s))}
    <h4 class="sub-h">${its.length} productos${sumL > 0 ? ` · ${fmt(sumL)} en líneas con precio` : ''}</h4>
    <div class="list compact">${its.map(i => `<div class="li"><span class="lie">${esc(i.e || catOf(i.c).e)}</span><span class="lim"><b>${esc(i.n)}</b>${i.q || i.u ? `<small>${esc(qtyTxt(i.q, i.u) || '')}</small>` : ''}</span><span class="liv">${i.p ? fmt(i.p) : ''}</span></div>`).join('')}</div>`,
    foot: `<button class="btn ghost bad-t" data-act="trip-del">${ic('trash')}</button><button class="btn ghost" data-act="trip-relist">${ic('cart')} Repetir</button><span class="sp"></span><button class="btn pri" data-act="trip-save">Guardar</button>`});
}
Object.assign(ACT, {
  'month': el => { UI.month = el.dataset.v; render(); },
  'trip': el => tripSheet(el.dataset.id),
  'trip-save': () => { const t = S.trips.find(x => x.id === UI.edit.id); if(!t) return closeSheet(); const v = parseNum($('#tr-tot').value); t.tot = isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null; if($('.chips[data-name="tp"]')) t.pay = chipVal('tp') || t.pay; t.s = chipVal('ts') || t.s; closeSheet(); commit(); },
  'trip-del': () => { const t = S.trips.find(x => x.id === UI.edit.id); confirmSheet('¿Borrar esta compra del historial?', 'Borrar compra', () => { S.trips = S.trips.filter(x => x !== t); commit(); toast('Compra borrada', () => S.trips.push(t)); }); },
  'trip-relist': () => { const t = S.trips.find(x => x.id === UI.edit.id); if(!t) return; const r = addParsed(t.it.map(i => ({n: i.n, e: i.e, c: i.c, q: i.q, u: i.u}))); closeSheet(); commit({fast: true}); toast(addMsg(r) + ' a la lista'); },
  'csv': () => {
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const rows = [['Fecha', 'Supermercado', 'Producto', 'Cantidad', 'Unidad', 'Precio', 'Total compra', 'Pagó'].map(q).join(';')];
    for(const t of [...S.trips].sort((a, b) => a.d < b.d ? -1 : 1)) for(const i of t.it) rows.push([t.d, storeName(t.s), i.n, i.q != null ? numTxt(i.q) : '', i.u, i.p ? numTxt(i.p) : '', t.tot ? numTxt(t.tot) : '', pname(t.pay || t.by)].map(q).join(';'));
    download('cesta-compras-' + today() + '.csv', '﻿' + rows.join('\n'), 'text/csv');
  },
});
function download(name, text, type){
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}

/* ---------- ajustes ---------- */
function personSheet(id){
  const p = id ? person(id) : null;
  UI.edit = {id, col: p ? p.col : PALETTE[S.people.length % PALETTE.length]};
  openSheet({title: p ? esc(p.n) : 'Nueva persona', body: `
    ${field('Nombre', inp('pp-n', p ? p.n : '', 'placeholder="Nombre"'))}
    ${field('Color', `<div class="cols">${PALETTE.map(c => `<button class="col ${c === UI.edit.col ? 'on' : ''}" style="--c:${c}" data-act="pp-col" data-v="${c}" aria-label="Color"></button>`).join('')}</div>`)}
    ${field('Le encanta', `<textarea class="inp" id="pp-likes" rows="2" placeholder="Patatas fritas, pollo, pasta…">${esc(p ? p.likes : '')}</textarea>`)}
    ${field('No le gusta', `<textarea class="inp" id="pp-no" rows="2" placeholder="Pescado, champiñones…">${esc(p ? p.no : '')}</textarea>`)}
    ${field('Debe evitar <small>(alergias, intolerancias)</small>', `<textarea class="inp" id="pp-avoid" rows="2" placeholder="Lactosa, frutos secos…">${esc(p ? p.avoid : '')}</textarea>`)}
    <div class="note">Esto solo lo usa la IA para proponer menús y platos que os gusten a los dos.</div>`,
    foot: `${p && p.id !== S.set.me ? `<button class="btn ghost bad-t" data-act="pp-del">${ic('trash')}</button>` : ''}<span class="sp"></span><button class="btn pri" data-act="pp-save">Guardar</button>`});
}
function storeSheet(id){
  const s = id ? storeOf(id) : null;
  UI.edit = {id, e: s ? s.e : '🏪', ord: (s ? s.ord : CAT_IDS).slice()};
  const body = () => `<div class="ed-top"><button class="ed-e" data-act="emo-toggle">${esc(UI.edit.e)}</button><input class="inp big" id="st-n" value="${esc(s ? s.n : '')}" placeholder="Nombre del súper"></div>
    <div id="emo-box" class="hidden"><div class="emo">${'🟢🔵🔷🔴🟥🟩🟡🟠🟣🟤⚫🧺🏪🛒💊🥖🐟🥩🧀🍎'.match(/\p{Extended_Pictographic}/gu).map(e => `<button data-act="emo" data-v="${e}">${e}</button>`).join('')}</div></div>
    <h4 class="sub-h">Orden de los pasillos</h4><div class="note" style="margin-top:-4px">Ponlos en el orden en que recorren la tienda.</div>
    <div class="ord" id="st-ord">${ordRows()}</div>`;
  openSheet({title: s ? 'Supermercado' : 'Nuevo supermercado', body: body(), foot: `${s && S.stores.length > 1 ? `<button class="btn ghost bad-t" data-act="st-del">${ic('trash')}</button>` : ''}<span class="sp"></span><button class="btn pri" data-act="st-save">Guardar</button>`});
}
const ordRows = () => UI.edit.ord.map((c, k) => `<div class="ordr"><span>${catOf(c).e} ${esc(catOf(c).n)}</span><button class="icon-btn" data-act="ord" data-k="${k}" data-d="-1" ${k ? '' : 'disabled'} aria-label="Subir">${ic('up')}</button><button class="icon-btn" data-act="ord" data-k="${k}" data-d="1" ${k < UI.edit.ord.length - 1 ? '' : 'disabled'} aria-label="Bajar">${ic('down')}</button></div>`).join('');
Object.assign(ACT, {
  'set-me': el => { S.set.me = el.dataset.v; save({quiet: true}); render(); },
  'set-theme': el => { S.set.theme = el.dataset.v; save({quiet: true}); applyTheme(); render(); },
  'person': el => personSheet(el.dataset.id),
  'person-new': () => personSheet(null),
  'pp-col': el => { UI.edit.col = el.dataset.v; $$('.cols .col').forEach(b => b.classList.toggle('on', b === el)); },
  'pp-save': () => {
    const n = $('#pp-n').value.trim(); if(!n) return toast('Pon un nombre.');
    let p = person(UI.edit.id); if(!p){ p = {id: uid()}; S.people.push(p); }
    Object.assign(p, {n, col: UI.edit.col, likes: $('#pp-likes').value.trim(), no: $('#pp-no').value.trim(), avoid: $('#pp-avoid').value.trim()});
    if(!S.set.me) S.set.me = p.id;
    closeSheet(); commit();
  },
  'pp-del': () => { const p = person(UI.edit.id); confirmSheet(`¿Quitar a ${esc(p.n)} de la casa? Lo que añadió se queda en la lista.`, 'Quitar', () => { S.people = S.people.filter(x => x !== p); commit(); }); },
  'store-edit': el => storeSheet(el.dataset.id),
  'store-new': () => storeSheet(null),
  'ord': el => { const k = +el.dataset.k, j = k + +el.dataset.d, o = UI.edit.ord; if(j < 0 || j >= o.length) return; [o[k], o[j]] = [o[j], o[k]]; $('#st-ord').innerHTML = ordRows(); },
  'st-save': () => {
    const n = $('#st-n').value.trim(); if(!n) return toast('Ponle un nombre.');
    let s = storeOf(UI.edit.id); if(!s){ s = {id: uid()}; S.stores.push(s); }
    Object.assign(s, {n, e: UI.edit.e || '🏪', ord: UI.edit.ord.slice()});
    closeSheet(); commit();
  },
  'st-del': () => { const s = storeOf(UI.edit.id); confirmSheet(`¿Quitar «${esc(s.n)}»? Las compras ya guardadas se quedan.`, 'Quitar', () => { S.stores = S.stores.filter(x => x !== s); commit(); }); },
  'install': async () => { if(!INSTALL_EVT) return; INSTALL_EVT.prompt(); try{ await INSTALL_EVT.userChoice; }catch(e){} INSTALL_EVT = null; render(); },
  'export': () => { S.set.lastBackup = today(); save({quiet: true}); const o = Object.assign({}, S); download('cesta-copia-' + today() + '.json', JSON.stringify(o, null, 1), 'application/json'); render(); },
  'import': () => { const f = $('#file-in'); f.value = ''; f.click(); },
  'wipe': () => confirmSheet('Se borrarán la lista, la despensa, los menús y el historial <b>de este móvil</b>. Si tienes la sincronización activada, desconéctala antes o se volverán a descargar.', 'Borrar todo', () => { try{ localStorage.removeItem(KEY); }catch(e){} S = blank(); location.hash = ''; render(); }),
  'wl-start': () => {
    const n = $('#wl-me').value.trim(); if(!n){ $('#wl-me').focus(); return toast('Escribe tu nombre para empezar.'); }
    const two = $('#wl-two').value.trim();
    S.people = [{id: uid(), n, col: PALETTE[0], likes: '', no: '', avoid: ''}];
    if(two) S.people.push({id: uid(), n: two, col: PALETTE[1], likes: '', no: '', avoid: ''});
    S.set.me = S.people[0].id;
    if($('#wl-basics').checked) for(const b of ['Leche', 'Huevos', 'Pan', 'Aceite de oliva', 'Sal', 'Café', 'Arroz', 'Pasta', 'Tomate frito', 'Papel higiénico', 'Papel de cocina', 'Detergente', 'Lavavajillas', 'Bolsas de basura', 'Gel de ducha', 'Pasta de dientes']) panNew({n: b});
    S.set.guide = true; location.hash = '#lista'; commit();
    toast(`¡Hola, ${esc(n)}! Toca los productos para añadirlos a la lista.`);
  },
  'wl-iam': el => { S.set.me = el.dataset.id; S.set.guide = true; UI.invite = null; save({quiet: true}); location.hash = '#lista'; render(); toast(`¡Hola, ${esc(pname(el.dataset.id))}! Ya comparten la lista.`); },
  'wl-newme': () => { const n = ($('#wl-new') || {}).value || ''; if(!n.trim()) return toast('Escribe tu nombre.'); const p = {id: uid(), n: n.trim(), col: PALETTE[S.people.length % PALETTE.length], likes: '', no: '', avoid: ''}; S.people.push(p); S.set.me = p.id; S.set.guide = true; UI.invite = null; location.hash = '#lista'; commit(); },
});
Object.assign(CH, {
  'home-n': el => { S.set.home = el.value.trim() || 'Casa'; save(); },
  'auto-low': el => { S.set.autoLow = el.checked; save(); },
});
async function importFile(f){
  try{
    const o = JSON.parse(await f.text());
    if(!o || !Array.isArray(o.items) || !Array.isArray(o.trips)) throw new Error('no es una copia de Cesta');
    confirmSheet(`Esta copia tiene ${o.items.length} productos en listas, ${o.trips.length} compras y ${(o.pantry || []).length} básicos. Sustituirá lo que hay en este móvil.`, 'Importar', () => { const keep = {me: S.set.me, theme: S.set.theme}; S = migrate(o); Object.assign(S.set, keep, {guide: true}); commit(); toast('Copia importada.'); }, false);
  }catch(e){ toast('No se ha podido leer el archivo: ' + esc(e.message)); }
}

/* ---------- eventos ---------- */
function bindEvents(){
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if(!el || el.disabled) return;
    const fn = ACT[el.dataset.act]; if(!fn) return;
    if(el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
    if(el.tagName === 'BUTTON') e.preventDefault();
    try{ fn(el, e); }catch(err){ console.error(err); toast('Algo ha fallado: ' + esc(err.message)); }
  });
  document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if(el && IN[el.dataset.in]) IN[el.dataset.in](el, e); });
  document.addEventListener('change', e => {
    const el = e.target;
    if(el.id === 'file-in' && el.files[0]) return importFile(el.files[0]);
    const k = el.dataset && el.dataset.ch; if(k && CH[k]) CH[k](el, e);
  });
  document.addEventListener('keydown', e => {
    if(e.key === 'Escape' && sheetOpen()) return closeSheet();
    if(e.key !== 'Enter' || e.isComposing) return;
    const el = e.target;
    if(el.id === 'add-q'){ e.preventDefault(); ACT['add-enter'](); return; }
    if(el.dataset && el.dataset.enter && ACT[el.dataset.enter]){ e.preventDefault(); ACT[el.dataset.enter](el); }
  });
  addEventListener('hashchange', () => {
    closeSheet(); if(UI.story) closeStory();
    const h = location.hash.slice(1);
    if(h === 'super'){ UI.superStore = UI.superStore || S.set.store || defStore(); setPres(true, UI.superStore); wake(true); }
    else if(LAST_PAGE === 'super'){ setPres(false); wake(false); }
    render();
  });
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && UI.page === 'super') wake(true); });
  bindLongPress();
}
