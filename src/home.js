/* ============================================================
   Cesta · inicio, análisis, presupuesto, resumen del mes, reparto en pareja y datos de ejemplo
   ============================================================ */
const monthTot = m => sum(tripsOfMonth(m), x => x.tot);
const prevMonth = mm => { const [y, mo] = mm.split('-').map(Number); return mo === 1 ? (y - 1) + '-12' : y + '-' + pad(mo - 1); };
const monthName = mm => MES[+mm.slice(5) - 1];
/* con qué comparar un mes: el anterior entero o, si el mes va por la mitad, el anterior hasta el mismo día */
function monthVs(m){
  const pm = prevMonth(m), cur = m === today().slice(0, 7), d = ymd(today())[2];
  const v = sum(tripsOfMonth(pm).filter(x => !cur || ymd(x.d)[2] <= d), x => x.tot);
  return {v, txt: cur ? `que el día ${d} de ${monthName(pm)}` : `que en ${monthName(pm)}`};
}
function monthPace(m = today().slice(0, 7)){
  const t = today(), cur = m === t.slice(0, 7), [y, mo] = m.split('-').map(Number), dim = new Date(y, mo, 0).getDate(), d = cur ? ymd(t)[2] : dim, tot = monthTot(m);
  return {tot, d, dim, cur, bud: +S.set.budget || 0, fc: cur && d >= 5 && tot > 0 ? tot / d * dim : null};
}
function ringBox(frac, inner, o = {}){
  const r = o.r || 34, sw = o.sw || 9, c = 2 * Math.PI * r, f = clamp(frac || 0, 0, 1), sz = (r + sw) * 2, m = sz / 2;
  return `<div class="ringw ${o.cls || ''}" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 ${sz} ${sz}" width="${sz}" height="${sz}" aria-hidden="true"><circle cx="${m}" cy="${m}" r="${r}" class="rt" stroke-width="${sw}"/><circle cx="${m}" cy="${m}" r="${r}" class="rv" stroke-width="${sw}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${m} ${m})"/></svg><div class="ringl">${inner}</div></div>`;
}
function budgetCard(m){
  const P = monthPace(m), mn = monthName(m);
  if(!P.bud) return `<button class="card bud none" data-act="budget"><span class="bud-e">🎯</span><span class="bud-t"><b>Pongan un presupuesto mensual</b><small>Y vean de un vistazo si van bien o se están pasando.</small></span>${ic('right')}</button>`;
  const f = P.tot / P.bud, left = P.bud - P.tot, over = left < 0;
  const note = over ? `Se han pasado <b>${fmt0(-left)}</b>` : `Quedan <b>${fmt0(left)}</b>` + (P.cur && P.dim - P.d > 0 ? ` · ${fmt0(left / Math.max(1, (P.dim - P.d + 1) / 7))} por semana` : '');
  return `<button class="card bud" data-act="budget">${ringBox(f, `<b>${Math.round(f * 100)}<i>%</i></b>`, {cls: over ? 'bad' : f > .85 ? 'warn' : 'ok', r: 30, sw: 8})}<span class="bud-t"><small>Presupuesto de ${mn}</small><b class="num">${fmt0(P.tot)} <span>de ${fmt0(P.bud)}</span></b><small class="${over ? 'bad-t' : ''}">${note}${P.fc && !over ? `<br>A este ritmo cerrarán en ≈ <b class="${P.fc > P.bud ? 'bad-t' : 'ok-t'}">${fmt0(P.fc)}</b>` : ''}</small></span></button>`;
}

/* ---------- análisis ---------- */
function priceMoves(){
  const out = [];
  for(const h of hist().values()){
    if(h.prices.length < 2) continue;
    const last = h.prices[h.prices.length - 1], same = h.prices.slice(0, -1).filter(p => p.s === last.s), ref = same[0];
    if(!ref || !ref.pu || !last.pu) continue;
    const ch = last.pu / ref.pu - 1;
    if(Math.abs(ch) >= .04 && Math.abs(ch) < 1.5) out.push({h, ch, last, ref});
  }
  return out.sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch));
}
/* compara lo que cuesta un conjunto de productos en los dos supermercados con más precios conocidos */
function storeCompare(items){
  const per = new Map();
  for(const i of items){
    const h = hist().get(sing(i.n)); if(!h) continue;
    for(const p of h.prices){ if(!storeOf(p.s)) continue; if(!per.has(p.s)) per.set(p.s, new Map()); per.get(p.s).set(h.k, p.p); }
  }
  const c = [...per.entries()].filter(([, m]) => m.size >= 3).sort((a, b) => b[1].size - a[1].size);
  if(c.length < 2) return null;
  let best = null;
  for(let i = 0; i < c.length; i++) for(let j = i + 1; j < c.length; j++){
    const A = c[i], B = c[j], common = [...A[1].keys()].filter(k => B[1].has(k)); if(common.length < 3) continue;
    const ta = sum(common, k => A[1].get(k)), tb = sum(common, k => B[1].get(k)), save = Math.abs(ta - tb);
    if(save < .3) continue;
    const r = {best: ta <= tb ? A[0] : B[0], other: ta <= tb ? B[0] : A[0], save, n: common.length, pct: save / Math.max(ta, tb)};
    if(!best || r.n > best.n || (r.n === best.n && r.save > best.save)) best = r;
  }
  return best;
}
function insights(){
  const out = [], pend = pending(), T = S.trips;
  const basket = pend.length >= 4 ? pend : [...hist().values()].filter(h => h.dates.length >= 2);
  let sc = storeCompare(basket), mine = pend.length >= 4;
  if(!sc && mine){ sc = storeCompare([...hist().values()].filter(h => h.dates.length >= 2)); mine = false; }
  if(sc) out.push({e: '💡', cls: 'good', t: `Más barato en ${esc(storeName(sc.best))}`, d: `${mine ? 'Esta lista' : 'Su cesta habitual'} sale ≈ <b>${fmt(sc.save)}</b> menos que en ${esc(storeName(sc.other))} (${sc.n} productos comparados).`});
  const P = monthPace();
  if(P.bud && P.fc) out.push(P.fc > P.bud * 1.03 ? {e: '⚠️', cls: 'bad', t: 'Van por encima del presupuesto', d: `A este ritmo cerrarán ${monthName(today().slice(0, 7))} en ≈ <b>${fmt0(P.fc)}</b> (${fmt0(P.fc - P.bud)} de más).`} : {e: '✅', cls: 'good', t: 'Van bien de presupuesto', d: `A este ritmo cerrarán el mes en ≈ <b>${fmt0(P.fc)}</b> de ${fmt0(P.bud)}.`});
  for(const pm of priceMoves().slice(0, 3)) out.push({e: pm.h.e || '🏷️', cls: pm.ch > 0 ? 'bad' : 'good', k: pm.h.k, t: `${esc(pm.h.n)} ${pm.ch > 0 ? 'sube' : 'baja'} un ${Math.round(Math.abs(pm.ch) * 100)} %`, d: `De ${fmt(pm.ref.pu)} a <b>${fmt(pm.last.pu)}</b> en ${esc(storeName(pm.last.s))}.`});
  if(T.length >= 4){
    const dw = Array(7).fill(0); for(const x of T) dw[toDate(x.d).getDay()]++;
    const top = dw.indexOf(Math.max(...dw));
    if(dw[top] / T.length >= .4) out.push({e: '🗓️', t: `Suelen comprar los ${DOW[top]}${/s$/.test(DOW[top]) ? '' : 's'}`, d: `${dw[top]} de sus ${T.length} compras han sido ese día.`});
    const wt = T.filter(x => x.tot > 0);
    if(wt.length >= 3){ const mx = wt.reduce((a, b) => b.tot > a.tot ? b : a); out.push({e: '🧾', t: `Ticket medio: ${fmt(sum(wt, x => x.tot) / wt.length)}`, d: `El más alto fue de <b>${fmt(mx.tot)}</b> en ${esc(storeName(mx.s))} (${shortDate(mx.d)}).`}); }
  }
  return out;
}
function activity(n = 7){
  const ev = [];
  for(const i of S.items){
    if(i.by && i.at) ev.push({t: i.at, who: i.by, k: 'add', n: i.n, e: i.e});
    if(i.cart) ev.push({t: i.cart, who: i.cby || i.by, k: 'cart', n: i.n, e: i.e});
  }
  for(const x of S.trips) ev.push({t: x.t || +toDate(x.d), who: x.by || x.pay, k: 'trip', x});
  ev.sort((a, b) => b.t - a.t);
  const out = [];
  for(const e of ev){
    const p = out[out.length - 1];
    if(p && p.k === e.k && e.k !== 'trip' && p.who === e.who && p.t0 - e.t < 20 * 60e3){ p.ns.push(e.n); p.t0 = e.t; continue; }
    out.push(Object.assign({ns: [e.n], t0: e.t}, e));
    if(out.length > n) break;
  }
  return out.slice(0, n).map(e => {
    const names = e.ns.slice(0, 3).map(x => `<b>${esc(x)}</b>`).join(', ') + (e.ns.length > 3 ? ` y ${e.ns.length - 3} más` : '');
    const txt = e.k === 'trip' ? `hizo la compra en <b>${esc(storeName(e.x.s))}</b>${e.x.tot ? ' · ' + fmt(e.x.tot) : ''}` : e.k === 'cart' ? `echó al carro ${names}` : `añadió ${names}`;
    return `<div class="act">${avatar(e.who)}<span><b>${esc(pname(e.who))}</b> ${txt}</span><small>${ago(e.t)}</small></div>`;
  }).join('');
}

/* ---------- INICIO ---------- */
function pgInicio(){
  const t = today(), d = toDate(t), hr = new Date().getHours(), mine = me(), m = t.slice(0, 7);
  const pend = pending(), cart = inCart(), all = pend.length + cart.length, st = defStore();
  const est = estimate(pend, st), urg = pend.filter(i => i.urg).length;
  const hi = hr < 6 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches';
  let h = `<div class="hi"><small>${cap1(DOW[d.getDay()])}, ${d.getDate()} de ${MES[d.getMonth()]}</small><h1>${hi}${mine ? ', ' + esc(mine.n) : ''} <span>👋</span></h1></div>`;
  const shop = shoppingNow().filter(p => p.id !== S.set.me);
  if(shop.length) h += `<div class="pres">🛒 <span><b>${esc(shop.map(p => p.n).join(' y '))}</b> ${shop.length > 1 ? 'están' : 'está'} en ${esc(storeName(S.pres[shop[0].id].s))} ahora mismo.</span></div>`;
  const bub = [...pend].sort((a, b) => (b.urg - a.urg) || (b.at - a.at));
  h += `<section class="hero2">
    ${ringBox(all ? cart.length / all : 0, `<b>${pend.length}</b><small>por comprar</small>`, {r: 48, sw: 10, cls: 'amber'})}
    <div class="h2-r"><div class="h2-k">${esc(curList().e)} ${esc(curList().n)}</div>
      <div class="h2-t">${pend.length ? (est.known ? `≈ <b>${fmt(est.tot)}</b>` : `${pend.length} ${pend.length === 1 ? 'producto' : 'productos'}`) : (cart.length ? '¡Todo en el carro!' : 'Lista vacía ✨')}</div>
      <div class="h2-s">${pend.length ? [est.known ? `según sus precios en ${esc(storeName(st))}` : '', urg ? `🔥 ${urg} urgente${urg > 1 ? 's' : ''}` : '', cart.length ? `${cart.length} ya en el carro` : ''].filter(Boolean).join(' · ') || 'Guarden los tickets para ver cuánto costará' : 'Añadan lo que haga falta desde aquí mismo.'}</div>
      <div class="h2-b">${pend.length ? `<a class="btn pri" href="#super">${ic('play')} Modo súper</a>` : ''}<a class="btn glass" href="#lista">${ic('cart')} ${pend.length ? 'Ver lista' : 'Abrir lista'}</a></div></div>
    ${bub.length ? `<div class="bubs">${bub.slice(0, 10).map(i => `<span title="${esc(i.n)}" class="${i.urg ? 'urg' : ''}">${esc(i.e)}</span>`).join('')}${bub.length > 10 ? `<span class="more">+${bub.length - 10}</span>` : ''}</div>` : ''}
  </section>`;
  h += `<div class="addbar home"><div class="addq">${ic('search')}<input id="add-q" type="search" placeholder="¿Qué hace falta?" autocomplete="off" autocorrect="off" enterkeyhint="done" data-in="add-q" aria-label="Añadir a la lista"><button class="mic" data-act="scan" aria-label="Escanear código de barras">${ic('scan')}</button><button class="mic" data-act="voice" aria-label="Dictar">${ic('mic')}</button></div><button class="ai-btn" data-act="ai-open" aria-label="Asistente con IA">${ic('spark')}</button></div><div id="add-sug" class="add-sug"></div>`;
  // resumen del mes (los primeros días se ofrece el del mes anterior)
  const sm = ymd(t)[2] >= 20 && tripsOfMonth(m).length >= 4 ? m : tripsOfMonth(prevMonth(m)).length >= 2 ? prevMonth(m) : (tripsOfMonth(m).length >= 2 ? m : null);
  // columna A
  const w = monday(t), di = diffD(w, t), M = S.menu[w] || {}, miss = menuMissing(w);
  const slotB = (k, lbl, e) => { const x = M[di + k]; return `<button class="tm-s ${x && x.n ? 'set' : ''}" data-act="home-slot" data-s="${di + k}"><small>${e} ${lbl}</small>${x && x.n ? `${dishPic(x)}<b>${esc(x.n)}</b>` : `<span class="tm-e dim">＋</span><b class="dim">Sin planear</b>`}</button>`; };
  let A = `<section class="card tm"><div class="card-h"><h3>Hoy se come</h3><a class="lnk" href="#menu">Ver semana</a></div><div class="tm-g">${slotB('co', 'Comida', '☀️')}${slotB('ce', 'Cena', '🌙')}</div>
    ${miss.length ? `<button class="banner-btn in" data-act="menu-to-list" data-w="${w}">🧺 <span>Faltan <b>${miss.length} ingredientes</b> del menú de la semana</span><span class="go">Añadir ${ic('right')}</span></button>` : ''}
    ${pzCard(true)}
    ${aiOn() ? `<div class="row-btns"><button class="btn sm ai-b" data-act="ai-cook">${ic('spark')} ¿Qué cocinamos hoy?</button>${menuDishes(w).length < 6 ? `<button class="btn sm" data-act="ai-menu">${ic('spark')} Planificar la semana</button>` : ''}</div>` : ''}</section>`;
  const ins = insights();
  if(ins.length) A += `<div class="sec-h"><h2>Para ahorrar y decidir</h2></div><div class="ins">${ins.map(x => `<${x.k ? `button data-act="prod" data-k="${esc(x.k)}"` : 'div'} class="in-c ${x.cls || ''}"><span class="in-e">${esc(x.e)}</span><b>${x.t}</b><p>${x.d}</p></${x.k ? 'button' : 'div'}>`).join('')}</div>`;
  const due = dueSuggestions(8);
  if(due.length) A += sec('Suele tocar ya', `<button class="lnk" data-act="due-all">Añadir todo</button>`) + `<div class="tiles sug">${due.map(x => ptile(x.h, {sub: `cada ~${x.every} d · ${daysAgoTxt(x.since)}`})).join('')}</div>`;
  // columna B
  let B = budgetCard(m);
  if(sm) B += `<button class="story-btn" data-act="story" data-m="${sm}"><span>✨</span><b>Su ${monthName(sm)} en la cesta</b><small>El resumen del mes, en 30 segundos</small>${ic('right')}</button>`;
  if(aiOn() && !S.demo){ const oc = lsGet(OF_K, null), fresh = oc && Date.now() - oc.at < 6 * 864e5; B += `<button class="banner-btn offers-b" data-act="${fresh ? 'offers-last' : 'offers'}">🏷️ <span><b>Ofertas de la semana</b> ${fresh ? `· ${((oc.o || {}).ofertas || []).length} encontradas ${ago(oc.at)}` : 'en sus supermercados, buscadas en la web por la IA'}</span><span class="go">${fresh ? 'Ver' : 'Buscar'} ${ic('right')}</span></button>`; }
  const P = S.pantry, low = P.filter(p => p.st !== 'ok'), soon = P.filter(p => p.exp && diffD(t, p.exp) <= 3), lowMiss = low.filter(p => !S.items.some(i => !i.cart && sameName(i.n, p.n)));
  if(P.length) B += `<section class="card"><div class="card-h"><h3>Despensa</h3><a class="lnk" href="#casa">Abrir</a></div>
    <div class="pst-mini"><span><i style="background:${PST.ok.col}"></i><b>${P.length - low.length}</b> hay</span><span><i style="background:${PST.low.col}"></i><b>${P.filter(p => p.st === 'low').length}</b> queda poco</span><span><i style="background:${PST.out.col}"></i><b>${P.filter(p => p.st === 'out').length}</b> se acabó</span></div>
    ${low.length ? `<div class="pchips">${low.slice(0, 8).map(p => `<span class="${p.st}">${esc(p.e)} ${esc(p.n)}</span>`).join('')}</div>` : '<p class="dim" style="margin:8px 0 0">Todo en orden. 👌</p>'}
    ${soon.length ? `<p class="exp">⏳ ${soon.map(p => `<b>${esc(p.n)}</b> ${diffD(t, p.exp) < 0 ? 'caducó' : diffD(t, p.exp) === 0 ? 'caduca hoy' : 'caduca en ' + diffD(t, p.exp) + ' d'}`).join(' · ')}</p>` : ''}
    ${lowMiss.length ? `<button class="btn sm" data-act="pan-all">${ic('cart')} Añadir ${lowMiss.length} a la lista</button>` : ''}</section>`;
  const act = activity();
  if(act) B += `<section class="card"><div class="card-h"><h3>En casa</h3><small class="dim">lo último</small></div><div class="acts">${act}</div></section>`;
  if(!S.demo && S.trips.length < 2) B += `<button class="banner-btn" data-act="demo-start">👀 <span><b>¿Cómo se verá con unas semanas de uso?</b> Ábranla con datos de ejemplo; lo suyo queda guardado</span><span class="go">Ver ${ic('right')}</span></button>`;
  h += `<div class="hgrid"><div class="hcol">${A}</div><div class="hcol">${B}</div></div>`;
  return h;
}

/* ---------- presupuesto ---------- */
function budgetSheet(){
  const ms = []; let mm = prevMonth(today().slice(0, 7)); for(let i = 0; i < 3; i++){ const v = monthTot(mm); if(v > 0) ms.push(v); mm = prevMonth(mm); }
  const avg = ms.length ? sum(ms) / ms.length : 0;
  openSheet({title: '🎯 Presupuesto mensual', body: `<p class="lead-s">¿Cuánto quieren gastar al mes en la compra de casa?</p><div class="money"><input id="bud-v" inputmode="decimal" value="${S.set.budget ? numTxt(S.set.budget) : ''}" placeholder="0"><span>€</span></div>
    ${avg ? `<div class="note">En los últimos meses han gastado <b>${fmt0(avg)}</b> de media. <button class="lnk" data-act="bud-sug" data-v="${Math.round(avg / 10) * 10}">Usar ${fmt0(Math.round(avg / 10) * 10)}</button> · <button class="lnk" data-act="bud-sug" data-v="${Math.round(avg * .9 / 10) * 10}">Apretar un 10 %</button></div>` : '<div class="note">Cuando tengan un par de meses de compras guardadas, aquí verán su media para ajustar.</div>'}`,
    foot: `${S.set.budget ? '<button class="btn ghost" data-act="bud-del">Quitar</button>' : ''}<span class="sp"></span><button class="btn pri" data-act="bud-save">Guardar</button>`});
}

/* ---------- ficha de producto ---------- */
function sparkline(ps){
  const W = 320, H = 96, pad = 14, v = ps.map(p => p.pu), mn = Math.min(...v), mx = Math.max(...v), span = mx - mn || 1;
  const X = k => ps.length === 1 ? W / 2 : pad + k * (W - 2 * pad) / (ps.length - 1), Y = x => H - pad - (x - mn) / span * (H - 2 * pad - 8);
  const pts = ps.map((p, k) => `${X(k).toFixed(1)},${Y(p.pu).toFixed(1)}`);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del precio"><polygon points="${pad},${H - 4} ${pts.join(' ')} ${W - pad},${H - 4}" class="sa"/><polyline points="${pts.join(' ')}" class="sl"/>${ps.map((p, k) => `<circle cx="${X(k).toFixed(1)}" cy="${Y(p.pu).toFixed(1)}" r="${k === ps.length - 1 ? 4.5 : 3}" class="${k === ps.length - 1 ? 'last' : ''}"><title>${shortDate(p.d)} · ${esc(storeName(p.s))} · ${fmt(p.pu)}</title></circle>`).join('')}<text x="${pad}" y="11" class="l">máx ${fmt(mx)}</text><text x="${W - pad}" y="11" class="l r">mín ${fmt(mn)}</text></svg>`;
}
function prodSheet(k){
  const h = hist().get(k); if(!h) return;
  const gaps = []; for(let i = 1; i < h.dates.length; i++) gaps.push(diffD(h.dates[i - 1], h.dates[i]));
  const lastD = h.dates[h.dates.length - 1] || '', lp = h.prices[h.prices.length - 1];
  const byS = new Map(); for(const p of h.prices){ const a = byS.get(p.s) || {s: p.s, n: 0, last: p, min: p.pu}; a.n++; a.last = p; a.min = Math.min(a.min, p.pu); byS.set(p.s, a); }
  const stores = [...byS.values()].filter(a => storeOf(a.s)).sort((a, b) => a.last.pu - b.last.pu);
  const onList = S.items.some(i => !i.cart && sameName(i.n, h.n)), inPan = S.pantry.some(p => sameName(p.n, h.n));
  UI.prod = h;
  openSheet({title: `${esc(h.e || catOf(h.c).e)} ${esc(h.n)}`, body: `
    <div class="kpis"><div><b>${h.dates.length}</b><small>compras</small></div><div><b>${gaps.length ? '~' + Math.round(median(gaps)) + ' d' : '—'}</b><small>cada</small></div><div><b>${lastD ? daysAgoTxt(diffD(lastD, today())) : '—'}</b><small>última vez</small></div><div><b>${lp ? fmt(lp.pu) : '—'}</b><small>último precio</small></div></div>
    ${h.prices.length >= 2 ? `<h4 class="sub-h">Precio en el tiempo</h4><div class="card flat">${sparkline(h.prices.slice(-14))}</div>` : (h.prices.length ? '' : '<div class="note">Aún no hay precios de este producto. Al terminar una compra, lean el ticket con la IA y se apuntan solos.</div>')}
    ${stores.length ? `<h4 class="sub-h">Por supermercado</h4><div class="list compact">${stores.map((a, i) => `<div class="li"><span class="lie">${esc(storeEmoji(a.s))}</span><span class="lim"><b>${esc(storeName(a.s))}${i === 0 && stores.length > 1 ? ' <span class="tag good">más barato</span>' : ''}</b><small>${a.n} ${a.n === 1 ? 'vez' : 'veces'} · última ${shortDate(a.last.d)}</small></span><span class="liv">${fmt(a.last.pu)}</span></div>`).join('')}</div>` : ''}`,
    foot: `<button class="btn ghost" data-act="prod-pan" ${inPan ? 'disabled' : ''}>🏠</button><button class="btn ghost" data-act="px-open" data-n="${esc(h.n)}" data-e="${esc(h.e || '')}" data-c="${esc(h.c || '')}">💶 Apuntar precio</button><span class="sp"></span><button class="btn pri" data-act="prod-add" ${onList ? 'disabled' : ''}>${ic('cart')} ${onList ? 'Ya en la lista' : 'A la lista'}</button>`});
}
function donutCard(rows){
  const tot = sum(rows, r => r.v) || 1, R = 54, c = 2 * Math.PI * R; let off = 0;
  const segs = rows.map(r => { const f = r.v / tot, s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${r.col}" stroke-width="22" stroke-dasharray="${Math.max(0, c * f - 1.5).toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-c * off).toFixed(1)}" transform="rotate(-90 70 70)"><title>${esc(r.n)}: ${fmt(r.v)}</title></circle>`; off += f; return s; }).join('');
  return `<div class="card donut"><svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="Gasto por pasillo">${segs}<text x="70" y="66" class="dt">${fmt0(tot)}</text><text x="70" y="84" class="dl">con ticket</text></svg><div class="dleg">${rows.slice(0, 6).map(r => `<div><i style="background:${r.col}"></i><span>${r.e} ${esc(r.n)}</span><b>${Math.round(r.v / tot * 100)} %</b></div>`).join('')}</div></div>`;
}

/* ---------- resumen del mes (historias) ---------- */
function storySlides(m){
  const T = tripsOfMonth(m); if(!T.length) return [];
  const [y, mo] = m.split('-').map(Number), name = cap1(MES[mo - 1]), wt = T.filter(x => x.tot > 0), tot = sum(wt, x => x.tot), vs = monthVs(m), prev = vs.v;
  const sl = [];
  sl.push({bg: 'navy', html: `<small class="k">${name} ${y}</small><div class="st-e">🧺</div><h2>Su mes en la cesta</h2><div class="st-big">${fmt(tot)}</div><p>en <b>${T.length} ${T.length === 1 ? 'compra' : 'compras'}</b>${wt.length ? ` · ${fmt(tot / wt.length)} de media` : ''}</p>${prev > 0 && tot > 0 ? `<p class="pill ${tot > prev ? 'up' : 'dn'}">${tot > prev ? '▲' : '▼'} ${fmt0(Math.abs(tot - prev))} ${tot > prev ? 'más' : 'menos'} ${vs.txt}</p>` : ''}`});
  const cnt = new Map(); for(const x of T) for(const i of x.it){ const k = sing(i.n), a = cnt.get(k) || {n: i.n, e: i.e, c: 0, p: 0}; a.c++; a.p += i.p || 0; cnt.set(k, a); }
  const top = [...cnt.values()].sort((a, b) => b.c - a.c || b.p - a.p).slice(0, 5);
  if(top.length >= 3) sl.push({bg: 'amber', html: `<small class="k">Lo que nunca falta</small><div class="st-row">${top.slice(0, 3).map((a, i) => `<span style="--d:${i}">${esc(a.e || '🛒')}</span>`).join('')}</div><h2>${esc(top[0].n)} se lleva el oro</h2><ol class="st-list">${top.map(a => `<li><span>${esc(a.e || '')} ${esc(a.n)}</span><b>${a.c}×</b></li>`).join('')}</ol>`});
  const bs = new Map(); for(const x of T){ const a = bs.get(x.s) || {s: x.s, n: 0, v: 0}; a.n++; a.v += x.tot || 0; bs.set(x.s, a); }
  const st = [...bs.values()].sort((a, b) => b.n - a.n || b.v - a.v);
  sl.push({bg: 'green', html: `<small class="k">Su súper del mes</small><div class="st-e">${esc(storeEmoji(st[0].s))}</div><h2>${esc(storeName(st[0].s))}</h2><p><b>${st[0].n} de ${T.length}</b> compras${tot > 0 && st[0].v > 0 ? ` · el <b>${Math.round(st[0].v / tot * 100)} %</b> del gasto` : ''}</p>${st.length > 1 ? `<div class="st-bars2">${st.slice(0, 4).map(a => `<div><span>${esc(storeName(a.s))}</span><i style="width:${clamp(a.n / st[0].n * 100, 6, 100)}%"></i><b>${a.n}</b></div>`).join('')}</div>` : ''}`});
  const bc = new Map(); let priced = 0; for(const x of T) for(const i of x.it){ const c = CAT_MAP[i.c] ? i.c : 'otr', a = bc.get(c) || {c, v: 0, n: 0}; a.v += i.p || 0; a.n++; if(i.p) priced++; bc.set(c, a); }
  const useP = priced >= 5, cats = [...bc.values()].sort((a, b) => useP ? b.v - a.v : b.n - a.n), ct = sum(cats, a => useP ? a.v : a.n) || 1;
  if(cats.length >= 2) sl.push({bg: 'purple', html: `<small class="k">Pasillo estrella</small><div class="st-e">${catOf(cats[0].c).e}</div><h2>${esc(catOf(cats[0].c).n)}</h2><div class="st-big sm">${Math.round((useP ? cats[0].v : cats[0].n) / ct * 100)} %</div><p>${useP ? 'de lo gastado según los tickets' : 'de los productos comprados'}</p><div class="st-chips">${cats.slice(1, 4).map(a => `<span>${catOf(a.c).e} ${Math.round((useP ? a.v : a.n) / ct * 100)} %</span>`).join('')}</div>`});
  if(S.people.length > 1){
    const pp = S.people.map(p => ({p, paid: sum(wt.filter(x => (x.pay || x.by) === p.id), x => x.tot), went: T.filter(x => x.by === p.id).length})).sort((a, b) => b.went - a.went || b.paid - a.paid);
    if(pp[0].went || pp[0].paid) sl.push({bg: 'navy', html: `<small class="k">Quién ha tirado del carro</small><div class="st-ppl">${pp.map(a => `<div><span class="av xl" style="--c:${a.p.col}">${esc(pinit(a.p.id))}</span><b>${esc(a.p.n)}</b><small>${a.went} ${a.went === 1 ? 'compra' : 'compras'} · pagó ${fmt0(a.paid)}</small></div>`).join('')}</div><h2>${pp[0].went > (pp[1] || {}).went ? `${esc(pp[0].p.n)} fue más veces al súper` : 'Reparto perfecto'}</h2>${pp.length === 2 && tot > 0 && Math.abs(pp[0].paid - pp[1].paid) >= 1 ? `<p class="pill">Para quedar a medias: ${esc((pp[0].paid < pp[1].paid ? pp[0] : pp[1]).p.n)} pone ${fmt(Math.abs(pp[0].paid - pp[1].paid) / 2)}</p>` : ''}`});
  }
  const mv = priceMoves().filter(x => x.last.d.slice(0, 7) === m), up = mv.find(x => x.ch > 0), dn = mv.find(x => x.ch < 0), big = wt.length ? wt.reduce((a, b) => b.tot > a.tot ? b : a) : null;
  const cur = [up && `<li><span>📈 ${esc(up.h.n)}</span><b>+${Math.round(up.ch * 100)} %</b></li>`, dn && `<li><span>📉 ${esc(dn.h.n)}</span><b>−${Math.round(-dn.ch * 100)} %</b></li>`, big && `<li><span>🧾 Compra más grande · ${esc(storeName(big.s))}</span><b>${fmt0(big.tot)}</b></li>`, `<li><span>🛍️ Productos distintos</span><b>${cnt.size}</b></li>`].filter(Boolean);
  if(cur.length >= 2) sl.push({bg: 'teal', html: `<small class="k">Datos curiosos</small><div class="st-e">🔎</div><h2>Lo que dicen sus tickets</h2><ul class="st-list">${cur.join('')}</ul>`});
  const P = monthPace(m), isCur = m === today().slice(0, 7);
  sl.push({bg: 'amber', html: `<small class="k">${isCur ? 'Lo que queda de mes' : 'Y ahora'}</small><div class="st-e">${P.bud ? (P.tot <= P.bud ? '🏆' : '🎯') : '🎯'}</div><h2>${P.bud ? (P.tot <= P.bud ? (isCur ? 'Van dentro del presupuesto' : '¡Presupuesto cumplido!') : `Se pasaron ${fmt0(P.tot - P.bud)}`) : 'Pónganse un objetivo'}</h2><p>${P.bud ? `${fmt0(P.tot)} de ${fmt0(P.bud)}${P.fc ? ` · a este ritmo, ≈ ${fmt0(P.fc)}` : ''}` : 'Con un presupuesto mensual, la app les avisa si se están pasando.'}</p><div class="st-btns"><button class="btn glass" data-act="story-budget">🎯 ${P.bud ? 'Cambiar presupuesto' : 'Poner presupuesto'}</button><button class="btn pri" data-act="story-close">Listo</button></div>`});
  return sl;
}
function openStory(m){
  const sl = storySlides(m); if(!sl.length) return toast('Ese mes no tiene compras guardadas.');
  UI.story = {sl, i: 0};
  if(!$('#story')){ const el = document.createElement('div'); el.id = 'story'; document.body.appendChild(el); }
  document.body.classList.add('noscroll'); paintStory();
}
function paintStory(){
  const st = UI.story, el = $('#story'); if(!st || !el) return;
  const s = st.sl[st.i];
  el.className = 'on ' + s.bg;
  el.innerHTML = `<div class="st-top"><div class="st-prog">${st.sl.map((_, k) => `<i class="${k < st.i ? 'done' : k === st.i ? 'cur' : ''}"></i>`).join('')}</div><button class="st-x" data-act="story-close" aria-label="Cerrar">${ic('x')}</button></div><button class="st-nav l" data-act="story-prev" aria-label="Anterior"></button><button class="st-nav r" data-act="story-next" aria-label="Siguiente"></button><div class="st-body">${s.html}</div><div class="st-hint">${st.i < st.sl.length - 1 ? 'Toca para seguir →' : ''}</div>`;
}
function closeStory(){ UI.story = null; const el = $('#story'); if(el){ el.className = ''; el.innerHTML = ''; } if(!sheetOpen()) document.body.classList.remove('noscroll'); }
document.addEventListener('keydown', e => { if(!UI.story) return; if(e.key === 'Escape') closeStory(); else if(e.key === 'ArrowRight' || e.key === ' ') ACT['story-next'](); else if(e.key === 'ArrowLeft') ACT['story-prev'](); });

/* ---------- celebrar una compra ---------- */
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#f2a93b', '#5f84d1', '#2e9e5b', '#c75b8e', '#159a9a', '#ffffff', '#d4544d'];
  for(let i = 0; i < 80; i++){ const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % cols.length]};width:${6 + Math.random() * 6}px;height:${9 + Math.random() * 9}px;animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.4}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--x:${Math.round(Math.random() * 120 - 60)}px`; c.appendChild(s); }
  document.body.appendChild(c); setTimeout(() => c.remove(), 3600);
}
function tripDone(trip){
  const others0 = S.trips.filter(x => x !== trip && x.tot > 0 && x.s === trip.s), avg = others0.length >= 2 ? sum(others0, x => x.tot) / others0.length : null;
  const P = monthPace(), refill = trip.it.filter(x => S.pantry.some(p => sameName(p.n, x.n))).length, left = pending().length;
  confetti();
  openSheet({title: '¡Compra hecha! 🎉', cls: 'done-sh', body: `<div class="done"><div class="done-e">${esc(storeEmoji(trip.s))}</div><div class="done-t">${trip.tot ? fmt(trip.tot) : trip.it.length + ' productos'}</div><p>${esc(storeName(trip.s))} · ${trip.it.length} ${trip.it.length === 1 ? 'producto' : 'productos'}${trip.tk ? ' · precios del ticket guardados' : ''}</p>
    <div class="kpis">${avg && trip.tot ? `<div><b class="${trip.tot > avg ? 'bad-t' : 'ok-t'}">${trip.tot > avg ? '+' : '−'}${fmt0(Math.abs(trip.tot - avg))}</b><small>vs su media aquí</small></div>` : ''}${P.bud ? `<div><b>${Math.round(P.tot / P.bud * 100)} %</b><small>del presupuesto</small></div>` : `<div><b>${fmt0(P.tot)}</b><small>este mes</small></div>`}${refill ? `<div><b>${refill}</b><small>básicos repuestos</small></div>` : ''}<div><b>${left}</b><small>quedan en lista</small></div></div></div>`,
    foot: `<button class="btn pri wide" data-act="sheet-close">Genial</button>`});
}

/* ---------- repartir la lista entre los dos en el súper ---------- */
function splitList(){
  const o = others()[0]; if(!o) return;
  const groups = groupByCat(pending(), UI.superStore || defStore()), total = sum(groups, g => g[1].length);
  let acc = 0, cut = 0, best = Infinity;
  groups.forEach((g, i) => { acc += g[1].length; const df = Math.abs(acc - total / 2); if(df < best){ best = df; cut = i; } });
  groups.forEach((g, i) => g[1].forEach(it => { it.as = i <= cut ? S.set.me : o.id; }));
  UI.mine = 'me'; commit({fast: true});
  toast(`👥 Repartida por pasillos entre ${esc(o.n)} y tú.`, () => { S.items.forEach(i => { delete i.as; }); });
}

/* ---------- datos de ejemplo ---------- */
function makeDemo(){
  let seed = 20261; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const D = blank(), t = today(), now = Date.now(), r2 = v => Math.round(v * 100) / 100;
  D.demo = true; D.set.guide = true; D.set.home = 'Casa de ejemplo'; D.set.budget = 420; D.set.hintLong = true;
  D.people = [{id: 'p1', n: 'Alex', col: PALETTE[0], likes: 'pasta, pollo al curry', no: 'coliflor', avoid: ''}, {id: 'p2', n: 'Sam', col: PALETTE[1], likes: 'salmón, aguacate', no: 'champiñones', avoid: 'lactosa'}];
  D.set.me = 'p1';
  const mer = 's0', lid = 's1', dia = 's3', fru = 's6', SF = {s0: 1, s1: .93, s3: 1.05, s6: .96};
  const prod = n => { const f = findProduct(n); return f ? f.p : {n, e: '🛍️', c: 'otr'}; };
  // nombre, precio, cantidad, unidad, cada cuántos días, cambio de precio en 10 semanas
  const P = [['Leche', 5.34, 6, 'L', 9, .04], ['Huevos', 2.6, 1, 'docena', 8, .12], ['Pan', .95, 1, '', 3, 0], ['Pechuga de pollo', 6.9, 1, 'kg', 7, .13], ['Plátanos', 1.75, 1, 'kg', 5, 0], ['Tomates', 2.2, 1, 'kg', 6, -.07], ['Yogures', 2.15, 1, 'pack', 7, 0], ['Aceite de oliva', 8.9, 1, 'L', 30, -.14], ['Arroz', 1.35, 1, 'kg', 21, 0], ['Pasta', 1.1, 1, 'paquete', 12, .05], ['Café', 3.4, 1, 'paquete', 16, .09], ['Salmón', 7.8, .5, 'kg', 10, .04], ['Manzanas', 2.3, 1, 'kg', 8, 0], ['Patatas', 1.9, 2, 'kg', 12, 0], ['Cebollas', 1.4, 1, 'kg', 14, 0], ['Queso en lonchas', 2.3, 1, 'paquete', 10, 0], ['Jamón cocido', 2.1, 1, 'paquete', 9, 0], ['Papel higiénico', 4.5, 1, 'paquete', 24, 0], ['Detergente', 6.2, 1, '', 35, 0], ['Cerveza', 4.8, 1, 'pack', 11, 0], ['Chocolate', 1.65, 1, '', 9, .1], ['Aguacates', 2.4, 2, 'ud', 7, -.05], ['Carne picada', 5.2, .5, 'kg', 13, .06], ['Lentejas', 1.2, 1, 'bote', 20, 0], ['Galletas', 1.5, 1, 'paquete', 10, 0]];
  const last = {};
  for(let day = 70; day >= 1; day--){
    const d = addD(t, -day), dow = toDate(d).getDay();
    let s = null;
    if(dow === 6) s = Math.floor(day / 7) % 3 === 0 ? lid : mer; else if(dow === 3 && rnd() < .8) s = rnd() < .5 ? dia : fru; else if(dow === 1 && rnd() < .2) s = dia;
    if(!s) continue;
    const big = dow === 6, it = [];
    for(const [n, base, q, u, every, tr] of P){
      const p = prod(n), since = last[n] == null ? 99 : last[n] - day;
      if(since < every * (big ? .8 : .6)) continue;
      if(!big && rnd() < .35) continue;
      if(s === fru && !['fru', 'pan', 'pes'].includes(p.c)) continue;
      const price = r2(base * SF[s] * (1 + tr * (70 - day) / 70) * (1 + (rnd() - .5) * .02));
      it.push({n: p.n, e: p.e, c: p.c, q, u, p: price, pu: r2(price / q)}); last[n] = day;
    }
    if(it.length < 2) continue;
    D.trips.push({id: 'd' + day, d, t: +toDate(d) + (big ? 0 : 7 * 3600e3), s, tot: r2(sum(it, x => x.p) + (big ? 5 + rnd() * 12 : rnd() * 2)), pay: rnd() < .55 ? 'p1' : 'p2', by: rnd() < .5 ? 'p1' : 'p2', l: 'main', it, tk: 1});
  }
  const add = (n, by, mins, o = {}) => { const p = prod(n); D.items.push(Object.assign({id: 'di' + D.items.length, l: 'main', n: p.n, e: p.e, c: p.c, q: null, u: '', nt: '', urg: false, by, at: now - mins * 60e3, cart: 0, guess: 0}, o)); };
  add('Café', 'p2', 9, {urg: true}); add('Chocolate', 'p2', 10, {nt: '85 %'}); add('Leche', 'p2', 12, {q: 6, u: 'L', nt: 'sin lactosa'}); add('Aguacates', 'p2', 13, {q: 3, u: 'ud'});
  add('Pan', 'p1', 42); add('Huevos', 'p1', 95); add('Pechuga de pollo', 'p1', 96, {q: 1, u: 'kg'}); add('Queso rallado', 'p1', 97); add('Salmón', 'p1', 98, {q: 2, u: 'ud', nt: 'lomos'});
  add('Tomates', 'p1', 300); add('Yogures', 'p2', 620); add('Papel higiénico', 'p2', 1400);
  const pan = (n, st = 'ok', exp = '') => { const p = prod(n); D.pantry.push({id: 'dp' + D.pantry.length, n: p.n, e: p.e, c: p.c, st, at: now, auto: true, exp}); };
  ['Leche', 'Huevos', 'Pan', 'Arroz', 'Pasta', 'Sal', 'Tomate frito', 'Lentejas', 'Azúcar', 'Papel de cocina', 'Lavavajillas', 'Bolsas de basura', 'Gel de ducha', 'Pasta de dientes', 'Mantequilla'].forEach(n => pan(n));
  pan('Yogures', 'ok', addD(t, 2)); pan('Aceite de oliva', 'low'); pan('Detergente', 'low'); pan('Papel higiénico', 'low'); pan('Café', 'out');
  const ing = (...xs) => xs.map(([n, q, u]) => { const p = prod(n); return {n: p.n, q: q || null, u: u || '', e: p.e, c: p.c}; });
  const R = [['Pollo al curry con arroz', '🍛', ing(['Pechuga de pollo', 500, 'g'], ['Arroz', 200, 'g'], ['Cebollas', 1], ['Nata para cocinar', 1], ['Especias'])],
    ['Salmón al horno con patatas', '🍣', ing(['Salmón', 2, 'ud'], ['Patatas', 500, 'g'], ['Limones', 1])],
    ['Lentejas estofadas', '🍲', ing(['Lentejas', 1, 'bote'], ['Zanahorias', 2], ['Cebollas', 1], ['Chorizo', 1])],
    ['Pasta con tomate y queso', '🍝', ing(['Pasta', 250, 'g'], ['Tomate frito', 1], ['Queso rallado', 1])],
    ['Tortilla de patatas', '🍳', ing(['Huevos', 6], ['Patatas', 600, 'g'], ['Cebollas', 1])],
    ['Tostadas de aguacate y huevo', '🥑', ing(['Pan', 1], ['Aguacates', 2], ['Huevos', 2])],
    ['Tacos de carne', '🌮', ing(['Carne picada', 400, 'g'], ['Tortillas de trigo', 1], ['Tomates', 2], ['Aguacates', 1])],
    ['Ensalada con pollo', '🥗', ing(['Ensalada en bolsa', 1], ['Pechuga de pollo', 300, 'g'], ['Tomates', 2])]];
  D.recipes = R.map(([n, e, i], k) => ({id: 'dr' + k, n, e, sv: 2, ing: i}));
  const w = monday(t), plan = [0, 5, 2, 7, 3, 4, 1, 5, 6, null, 0, 3, 2, 7], M = {};
  plan.forEach((k, j) => { if(k == null) return; const r = D.recipes[k]; M[Math.floor(j / 2) + (j % 2 ? 'ce' : 'co')] = {n: r.n, e: r.e, r: r.id, sv: 2}; });
  D.menu[w] = M;
  return D;
}
const demoBar = () => `<div class="demo-bar"><span>👀 <b>Datos de ejemplo</b>: toquen lo que quieran.</span><button class="btn sm pri" data-act="demo-exit">${lsGet(KEY + '.real', null) ? 'Volver a mis datos' : 'Empezar con los míos'}</button></div>`;

Object.assign(ACT, {
  'home-slot': el => { UI.week = null; slotSheet(el.dataset.s); },
  'budget': () => budgetSheet(),
  'bud-sug': el => { $('#bud-v').value = el.dataset.v; },
  'bud-save': () => { const v = parseNum($('#bud-v').value); S.set.budget = isFinite(v) && v > 0 ? Math.round(v) : 0; closeSheet(); commit(); },
  'bud-del': () => { S.set.budget = 0; closeSheet(); commit(); },
  'prod': el => { if(el.dataset.k) prodSheet(el.dataset.k); },
  'prod-add': () => { const h = UI.prod; if(!h) return; const r = addParsed([{n: h.n, e: h.e, c: h.c}]); closeSheet(); commit({fast: true}); toast(addMsg(r)); },
  'prod-pan': () => { const h = UI.prod; if(!h) return; panNew({n: h.n, e: h.e, c: h.c}); closeSheet(); commit(); toast(`${esc(h.e || '')} ${esc(h.n)} en la despensa`); },
  'story': el => openStory(el.dataset.m || today().slice(0, 7)),
  'story-close': () => closeStory(),
  'story-next': () => { const st = UI.story; if(!st) return; if(st.i >= st.sl.length - 1) return closeStory(); st.i++; paintStory(); },
  'story-prev': () => { const st = UI.story; if(!st || !st.i) return; st.i--; paintStory(); },
  'story-budget': () => { closeStory(); budgetSheet(); },
  'split': () => splitList(),
  'split-off': () => { S.items.forEach(i => { delete i.as; }); UI.mine = null; commit({fast: true}); },
  'split-view': el => { UI.mine = el.dataset.v; render(); },
  'demo-start': () => { if(S.demo) return; if(S.set.guide && S.people.length) lsSet(KEY + '.real', S); closeSheet(); S = makeDemo(); save({quiet: true}); UI.invite = null; location.hash = '#inicio'; render(); window.scrollTo(0, 0); },
  'demo-exit': () => {
    if(!S.demo) return;
    const th = S.set.theme, real = lsGet(KEY + '.real', null);
    if(real){ S = migrate(real); S.demo = false; lsSet(KEY + '.real', null); } else { S = blank(); S.set.theme = th; }
    save({quiet: true}); location.hash = real ? '#inicio' : ''; applyTheme(); render(); window.scrollTo(0, 0);
    if(real && GH) ghSync();
  },
});

/* ---------- explorar el catálogo por pasillos ---------- */
function browseSheet(cid, focus){
  UI.br = {c: CAT_MAP[cid] ? cid : CATS[0].id, q: ''};
  openSheet({title: 'Productos', cls: 'br-sh', onClose: () => { UI.br = null; render(); },
    body: `<div class="br-top"><div class="addq">${ic('search')}<input id="br-q" type="search" placeholder="Buscar entre todos los productos…" autocomplete="off" autocorrect="off" data-in="br-q" enterkeyhint="search" aria-label="Buscar productos"></div><div class="chips" id="br-c">${CATS.map(c => `<button class="chip" data-act="br-cat" data-id="${c.id}">${c.e} ${esc(c.n)}</button>`).join('')}</div></div><div id="br-l"></div>`,
    foot: `<span id="br-n" class="dim"></span><span class="sp"></span><button class="btn pri" data-act="sheet-close">Listo</button>`});
  browsePaint();
  if(focus) setTimeout(() => { const q = $('#br-q'); if(q) q.focus(); }, 260);
}
const browseCount = () => { const n = $('#br-n'); if(n) n.innerHTML = `<b>${pending().length}</b> en la lista`; };
function browsePaint(){
  const B = UI.br, l = $('#br-l'); if(!B || !l) return;
  const on = new Set(pending().map(i => sing(i.n)));
  const t = p => ptile(p, {act: 'br-tog', cls: on.has(sing(p.n)) ? 'sel' : ''});
  let h;
  if(B.q){
    const res = searchProducts(B.q, 60), one = parseOne(B.q);
    h = `<div class="tiles sug">${res.map(t).join('')}${res.some(p => sameName(p.n, one.n)) ? '' : `<button class="tile add new" data-act="br-new"><span class="te">${esc(emojiFor(one.n))}</span><span class="tn">Añadir «${esc(one.n)}»</span></button>`}</div>${B.q.length >= 3 ? `<button class="off-b" data-act="off-go" data-q="${esc(B.q)}">🔎 Buscar «${esc(B.q)}» con marca y foto</button><div class="off-res"></div>` : ''}`;
  } else {
    const groups = new Map();
    for(const p of allProducts().filter(p => p.c === B.c)){ const g = p.base ? (p.g || '') : 'Añadidos por ustedes'; if(!groups.has(g)) groups.set(g, []); groups.get(g).push(p); }
    h = [...groups.entries()].map(([g, arr]) => (groups.size > 1 && g ? `<h4 class="sub-h">${esc(g)}</h4>` : '') + `<div class="tiles sug">${arr.map(t).join('')}</div>`).join('') || '<div class="empty">Aún no hay productos en este pasillo.</div>';
  }
  l.innerHTML = h;
  $$('#br-c .chip').forEach(c => { const a = !B.q && c.dataset.id === B.c; c.classList.toggle('on', a); if(a && c.scrollIntoView) c.scrollIntoView({block: 'nearest', inline: 'center'}); });
  browseCount();
}

/* ---------- productos reales (Open Food Facts): marca, formato y foto ---------- */
const OFF_CATS = [['frozen', 'con'], ['baby', 'bbe'], ['pet-food', 'mas'], ['beverages', 'beb'], ['cheeses', 'cha'], ['dairies', 'lac'], ['milks', 'lac'], ['yogurts', 'lac'], ['eggs', 'lac'], ['seafood', 'pes'], ['fishes', 'pes'], ['cold-cuts', 'cha'], ['meats', 'car'], ['breads', 'pan'], ['pastries', 'pan'], ['viennoiseries', 'pan'], ['breakfasts', 'dul'], ['snacks', 'dul'], ['biscuits', 'dul'], ['chocolates', 'dul'], ['confectioneries', 'dul'], ['spreads', 'dul'], ['meals', 'pre'], ['sandwiches', 'pre'], ['fruits', 'fru'], ['vegetables', 'fru'], ['pastas', 'des'], ['cereals', 'des'], ['legumes', 'des'], ['canned', 'des'], ['sauces', 'des'], ['condiments', 'des'], ['fats', 'des'], ['groceries', 'des']];
function offCat(tags, name){
  const ts = (Array.isArray(tags) ? tags : []).map(String).filter(x => !/plant-based/.test(x));
  for(const [k, c] of OFF_CATS) if(ts.some(x => x.includes(k))) return c;
  const f = findProduct(name); return f ? f.p.c : 'otr';
}
async function offSearch(q){
  const f = 'code,product_name,product_name_es,brands,quantity,image_front_small_url,categories_tags', enc = encodeURIComponent(q);
  let list;
  try{ const r = await fetch(`https://es.openfoodfacts.org/cgi/search.pl?search_terms=${enc}&search_simple=1&action=process&json=1&page_size=24&fields=${f}`); if(!r.ok) throw new Error(r.status); list = (await r.json()).products || []; }
  catch(e){ const r = await fetch(`https://search.openfoodfacts.org/search?q=${enc}&page_size=24&langs=es&fields=${f}`); if(!r.ok) throw new Error(r.status); list = (await r.json()).hits || []; }
  const seen = new Set(), out = [];
  for(const h of list){
    const n = cap1(String(h.product_name_es || h.product_name || '').replace(/\s+/g, ' ').trim()).slice(0, 44); if(n.length < 2) continue;
    const br = String(Array.isArray(h.brands) ? h.brands[0] || '' : h.brands || '').split(',')[0].replace(/^[a-z]{2}:/, '').trim().slice(0, 26);
    const k = sing(n) + '|' + norm(br) + '|' + norm(h.quantity || ''); if(seen.has(k)) continue; seen.add(k);
    const c = offCat(h.categories_tags, n), fp = findProduct(n), img = String(h.image_front_small_url || '');
    out.push({n, br, c, e: fp ? fp.p.e : catOf(c).e, nt: [br, String(h.quantity || '').slice(0, 16)].filter(Boolean).join(' · '), img: img.startsWith(OFF_IMG) ? img : ''});
  }
  // primero los que contienen todas las palabras buscadas (en el nombre o la marca) y tienen foto
  const ws = norm(q).split(' ').filter(w => w.length > 1), sc = p => { const t = norm(p.n + ' ' + p.br).replace(/[^a-z0-9ñ]/g, ''); return ws.filter(w => t.includes(w)).length / (ws.length || 1) + (p.img ? .3 : 0); };
  return out.map(p => [sc(p), p]).sort((a, b) => b[0] - a[0]).map(x => x[1]).slice(0, 18);
}
Object.assign(IN, {'br-q': el => { if(!UI.br) return; UI.br.q = el.value.trim(); browsePaint(); }});
Object.assign(ACT, {
  'browse': el => browseSheet(el.dataset.id, el.dataset.off),
  'br-cat': el => { UI.br.c = el.dataset.id; UI.br.q = ''; const q = $('#br-q'); if(q) q.value = ''; browsePaint(); const b = $('#sheet-root .sh-b'); if(b) b.scrollTop = 0; },
  'br-tog': el => {
    const n = el.dataset.n, ex = S.items.find(i => i.l === (S.set.list || 'main') && !i.cart && sameName(i.n, n));
    if(ex){ S.items = S.items.filter(i => i !== ex); el.classList.remove('sel'); }
    else { addItem({n, e: el.dataset.e, c: el.dataset.c, img: el.dataset.img, keepName: !!el.dataset.img}); el.classList.add('sel'); }
    buzz(); save({fast: true}); renderNav(); browseCount();
  },
  'br-new': () => { const q = $('#br-q'); if(!q || !q.value.trim()) return; addParsed(splitInput(q.value).map(parseOne)); q.value = ''; UI.br.q = ''; save({fast: true}); renderNav(); browsePaint(); aiClassifyLater(); toast('Añadido a la lista'); },
  'off-go': async el => {
    const box = el.nextElementSibling; if(!box) return;
    el.disabled = true; box.innerHTML = aiLoading('Buscando productos reales…');
    try{
      const res = UI.off = await offSearch(el.dataset.q);
      box.innerHTML = res.length ? `<div class="tiles sug">${res.map((p, k) => `<button class="tile add ph-t" style="--cc:${catOf(p.c).col}" data-act="off-add" data-k="${k}"><span class="te">${pic(p)}</span><span class="tn">${esc(p.n)}</span>${p.nt ? `<span class="tq">${esc(p.nt)}</span>` : ''}</button>`).join('')}</div><div class="note">Datos y fotos de Open Food Facts, una base abierta con miles de productos de supermercado.</div>` : '<div class="empty">No he encontrado productos con ese nombre. Prueben con la marca.</div>';
    }catch(e){ console.warn(e); box.innerHTML = '<div class="empty">No se ha podido buscar ahora. Revisen la conexión y prueben otra vez.</div>'; }
    el.disabled = false;
  },
  'off-add': el => {
    const p = (UI.off || [])[+el.dataset.k]; if(!p) return;
    const r = addItem({n: p.n, e: p.e, c: p.c, nt: p.nt, img: p.img, keepName: true});
    if(!allProducts().some(x => sameName(x.n, p.n))){ S.catalog.unshift({id: 'c' + uid(), n: p.n, e: p.e, c: p.c, u: '', al: p.br && !sameName(p.br, p.n) ? [p.br] : [], img: p.img}); S.catalog = S.catalog.slice(0, 400); }
    el.classList.add('sel'); buzz(); save({fast: true}); renderNav(); browseCount(); UI.dirty = true;
    toast(r.dup ? `${esc(p.n)} ya estaba en la lista` : `${esc(p.e)} ${esc(p.n)} añadido`, null, 2200);
  },
});
