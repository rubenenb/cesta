/* ============================================================
   Cesta · páginas
   ============================================================ */
const shoppingNow = () => S.people.filter(p => { const pr = S.pres[p.id]; return pr && pr.on && Date.now() - pr.at < 3 * 3600e3; });
const defStore = () => S.set.store || (S.stores[0] || {}).id || '';
function sec(title, right = '', cls = ''){ return `<div class="sec-h ${cls}"><h2>${title}</h2>${right}</div>`; }

/* ---------- LISTA ---------- */
function pgLista(){
  const L = curList(), pend = pending(), cart = inCart();
  const chipsL = S.lists.map(l => { const n = S.items.filter(i => i.l === l.id && !i.cart).length; return `<button class="lchip ${l.id === L.id ? 'on' : ''}" data-act="list-sel" data-id="${esc(l.id)}"><span>${esc(l.e)}</span> ${esc(l.n)}${n ? `<i>${n}</i>` : ''}</button>`; }).join('') + `<button class="lchip add" data-act="list-new" aria-label="Nueva lista">${ic('plus')}</button>`;
  const shop = shoppingNow().filter(p => p.id !== S.set.me);
  let h = `<div class="lchips">${chipsL}</div>`;
  h += `<div class="addbar"><div class="addq">${ic('search')}<input id="add-q" type="search" placeholder="¿Qué hace falta?" autocomplete="off" autocorrect="off" enterkeyhint="done" data-in="add-q" aria-label="Añadir a la lista"><button class="mic" data-act="scan" aria-label="Escanear código de barras">${ic('scan')}</button><button class="mic" data-act="voice" aria-label="Dictar">${ic('mic')}</button></div><button class="ai-btn" data-act="ai-open" aria-label="Asistente con IA">${ic('spark')}</button></div><div id="add-sug" class="add-sug"></div>`;
  if(shop.length) h += `<div class="pres">🛒 <span><b>${esc(shop.map(p => p.n).join(' y '))}</b> ${shop.length > 1 ? 'están' : 'está'} en ${esc(storeName(S.pres[shop[0].id].s))}. Lo que añadas ahora le aparece al momento.</span></div>`;
  if(pend.length >= 3){
    const est = estimate(pend, defStore()), sc = storeCompare(pend), urg = pend.filter(i => i.urg).length;
    const bits = [est.known >= 2 ? `<span>💶 ≈ <b>${fmt(est.tot)}</b></span>` : '', urg ? `<span>🔥 <b>${urg}</b> urgente${urg > 1 ? 's' : ''}</span>` : '', sc ? `<span class="good">💡 ${fmt(sc.save)} menos en <b>${esc(storeName(sc.best))}</b></span>` : ''].filter(Boolean);
    if(bits.length) h += `<div class="lstrip">${bits.join('')}</div>`;
  }
  if(pend.length){
    h += sec(`Por comprar <span class="n">${pend.length}</span>`, `<a class="btn pri sm" href="#super">${ic('play')} Modo súper</a>`);
    h += `<div class="tiles">${groupByCat(pend, defStore()).flatMap(([, arr]) => arr).map(i => tile(i)).join('')}</div>`;
    if(!S.set.hintLong) h += `<div class="hint">Toca un producto cuando lo cojas. <b>Mantén pulsado</b> para cambiar la cantidad, poner una nota o marcarlo como urgente. <button class="lnk" data-act="hint-ok">Entendido</button></div>`;
  } else {
    h += `<div class="empty big"><div class="em">🧺</div><b>${cart.length ? '¡Todo en el carro!' : 'La lista está vacía'}</b><p>${cart.length ? 'Cuando acaben, pulsen «Terminar compra» para guardarla en el historial.' : 'Escribe arriba o toca los productos de abajo.' + (others().length ? ` Lo que añadas le aparece a ${esc(others().map(p => p.n).join(' y '))} en su móvil.` : '')}</p></div>`;
  }
  if(cart.length){
    h += sec(`En el carro <span class="n">${cart.length}</span>`, `<button class="btn sm" data-act="finish">${ic('check')} Terminar compra</button>`, 'cart-h');
    h += `<div class="tiles small">${cart.sort((a, b) => b.cart - a.cart).map(i => tile(i)).join('')}</div>`;
  }
  // sugerencias
  const due = dueSuggestions(12);
  if(due.length) h += sec('Suele tocar ya', `<button class="lnk" data-act="due-all">Añadir todo</button>`) + `<div class="tiles sug">${due.map(d => ptile(d.h, {sub: `cada ~${d.every} d · ${daysAgoTxt(d.since)}`})).join('')}</div>`;
  const low = S.pantry.filter(p => p.st !== 'ok' && !S.items.some(i => !i.cart && sameName(i.n, p.n)));
  if(low.length) h += sec('Se está acabando en casa', `<button class="lnk" data-act="pan-all">Añadir todo</button>`) + `<div class="tiles sug">${low.map(p => ptile(p, {sub: p.st === 'out' ? 'Se acabó' : 'Queda poco', badge: p.st === 'out' ? '🔴' : '🟠'})).join('')}</div>`;
  const mi = menuMissing(monday(today()));
  if(mi.length) h += `<button class="banner-btn" data-act="menu-to-list" data-w="${monday(today())}">🍽️ <span><b>${mi.length} ingredientes del menú</b> de esta semana no están en la lista</span><span class="go">Añadir ${ic('right')}</span></button>`;
  const rec = recentProducts(16).filter(r => !due.some(d => d.h.k === r.k));
  if(rec.length) h += sec('Comprado hace poco') + `<div class="tiles sug">${rec.map(r => ptile(r, {sub: daysAgoTxt(diffD(r.dates[r.dates.length - 1], today()))})).join('')}</div>`;
  h += sec('Explorar por pasillos', `<span class="dim">${allProducts().length} productos</span>`);
  h += `<div class="cats">${CATS.map(c => { const n = allProducts().filter(p => p.c === c.id).length; return n ? `<button class="catc" style="--cc:${c.col}" data-act="browse" data-id="${c.id}"><span class="cce">${c.e}</span><b>${esc(c.n)}</b><small>${n}</small></button>` : ''; }).join('')}</div>
  <button class="banner-btn" data-act="browse" data-id="" data-off="1">🔎 <span><b>¿No está? Busquen el producto real</b>, con marca y foto, entre miles</span><span class="go">Buscar ${ic('right')}</span></button>`;
  return h;
}
function addSuggest(q){
  const box = $('#add-sug'); if(!box) return;
  q = (q || '').trim();
  if(!q){ box.innerHTML = ''; box.classList.remove('on'); if(UI.dirty){ UI.dirty = false; render(); } return; }
  const parts = splitInput(q);
  if(parts.length > 1){
    const parsed = parts.map(parseOne);
    box.innerHTML = `<div class="sug-multi"><span>${parsed.length} productos: ${parsed.map(p => esc(p.n)).join(', ')}</span><button class="btn pri sm" data-act="add-enter">Añadir los ${parsed.length}</button>${aiOn() ? `<button class="btn sm ai-b" data-act="ai-text">${ic('spark')} Con IA</button>` : ''}</div>`;
  } else {
    const one = parseOne(q), res = searchProducts(one.n, 10), exact = res.some(p => sameName(p.n, one.n));
    box.innerHTML = `<div class="tiles sug">${res.map(p => ptile(p, {act: 'add-pick', q: one.q != null ? one.q : '', u: one.u})).join('')}${exact ? '' : `<button class="tile add new" data-act="add-enter"><span class="te">${esc(emojiFor(one.n))}</span><span class="tn">Añadir «${esc(one.n)}»</span>${one.q ? `<span class="tq">${esc(qtyTxt(one.q, one.u))}</span>` : ''}</button>`}</div>${one.n.length >= 3 ? `<button class="off-b" data-act="off-go" data-q="${esc(one.n)}">🔎 Buscar «${esc(one.n)}» con marca y foto</button><div class="off-res"></div>` : ''}${aiOn() && q.split(' ').length > 3 ? `<button class="btn sm ai-b" data-act="ai-text">${ic('spark')} Entender con IA</button>` : ''}`;
  }
  box.classList.add('on');
}

/* ---------- MODO SÚPER ---------- */
function pgSuper(){
  const st = UI.superStore || defStore(), pendAll = pending(), cart = inCart(), all = pendAll.length + cart.length;
  const mate = others()[0], split = !!mate && pendAll.some(i => i.as), view = split ? (UI.mine || 'me') : 'all';
  const pend = view === 'me' ? pendAll.filter(i => !i.as || i.as === S.set.me) : view === 'o' ? pendAll.filter(i => !i.as || i.as === mate.id) : pendAll;
  const est = estimate(pend.concat(cart), st), estCart = estimate(cart, st);
  const shop = shoppingNow().filter(p => p.id !== S.set.me);
  let h = `<div class="sup-top"><div class="sup-row"><button class="icon-btn" data-act="super-exit" aria-label="Salir">${ic('left')}</button><div class="sup-t"><b>${esc(curList().e)} ${esc(curList().n)}</b><span>${cart.length} de ${all} en el carro${est.known ? ` · carro ≈ ${fmt(estCart.tot)}` : ''}</span></div><button class="icon-btn" data-act="scan" aria-label="Escanear código de barras">${ic('scan')}</button><button class="icon-btn" data-act="voice" aria-label="Dictar">${ic('mic')}</button></div>
    <div class="pbar"><i style="width:${all ? cart.length / all * 100 : 0}%"></i></div>
    <div class="stores">${S.stores.map(s => `<button class="chip ${s.id === st ? 'on' : ''}" data-act="super-store" data-id="${esc(s.id)}">${esc(s.e)} ${esc(s.n)}</button>`).join('')}</div></div>`;
  h += `<div class="sup-add"><input id="add-q" type="search" placeholder="¿Algo más? Escríbelo aquí" autocomplete="off" enterkeyhint="done" data-in="add-q"></div><div id="add-sug" class="add-sug"></div>`;
  if(shop.length) h += `<div class="pres">👋 <span><b>${esc(shop.map(p => p.n).join(' y '))}</b> también está comprando ahora.</span></div>`;
  if(split){ const nm = pendAll.filter(i => !i.as || i.as === S.set.me).length, no = pendAll.filter(i => !i.as || i.as === mate.id).length;
    h += `<div class="splitbar">${ic('people')}<div class="chips"><button class="chip ${view === 'me' ? 'on' : ''}" data-act="split-view" data-v="me">Lo mío · ${nm}</button><button class="chip ${view === 'o' ? 'on' : ''}" data-act="split-view" data-v="o">${esc(mate.n)} · ${no}</button><button class="chip ${view === 'all' ? 'on' : ''}" data-act="split-view" data-v="all">Todo</button></div><button class="lnk" data-act="split-off">Quitar</button></div>`; }
  else if(mate && pendAll.length >= 4) h += `<button class="banner-btn split" data-act="split">👥 <span><b>¿Compran los dos a la vez?</b> Repartan la lista por pasillos y acaben en la mitad de tiempo</span><span class="go">Repartir ${ic('right')}</span></button>`;
  if(!pend.length) h += `<div class="empty big"><div class="em">${all ? '🎉' : '🧺'}</div><b>${all ? (pendAll.length ? '¡Tu parte está lista!' : '¡Ya está todo!') : 'No hay nada en la lista'}</b><p>${all ? 'Guarda la compra para llevar el historial y los gastos.' : 'Sal del modo súper y añade productos.'}</p></div>`;
  for(const [c, arr] of groupByCat(pend, st)) h += catHead(c, arr.length) + `<div class="srows">${arr.map(i => srow(i, st)).join('')}</div>`;
  if(cart.length) h += `<details class="cartbox" ${pend.length ? '' : 'open'}><summary>${ic('check')} En el carro (${cart.length}) <span class="dim">toca uno para devolverlo a la lista</span></summary><div class="srows">${cart.sort((a, b) => b.cart - a.cart).map(i => srow(i, st)).join('')}</div></details>`;
  h += `<div class="sup-foot"><button class="btn pri wide" data-act="finish" ${cart.length ? '' : 'disabled'}>${ic('check')} Terminar compra${cart.length ? ` · ${cart.length}` : ''}</button></div>`;
  return h;
}

function srow(i, st){
  const c = catOf(i.c), sub = [qtyTxt(i.q, i.u), i.nt].filter(Boolean).join(' · '), lp = !i.cart ? lastPrice(i.n, st) : null;
  return `<button class="srow ${i.cart ? 'in' : ''} ${i.urg && !i.cart ? 'urg' : ''} ${UI.flash === i.id ? 'flash' : ''}" style="--cc:${c.col}" data-act="it-tap" data-id="${esc(i.id)}" data-lp="it">
    <span class="se">${pic(i)}</span><span class="sm"><b>${esc(i.n)}${i.urg && !i.cart ? ' 🔥' : ''}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${lp ? `<span class="spr">≈ ${fmt(lp.p)}</span>` : ''}${S.people.length > 1 && i.by ? `<span class="tw" style="--c:${pcol(i.by)}">${esc(pinit(i.by))}</span>` : ''}<span class="sck">${ic('check')}</span></button>`;
}

/* ---------- DESPENSA ---------- */
const PST = {ok: {t: 'Hay', e: '🟢', col: '#2e9e5b'}, low: {t: 'Queda poco', e: '🟠', col: '#f2a93b'}, out: {t: 'Se acabó', e: '🔴', col: '#d4544d'}};
function pgCasa(){
  const P = S.pantry, f = UI.panF, t = today();
  const soon = p => p.exp && diffD(t, p.exp) <= 3;
  const cnt = k => P.filter(p => p.st === k).length;
  let h = `<div class="ph"><div><h1>Despensa</h1><div class="sub">Lo básico que siempre quieren tener en casa. Toca para marcar cómo va.</div></div></div>`;
  h += `<div class="pstrip">${['ok', 'low', 'out'].map(k => `<button class="${f === k ? 'on' : ''}" data-act="pan-f" data-v="${k}"><span>${PST[k].e}</span><b>${cnt(k)}</b><small>${PST[k].t}</small></button>`).join('')}<button class="${f === 'exp' ? 'on' : ''}" data-act="pan-f" data-v="exp"><span>⏳</span><b>${P.filter(soon).length}</b><small>Caduca pronto</small></button></div>`;
  const miss = P.filter(p => p.st !== 'ok' && !S.items.some(i => !i.cart && sameName(i.n, p.n)));
  if(miss.length) h += `<button class="banner-btn" data-act="pan-all">🛒 <span><b>${miss.length} ${miss.length === 1 ? 'cosa se está acabando' : 'cosas se están acabando'}</b> y no ${miss.length === 1 ? 'está' : 'están'} en la lista</span><span class="go">Añadir ${ic('right')}</span></button>`;
  const shown = P.filter(p => !f || (f === 'exp' ? soon(p) : p.st === f));
  if(!P.length) h += `<div class="empty big"><div class="em">🏠</div><b>Aún no hay básicos</b><p>Añade lo que nunca debe faltar en casa (leche, huevos, aceite, papel…). Cuando marquen que algo se acaba, pasa solo a la lista.</p></div>`;
  else if(!shown.length) h += `<div class="empty">Nada en este filtro. <button class="lnk" data-act="pan-f" data-v="${esc(f)}">Ver todo</button></div>`;
  const rank = {out: 0, low: 1, ok: 2};
  if(shown.length) h += `<div class="tiles">${groupByCat(shown).flatMap(([, arr]) => arr).sort((a, b) => rank[a.st] - rank[b.st]).map(p => panTile(p)).join('')}</div>`;
  h += `<div class="row-btns"><button class="btn" data-act="pan-add">${ic('plus')} Añadir a la despensa</button>${aiOn() ? `<button class="btn ai-b" data-act="ai-cook">${ic('spark')} ¿Qué cocinamos con lo que hay?</button>` : ''}</div>`;
  const inP = new Set(P.map(p => sing(p.n)));
  const sugg = [...hist().values()].filter(x => x.dates.length >= 2 && !inP.has(x.k)).sort((a, b) => b.dates.length - a.dates.length).slice(0, 12);
  if(sugg.length) h += sec('Lo compran a menudo', '<span class="dim">Toca para tenerlo controlado</span>') + `<div class="tiles sug">${sugg.map(x => ptile(x, {act: 'pan-quick', sub: x.dates.length + ' compras'})).join('')}</div>`;
  if(P.length) h += `<div class="note">${S.set.autoLow ? 'Cuando algo pasa a <b>Queda poco</b> o <b>Se acabó</b>, se añade solo a la lista.' : 'Lo que se acaba no se añade solo a la lista (puedes cambiarlo en Ajustes).'} Al terminar una compra, lo comprado vuelve a <b>Hay</b>.</div>`;
  return h;
}
function panTile(p){
  const c = catOf(p.c), st = PST[p.st] || PST.ok, t = today(), d = p.exp ? diffD(t, p.exp) : null;
  return `<button class="tile pan st-${p.st}" style="--cc:${c.col};--sc:${st.col}" data-act="pan-tap" data-id="${esc(p.id)}" data-lp="pan">
    <span class="te">${esc(p.e || c.e)}</span><span class="tn">${esc(p.n)}</span><span class="tq">${st.t}${d != null ? ` · ${d < 0 ? 'caducado' : d === 0 ? 'caduca hoy' : 'caduca en ' + d + ' d'}` : ''}</span><span class="tdot"></span></button>`;
}

/* ---------- MENÚ ---------- */
const SLOTS = [['co', 'Comida', '☀️'], ['ce', 'Cena', '🌙']];
const weekOf = () => UI.week || monday(today());
const menuWeek = (w = weekOf()) => S.menu[w] || {};
function menuDishes(w = weekOf()){
  const m = menuWeek(w), out = [];
  for(let d = 0; d < 7; d++) for(const [k] of SLOTS){ const x = m[d + k]; if(x && x.n) out.push(Object.assign({slot: d + k}, x)); }
  return out;
}
const recipeOf = x => (x.r && S.recipes.find(r => r.id === x.r)) || S.recipes.find(r => sameName(r.n, x.n)) || null;
/* ingredientes del menú de la semana que faltan (ni en la lista ni en la despensa con «Hay») */
function menuIngredients(w = weekOf()){
  const agg = new Map();
  for(const x of menuDishes(w)){
    const r = recipeOf(x); if(!r || !r.ing) continue;
    const mult = x.sv && r.sv ? x.sv / r.sv : 1;
    for(const g of r.ing){
      const k = sing(g.n); if(!k) continue;
      const a = agg.get(k);
      if(a){ if(a.u === (g.u || '') && a.q != null && g.q != null) a.q += g.q * mult; a.dishes.add(x.n); }
      else agg.set(k, {n: g.n, q: g.q != null ? g.q * mult : null, u: g.u || '', e: g.e, c: g.c, dishes: new Set([x.n])});
    }
  }
  return [...agg.values()];
}
function menuMissing(w = weekOf()){
  const have = new Set(S.pantry.filter(p => p.st === 'ok').map(p => sing(p.n))), onList = new Set(S.items.filter(i => !i.cart).map(i => sing(i.n)));
  return menuIngredients(w).filter(g => !have.has(sing(g.n)) && !onList.has(sing(g.n)));
}
function pgMenu(){
  const w = weekOf(), t = today(), m = menuWeek(w), end = addD(w, 6);
  const dishes = menuDishes(w), noRec = dishes.filter(x => { const r = recipeOf(x); return !r || !(r.ing || []).length; });
  const miss = menuMissing(w);
  let h = `<div class="ph"><div><h1>Menú</h1><div class="sub">Planifiquen la semana y pasen los ingredientes a la lista con un toque.</div></div></div>`;
  h += pzCard();
  h += `<div class="weeknav"><button class="icon-btn" data-act="week" data-n="-7" aria-label="Semana anterior">${ic('left')}</button><b>${shortDate(w)} – ${shortDate(end)}</b><button class="icon-btn" data-act="week" data-n="7" aria-label="Semana siguiente">${ic('right')}</button>${w !== monday(t) ? '<button class="btn sm ghost" data-act="week-now">Esta semana</button>' : ''}</div>`;
  h += `<div class="row-btns">${aiOn() ? `<button class="btn ai-b" data-act="ai-menu">${ic('spark')} Proponer menú</button>` : ''}<button class="btn pri" data-act="menu-to-list" data-w="${w}" ${dishes.length ? '' : 'disabled'}>${ic('cart')} Ingredientes a la lista${miss.length ? ` · ${miss.length}` : ''}</button></div>`;
  if(noRec.length && dishes.length) h += `<div class="note">${noRec.length === 1 ? '1 plato no tiene' : noRec.length + ' platos no tienen'} ingredientes apuntados${aiOn() ? ': al pasar a la lista, la IA los calcula.' : '. Ábrelos en «Platos de la casa» para apuntarlos.'}</div>`;
  h += `<div class="week">${Array.from({length: 7}, (_, d) => {
    const day = addD(w, d), isT = day === t;
    return `<div class="day ${isT ? 'today' : ''} ${day < t ? 'past' : ''}"><div class="dh"><b>${DOWL[d]}</b><span>${shortDate(day)}${isT ? ' · hoy' : ''}</span></div>${SLOTS.map(([k, n, e]) => { const x = m[d + k]; return `<button class="slot ${x && x.n ? 'set' : ''}" data-act="slot" data-s="${d + k}"><span class="sl">${e} ${n}</span>${x && x.n ? `<span class="sd">${dishPic(x)}<span>${esc(x.n)}</span></span>` : `<span class="sd add">${ic('plus')}</span>`}</button>`; }).join('')}</div>`;
  }).join('')}</div>`;
  h += sec('Platos de la casa', `<button class="btn sm" data-act="rec-new">${ic('plus')} Nuevo plato</button>`);
  if(!S.recipes.length) h += `<div class="empty">Guarden aquí sus platos con sus ingredientes. Al ponerlos en el menú, la lista se hace sola.</div>`;
  else h += `<div class="recs">${[...S.recipes].sort((a, b) => a.n.localeCompare(b.n, 'es')).map(r => `<button class="rec" data-act="rec-edit" data-id="${esc(r.id)}">${dishPic(r)}<span class="rn">${esc(r.n)}</span><span class="rq">${(r.ing || []).length ? (r.ing.length + ' ingredientes') : 'sin ingredientes'}${r.sv ? ' · ' + r.sv + ' rac.' : ''}</span></button>`).join('')}</div>`;
  return h;
}

/* ---------- GASTOS ---------- */
function pgGastos(){
  const t = today(), mNow = t.slice(0, 7), m = UI.month || mNow;
  const prevM = mm => { const [y, mo] = mm.split('-').map(Number); return mo === 1 ? (y - 1) + '-12' : y + '-' + pad(mo - 1); };
  const nextM = mm => { const [y, mo] = mm.split('-').map(Number); return mo === 12 ? (y + 1) + '-01' : y + '-' + pad(mo + 1); };
  const T = tripsOfMonth(m).sort((a, b) => b.d < a.d ? -1 : b.d > a.d ? 1 : (b.t || 0) - (a.t || 0));
  const tot = sum(T, x => x.tot), withTot = T.filter(x => x.tot > 0), vs = monthVs(m), prev = vs.v;
  const [y, mo] = m.split('-').map(Number);
  let h = `<div class="ph"><div><h1>Gastos</h1><div class="sub">Sus compras, lo que cuestan y dónde.</div></div></div>`;
  h += `<div class="weeknav"><button class="icon-btn" data-act="month" data-v="${prevM(m)}" aria-label="Mes anterior">${ic('left')}</button><b>${cap1(MES[mo - 1])} ${y}</b><button class="icon-btn" data-act="month" data-v="${nextM(m)}" aria-label="Mes siguiente" ${m >= mNow ? 'disabled' : ''}>${ic('right')}</button></div>`;
  h += `<section class="hero"><div class="hl">Gastado en la compra</div><div class="hv">${fmt(tot)}</div><div class="hs">${T.length ? `${T.length} ${T.length === 1 ? 'compra' : 'compras'}${withTot.length ? ` · ${fmt(tot / withTot.length)} de media` : ''}` : 'Sin compras este mes'}${prev > 0 && tot > 0 ? ` · <span class="${tot > prev ? 'up' : 'dn'}">${tot > prev ? '▲' : '▼'} ${fmt0(Math.abs(tot - prev))} ${tot > prev ? 'más' : 'menos'} ${vs.txt}</span>` : ''}</div></section>`;
  h += `<div class="g2">${budgetCard(m)}${T.length ? `<button class="story-btn" data-act="story" data-m="${m}"><span>✨</span><b>Su ${monthName(m)} en la cesta</b><small>El resumen del mes, en 30 segundos</small>${ic('right')}</button>` : ''}</div>`;
  if(S.people.length > 1 && withTot.length){
    const byP = S.people.map(p => ({p, v: sum(withTot.filter(x => (x.pay || x.by) === p.id), x => x.tot)}));
    const half = tot / S.people.length;
    h += sec('Quién ha pagado') + hbars(byP.map(x => ({l: `${avatar(x.p.id)} ${esc(x.p.n)}`, v: x.v, col: x.p.col})));
    if(S.people.length === 2){ const [a, b] = byP; const d = a.v - half; if(Math.abs(d) >= 1) h += `<div class="note">Para ir a medias, <b>${esc((d > 0 ? b : a).p.n)}</b> debería poner <b>${fmt(Math.abs(d))}</b> en la próxima compra.</div>`; }
  }
  // últimos 6 meses
  const rows = []; let mm = m; for(let i = 0; i < 6; i++){ rows.unshift({l: cap1(MESC[+mm.slice(5) - 1]), v: sum(tripsOfMonth(mm), x => x.tot), hi: mm === m}); mm = prevM(mm); }
  if(S.trips.some(x => x.tot > 0)) h += sec('Últimos meses') + `<div class="card">${barChart(rows, {label: 'Gasto por mes'})}</div>`;
  if(withTot.length){
    const bs = new Map(); for(const x of withTot) bs.set(x.s, (bs.get(x.s) || 0) + x.tot);
    h += sec('Por supermercado') + hbars([...bs.entries()].sort((a, b) => b[1] - a[1]).map(([s, v]) => ({l: `${esc(storeEmoji(s))} ${esc(storeName(s))}`, v})));
  }
  const lines = T.flatMap(x => x.it.filter(i => i.p > 0));
  if(lines.length >= 5){
    const bc = new Map(); for(const i of lines) bc.set(i.c || 'otr', (bc.get(i.c || 'otr') || 0) + i.p);
    h += sec('Por pasillo', '<span class="dim">según los tickets</span>') + donutCard([...bc.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => ({n: catOf(c).n, e: catOf(c).e, v, col: catOf(c).col})));
  }
  if(aiOn() && S.trips.length) h += `<div class="ask"><input class="inp" id="ask-q" placeholder="Pregunta: ¿cuánto gastamos en carne este año?" enterkeyhint="send" data-enter="ai-ask"><button class="btn ai-b" data-act="ai-ask">${ic('spark')} Preguntar</button></div>`;
  h += sec('Compras', T.length ? '' : '');
  if(!T.length) h += `<div class="empty">${S.trips.length ? 'Ninguna compra este mes.' : 'Cuando terminen una compra en la lista, aparecerá aquí con lo que han comprado y lo que costó.'}</div>`;
  h += `<div class="trips">${T.map(x => `<button class="trip" data-act="trip" data-id="${esc(x.id)}"><span class="tse">${esc(storeEmoji(x.s))}</span><span class="tsm"><b>${esc(storeName(x.s))}</b><small>${esc(dayLabel(x.d))} · ${x.it.length} ${x.it.length === 1 ? 'producto' : 'productos'}${x.tk ? ' · ticket' : ''}</small></span>${S.people.length > 1 ? avatar(x.pay || x.by) : ''}<span class="tst">${x.tot > 0 ? fmt(x.tot) : '<span class="dim">sin importe</span>'}</span></button>`).join('')}</div>`;
  // lo que más compran y precios
  const H = [...hist().values()];
  if(H.length){
    const top = H.filter(x => x.dates.length >= 2).sort((a, b) => b.dates.length - a.dates.length).slice(0, 10);
    if(top.length) h += sec('Lo que más compran') + `<div class="list">${top.map(x => { const gaps = []; for(let i = 1; i < x.dates.length; i++) gaps.push(diffD(x.dates[i - 1], x.dates[i])); const lp = x.prices[x.prices.length - 1]; return `<button class="li" data-act="prod" data-k="${esc(x.k)}"><span class="lie">${esc(x.e || catOf(x.c).e)}</span><span class="lim"><b>${esc(x.n)}</b><small>${x.dates.length} compras · cada ~${Math.round(median(gaps))} días</small></span>${lp ? `<span class="liv">${fmt(lp.p)}</span>` : ''}${ic('right', 'chev')}</button>`; }).join('')}</div>`;
    const priced = H.filter(x => x.prices.length);
    if(priced.length){
      const q = UI.price, found = q ? priced.filter(x => sing(x.n).includes(sing(q))) : priced.sort((a, b) => b.prices.length - a.prices.length).slice(0, 6);
      h += sec('Precios', '<span class="dim">de los tickets</span>') + `<input class="inp" id="price-q" placeholder="Busca un producto…" value="${esc(q)}" data-in="price-q">`;
      h += `<div class="list" id="price-l">${priceRows(found)}</div>`;
    }
  }
  if(S.trips.length) h += `<div class="row-btns"><button class="btn ghost" data-act="csv">${ic('download')} Exportar compras (CSV)</button></div>`;
  return h;
}
function priceRows(list){
  if(!list.length) return '<div class="empty">Sin precios para ese producto.</div>';
  return list.slice(0, 20).map(x => {
    const byS = new Map(); for(const p of x.prices) byS.set(p.s, p);
    const ps = [...byS.values()].sort((a, b) => a.pu - b.pu), first = x.prices[0], last = x.prices[x.prices.length - 1];
    const tr = x.prices.length > 1 && Math.abs(last.pu - first.pu) > .01 ? `<span class="${last.pu > first.pu ? 'up' : 'dn'}">${last.pu > first.pu ? '▲' : '▼'} ${Math.round(Math.abs(last.pu / first.pu - 1) * 100)} %</span>` : '';
    return `<button class="li" data-act="prod" data-k="${esc(x.k)}"><span class="lie">${esc(x.e || catOf(x.c).e)}</span><span class="lim"><b>${esc(x.n)}</b><small>${ps.map((p, i) => `${i === 0 && ps.length > 1 ? '⭐ ' : ''}${esc(storeName(p.s))} ${fmt(p.p)}${p.q && p.q !== 1 ? ' (' + numTxt(p.q) + ')' : ''}`).join(' · ')}</small></span><span class="liv">${tr}</span>${ic('right', 'chev')}</button>`;
  }).join('');
}

/* ---------- AJUSTES ---------- */
function pgAjustes(){
  const mine = me();
  let h = `<div class="ph"><div><h1>Ajustes</h1><div class="sub">${esc(S.set.home)} · ${S.people.length} ${S.people.length === 1 ? 'persona' : 'personas'}</div></div></div>`;
  h += `<section class="card"><h3>Este móvil</h3>${field('¿Quién eres en este dispositivo?', chips('me', S.people.map(p => [p.id, `${avatar(p.id)} ${esc(p.n)}`]), S.set.me, 'set-me'))}
    ${field('Tema', chips('theme', [['light', '☀️ Claro'], ['dark', '🌙 Oscuro'], ['auto', 'Automático']], S.set.theme, 'set-theme'))}
    ${S.demo ? '' : `<button class="btn sm" data-act="demo-start" style="margin-bottom:10px">👀 Ver la app con datos de ejemplo</button>`}
    ${INSTALL_EVT ? `<button class="btn" data-act="install">${ic('download')} Instalar la app</button>` : `<div class="note">Para tenerla como app: en el iPhone, Safari → Compartir → <b>Añadir a pantalla de inicio</b>. En Android, Chrome → menú → <b>Instalar app</b>.</div>`}</section>`;
  h += `<section class="card"><h3>Casa</h3>${field('Nombre', `<input class="inp" id="home-n" value="${esc(S.set.home)}" data-ch="home-n">`)}
    <div class="people">${S.people.map(p => `<button class="person" data-act="person" data-id="${esc(p.id)}">${avatar(p.id, 'lg')}<span class="pt"><b>${esc(p.n)}${p.id === S.set.me ? ' <small>(tú)</small>' : ''}</b><small>${esc([p.likes && 'Le encanta: ' + p.likes, p.no && 'No le gusta: ' + p.no, p.avoid && 'Evita: ' + p.avoid].filter(Boolean).join(' · ') || 'Toca para apuntar sus gustos')}</small></span>${ic('right')}</button>`).join('')}</div>
    <button class="btn sm" data-act="person-new">${ic('plus')} Añadir persona</button>
    <div class="note">Los gustos de cada uno los usa la IA para proponer menús y platos.</div></section>`;
  h += `<section class="card"><h3>Listas</h3><div class="list">${S.lists.map(l => `<div class="li"><span class="lie">${esc(l.e)}</span><span class="lim"><b>${esc(l.n)}</b><small>${S.items.filter(i => i.l === l.id && !i.cart).length} por comprar</small></span><button class="icon-btn" data-act="list-edit" data-id="${esc(l.id)}" aria-label="Editar">${ic('edit')}</button></div>`).join('')}</div><button class="btn sm" data-act="list-new">${ic('plus')} Nueva lista</button></section>`;
  h += `<section class="card"><h3>Supermercados</h3><div class="note" style="margin-top:0">El orden de los pasillos de cada súper se usa en el modo súper para recorrerlo sin volver atrás.</div><div class="list">${S.stores.map(s => `<div class="li"><span class="lie">${esc(s.e)}</span><span class="lim"><b>${esc(s.n)}</b><small>${S.trips.filter(x => x.s === s.id).length} compras</small></span><button class="icon-btn" data-act="store-edit" data-id="${esc(s.id)}" aria-label="Editar">${ic('edit')}</button></div>`).join('')}</div><button class="btn sm" data-act="store-new">${ic('plus')} Añadir supermercado</button></section>`;
  h += `<section class="card"><h3>Despensa</h3><label class="tgl"><input type="checkbox" data-ch="auto-low" ${S.set.autoLow ? 'checked' : ''}><span></span>Añadir a la lista lo que se está acabando</label></section>`;
  h += syncSection();
  h += `<section class="card"><h3>🥗 Menús de Pulso</h3><p class="dim">${pzSrc().length ? 'Conectado: ' + pzSrc().map(s => esc(pname(s.p)) + ' → ' + esc(s.r)).join(' · ') + '.' : 'Junta la compra de la semana del menú de Pulso de cada uno.'}</p><button class="btn sm" data-act="pz-setup">${pzSrc().length ? 'Cambiar' : 'Conectar'}</button></section>`;
  h += aiSection();
  h += `<section class="card"><h3>Copia de seguridad</h3><div class="row-btns"><button class="btn" data-act="export">${ic('download')} Exportar copia</button><button class="btn" data-act="import">${ic('upload')} Importar copia</button></div><div class="note">${S.set.lastBackup ? 'Última copia exportada: ' + esc(dayLabel(S.set.lastBackup)) + '.' : 'Aún no has exportado ninguna copia.'} Con la sincronización activada tus datos ya están guardados en GitHub.</div></section>`;
  h += `<section class="card danger"><h3>Zona peligrosa</h3><button class="btn bad" data-act="wipe">${ic('trash')} Borrar los datos de este móvil</button></section>`;
  h += `<div class="foot-note">Cesta · la compra de casa, compartida.<br>Fotos de ingredientes: TheMealDB · productos: Open Food Facts · platos: Wikipedia.</div>`;
  return h;
}

/* ---------- BIENVENIDA ---------- */
function renderWelcome(){
  $('#top').classList.add('hidden'); $('#bot').classList.add('hidden');
  const inv = UI.invite;
  document.body.classList.add('full');
  const mqOf = ns => ns.map(n => { const f = findProduct(n), p = f ? f.p : {n, e: '🛒', c: 'otr'}; return `<span style="--cc:${catOf(p.c).col}"><i>${p.e}</i>${esc(p.n)}</span>`; }).join('');
  const mq1 = mqOf(['Leche', 'Pan', 'Tomates', 'Huevos', 'Aguacates', 'Café', 'Salmón', 'Plátanos', 'Pasta', 'Yogures']), mq2 = mqOf(['Fresas', 'Pizza', 'Cerveza', 'Chocolate', 'Detergente', 'Arroz', 'Manzanas', 'Queso curado', 'Helado', 'Naranjas']);
  const feat = (e, t, d) => `<li><span>${e}</span><div><b>${t}</b><small>${d}</small></div></li>`;
  let h = `<div class="welcome2"><div class="w2-hero"><div class="w2-brand"><span class="wl-logo">${ic('logo')}</span><b>Cesta</b></div>
    <h1>La compra de casa,<br><em>en pareja</em> y con cabeza.</h1><p class="lead">Lo que uno apunta, el otro lo ve al momento. La app recuerda, ordena por pasillos y hace las cuentas.</p>
    <div class="w2-mq"><div>${mq1}${mq1}</div></div><div class="w2-mq rev"><div>${mq2}${mq2}</div></div>
    <ul class="w2-f">${feat('⚡', 'Lista viva entre los dos', 'Avisos de lo que añade el otro y de quién está en el súper.')}${feat('🧭', 'Modo súper', 'El recorrido por pasillos de cada tienda y la lista repartida entre los dos.')}${feat('📈', 'Precios y presupuesto', 'Qué sube, dónde sale más barato y cómo va el mes.')}${feat('✨', 'Asistente con IA', 'Dicten, hagan una foto al ticket o pídanle el menú de la semana.')}</ul></div><div class="w2-form">`;
  if(inv && GH && S.people.length && !S.set.me){
    h += `<section class="card"><h3>¿Quién eres?</h3><div class="people">${S.people.map(p => `<button class="person" data-act="wl-iam" data-id="${esc(p.id)}">${avatar(p.id, 'lg')}<span class="pt"><b>${esc(p.n)}</b></span>${ic('right')}</button>`).join('')}</div>
      ${field('O si eres otra persona, escribe tu nombre', `<input class="inp" id="wl-new" placeholder="Tu nombre">`)}<button class="btn pri wide" data-act="wl-newme">Continuar</button></section>`;
  } else if(inv){
    h += `<section class="card"><h3>Uniéndote a la lista…</h3><p class="dim" id="wl-msg">${esc(GSTAT.msg || 'Descargando la lista compartida.')}</p>${GSTAT.st === 'error' ? `<button class="btn" data-act="wl-retry">Reintentar</button>` : '<div class="spin"></div>'}</section>`;
  } else {
    h += `<section class="card"><h3>Empezamos</h3>${field('¿Cómo te llamas?', `<input class="inp" id="wl-me" placeholder="Tu nombre" autocomplete="given-name">`)}
      ${field('¿Con quién compartes la compra? <small>(opcional)</small>', `<input class="inp" id="wl-two" placeholder="Su nombre">`)}
      <label class="tgl"><input type="checkbox" id="wl-basics" checked><span></span>Empezar con unos básicos en la despensa</label>
      <button class="btn pri wide" data-act="wl-start">Empezar</button><button class="btn wide demo-b" data-act="demo-start">👀 Verla primero con datos de ejemplo</button></section>
      <section class="card"><h3>¿Ya la usan en otro móvil?</h3><p class="dim">Pídele a la otra persona que te mande su enlace de invitación (Ajustes → Compartir) y ábrelo en este móvil, o pégalo aquí.</p>${field('Enlace de invitación', `<input class="inp" id="wl-link" placeholder="https://…#unir=…">`)}<button class="btn wide" data-act="wl-link">Unirme</button></section>`;
  }
  h += `</div></div>`;
  $('#page').className = 'pg-welcome'; $('#page').innerHTML = h;
}
