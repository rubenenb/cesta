/* ============================================================
   Cesta · IA (API de Anthropic con la clave del usuario, desde el propio móvil)
   La clave se guarda solo en este dispositivo: no viaja a GitHub ni a las copias.
   ============================================================ */
const AI_K = 'cesta.ai';
const AI_MODELS = [['claude-sonnet-5-5', 'Sonnet 5.5 · recomendado'], ['claude-opus-5-5', 'Opus 5.5 · máxima calidad, más caro'], ['claude-haiku-5-5', 'Haiku 5.5 · rápido y barato']];
const AI_FAST = 'claude-haiku-5-5';
const aiCfg = () => { try{ return JSON.parse(localStorage.getItem(AI_K) || '{}'); }catch(e){ return {}; } };
const aiPut = c => { try{ localStorage.setItem(AI_K, JSON.stringify(c)); }catch(e){} };
const aiOn = () => !!aiCfg().key;

/* ---------- llamada a la API ---------- */
// Los modelos 5.5 no aceptan forzar una herramienta (tool_choice «tool»/«any»): se pide en el prompt y el esfuerzo va en output_config.effort.
let AI_NOEFF = false;
async function aiCall(o){
  const {system, messages, tools, max = 4000, effort, allowCut, model} = o;
  const c = aiCfg(); if(!c.key) throw Object.assign(new Error('Falta la clave de la API de Anthropic (Ajustes → Asistente con IA).'), {code: 'nokey'});
  const body = {model: model || c.model || AI_MODELS[0][0], max_tokens: max, system: [{type: 'text', text: system, cache_control: {type: 'ephemeral'}}], messages};
  if(tools && tools.length) body.tools = tools;
  if(effort && !AI_NOEFF) body.output_config = {effort};
  let r; try{ r = await fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true'}, body: JSON.stringify(body)}); }
  catch(e){ throw new Error('No hay conexión con la IA. Revisa tu internet.'); }
  let j = null; try{ j = await r.json(); }catch(e){}
  if(!r.ok){
    const m = (j && j.error && j.error.message) || '';
    if(r.status === 400 && body.output_config && /output_config|effort/i.test(m)){ AI_NOEFF = true; return aiCall(o); }
    throw Object.assign(new Error(r.status === 401 ? 'La clave de la IA no es válida. Revísala en Ajustes.' : r.status === 429 ? 'Has llegado al límite de uso de la API por ahora. Prueba en un minuto o revisa tu saldo.' : r.status === 529 || r.status === 503 ? 'La IA está saturada en este momento. Prueba en unos minutos.' : r.status === 400 && /credit|balance/i.test(m) ? 'La cuenta de la API no tiene saldo. Recárgala en console.anthropic.com.' : 'La IA ha fallado (' + r.status + ')' + (m ? ': ' + m : '.')), {status: r.status});
  }
  const u = j.usage || {}, mo = today().slice(0, 7), cc = aiCfg(); cc.usage ||= {}; const U = cc.usage[mo] ||= {in: 0, out: 0, n: 0};
  U.in += (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0); U.out += u.output_tokens || 0; U.n++; aiPut(cc);
  if(j.stop_reason === 'max_tokens' && !allowCut) throw new Error('La respuesta de la IA se ha cortado por larga. Prueba a pedir algo más acotado.');
  return j;
}
function aiFix(v, sc){
  if(!sc) return v; const t = sc.type;
  if(typeof v === 'string' && (t === 'array' || t === 'object')){ const x = v.trim(); try{ v = JSON.parse(x); }catch(e){ const m = x.match(t === 'array' ? /\[[\s\S]*\]/ : /\{[\s\S]*\}/); if(m) try{ v = JSON.parse(m[0]); }catch(e2){} } }
  if(t === 'array'){ if(v == null || v === '') return []; if(!Array.isArray(v)) v = v && typeof v === 'object' && Object.keys(v).length && Object.keys(v).every(k => /^\d+$/.test(k)) ? Object.values(v) : [v]; return v.map(x => aiFix(x, sc.items)); }
  if(t === 'object'){ if(!v || typeof v !== 'object' || Array.isArray(v)) return v; const o = {...v}; for(const k of Object.keys(o)){ const s2 = (sc.properties || {})[k]; if(s2) o[k] = aiFix(o[k], s2); } return o; }
  if((t === 'integer' || t === 'number') && typeof v === 'string'){ const n = parseNum(v); return isNaN(n) ? null : t === 'integer' ? Math.round(n) : n; }
  if(t === 'boolean' && typeof v === 'string') return /^(true|s[ií]|1)$/i.test(v.trim());
  return v;
}

/* ---------- instrucciones ---------- */
const CAT_TXT = CATS.map(c => c.id + '=' + c.n).join(', ');
const UNIT_TXT = UNITS.map(u => u[0]).filter(Boolean).join(', ');
const SK = {
  base: `Eres el asistente de la compra de una casa en España. Ayudas a una pareja a llevar su lista de la compra, la despensa, el menú semanal y los gastos.
Escribe en español neutro, tratando a la casa de «ustedes» (nunca «vosotros»), claro y breve, sin tecnicismos. Supermercados y productos habituales en España; unidades métricas; euros.
NORMAS PARA PRODUCTOS:
- Nombre (n) corto y natural, como en una lista de la compra: «Leche», «Pechuga de pollo», «Tomates». Mayúscula inicial. Los detalles (marca, tamaño, variedad, «sin lactosa») van en la nota (nt), no en el nombre.
- Si el producto coincide con uno del CATÁLOGO, usa exactamente ese nombre.
- Pasillo (c), uno de: ${CAT_TXT}.
- Emoji (e): uno solo que lo represente bien.
- Cantidad (q) y unidad (u) solo si se dicen o son obvias; unidades válidas: ${UNIT_TXT}. Si no hay cantidad, omítelas.
- Respeta siempre lo que cada persona debe evitar (alergias, intolerancias) y lo que no le gusta.`,
  parse: `TAREA: convierte lo que te dicen (texto escrito o dictado, a veces desordenado) en productos para la lista. Interpreta peticiones vagas con sentido común («algo para el desayuno» → 2-4 productos típicos que encajen con la casa). No inventes productos que no se piden. Une duplicados. «Urgente», «que no se olvide» o «ya» → urg: true.`,
  photo: {
    list: `TAREA: en la foto hay una lista de la compra (escrita a mano, una nota, un mensaje o una captura). Transcribe cada producto. Si algo es ilegible, pon tu mejor lectura y añade «¿?» en la nota.`,
    fridge: `TAREA: en la foto se ve la nevera, la despensa o un armario. Fíjate en lo que hay y en lo que falta o queda poco de lo básico de una casa (y de los BÁSICOS de la despensa del contexto). Devuelve solo lo que conviene comprar, y en la nota di por qué en 2-5 palabras («queda poco», «no hay»).`,
    recipe: `TAREA: en la foto hay una receta (libro, pantalla o captura). Saca los ingredientes con cantidades para las raciones de la receta. Omite agua, sal y básicos que la DESPENSA marca como «hay». En la nota pon el nombre de la receta.`,
    product: `TAREA: en la foto hay uno o varios productos o envases. Identifícalos y devuélvelos como productos para la lista, con la marca o variedad en la nota.`,
  },
  ticket: `TAREA: lee este ticket de supermercado. Devuelve la tienda, la fecha (AAAA-MM-DD), el TOTAL pagado y una línea por producto con su importe final en euros (con descuentos y promociones ya restados a esa línea). Para cada línea da también el nombre normal del producto (n), no el abreviado del ticket («LECHE SEMI DESN HCD 6X1L» → n «Leche», nt «semidesnatada, 6×1 L»), la cantidad comprada (q) y unidad si se ven. No incluyas líneas de bolsa de plástico salvo que se cobre, ni líneas de IVA, subtotal o forma de pago. Si no lees algo con seguridad, omítelo antes que inventarlo.`,
  menu: `TAREA: propón el menú de una semana (comida y cena) para esta casa. Platos caseros, reconocibles y realistas para entre semana (máx. 30-40 min de lunes a viernes; algo más elaborado el fin de semana), variados (pescado al menos 2 veces, legumbre 1-2, verdura a diario), aprovechando lo que hay en la despensa y reutilizando ingredientes entre días para no tirar comida. Ten muy en cuenta lo que le encanta y lo que no le gusta a cada persona: si a alguien no le gusta algo, evítalo o propón una variante que les sirva a los dos. Si un plato ya está en PLATOS DE LA CASA, usa el mismo nombre y deja ing vacío. Para los nuevos, da los ingredientes para las raciones indicadas (sin agua ni sal).`,
  dish: `TAREA: da los ingredientes (con cantidad y unidad) de cada plato para las raciones indicadas, como se cocina en una casa española. Sin agua ni sal. Incluye aceite o especias solo si son imprescindibles.`,
  cook: `TAREA: propón 3 o 4 platos que se puedan cocinar HOY con lo que hay en casa (DESPENSA con «hay» o «queda poco», y lo comprado en los últimos días), que gusten a los dos. Para cada uno, di en una frase por qué encaja, el tiempo aproximado y lo que falta comprar (lista corta; vacía si no falta nada).`,
  ask: `TAREA: responde a la pregunta usando solo los DATOS de la casa (historial de compras con fechas, tiendas, importes y precios de los tickets). Haz las cuentas con cuidado. Responde en 2-6 frases, con las cifras clave en negrita (**así**). Si los datos no alcanzan para responder, dilo y explica qué faltaría (por ejemplo, guardar los tickets).`,
  chat: `Eres también un asistente conversacional con manos: puedes actuar sobre la app con las herramientas. Reglas:
- Si te piden algo que se resuelve actuando (añadir o quitar de la lista, poner platos en el menú, marcar la despensa), HAZLO con las herramientas y luego cuéntalo en una o dos frases. No pidas permiso para lo que te acaban de pedir.
- Para preguntas (gastos, precios, ideas, qué cocinar), responde con los DATOS de la casa, breve y con las cifras clave en negrita (**así**).
- Si pones un plato en el menú y le faltan ingredientes en casa, ofrécete a añadirlos (o añádelos si te lo pidieron).
- «dia» en poner_menu es de ESTA semana: 0=lunes … 6=domingo. No pongas platos en días ya pasados salvo que te lo pidan.
- No inventes datos que no estén en el contexto. Si falta información, dilo en una frase.`,
  steps: `TAREA: escribe la receta paso a paso de este plato para cocinarlo en casa, con los ingredientes indicados. Entre 4 y 8 pasos cortos y claros, cada uno una acción (con tiempos y fuego cuando importen). Da también el tiempo total aproximado.`,
  offers: `TAREA: busca en la web las ofertas y promociones VIGENTES esta semana en los supermercados de la casa (webs y folletos oficiales de cada cadena, o agregadores de folletos fiables) y quédate con las que encajan con lo que compran. Como mucho 12, las más útiles primero. De cada una: «producto» tal como se anuncia, «tienda», «precio» de oferta (o la promoción: «2ª unidad -50 %», «3x2»…), «antes» si aparece el precio anterior, «hasta» si aparece la fecha de fin, «fuente» con la URL de la página donde lo has visto y «lista» con el nombre corto con el que se apuntaría en la lista de la compra. No inventes precios ni ofertas: lo que no veas en los resultados de la búsqueda, no lo pongas. En «nota», una frase con lo más interesante, o un aviso si has encontrado poca información.`,
  classify: `TAREA: para cada producto de la lista, da el pasillo (c) y un emoji (e). Si el nombre tiene una errata evidente, corrígela en n; si no, deja n igual.`,
};
const itemSchema = {type: 'object', properties: {n: {type: 'string'}, q: {type: 'number'}, u: {type: 'string'}, c: {type: 'string', enum: CAT_IDS}, e: {type: 'string'}, nt: {type: 'string'}, urg: {type: 'boolean'}}, required: ['n', 'c', 'e']};
const TOOLS = {
  lista: {name: 'lista', description: 'Productos para añadir a la lista de la compra.', input_schema: {type: 'object', properties: {items: {type: 'array', items: itemSchema}, nota: {type: 'string', description: 'Comentario breve para la casa (opcional).'}}, required: ['items']}},
  ticket: {name: 'ticket', description: 'Contenido leído del ticket.', input_schema: {type: 'object', properties: {tienda: {type: 'string'}, fecha: {type: 'string'}, total: {type: 'number'}, lineas: {type: 'array', items: {type: 'object', properties: {raw: {type: 'string'}, n: {type: 'string'}, nt: {type: 'string'}, q: {type: 'number'}, u: {type: 'string'}, p: {type: 'number'}, c: {type: 'string', enum: CAT_IDS}, e: {type: 'string'}}, required: ['n', 'p', 'c', 'e']}}}, required: ['total', 'lineas']}},
  menu: {name: 'menu', description: 'Menú de la semana.', input_schema: {type: 'object', properties: {platos: {type: 'array', items: {type: 'object', properties: {dia: {type: 'integer', description: '0=lunes … 6=domingo'}, comida: {type: 'string', enum: ['co', 'ce'], description: 'co=comida, ce=cena'}, n: {type: 'string'}, e: {type: 'string'}, sv: {type: 'integer'}, ing: {type: 'array', items: itemSchema}}, required: ['dia', 'comida', 'n', 'e']}}, nota: {type: 'string'}}, required: ['platos']}},
  platos: {name: 'platos', description: 'Ingredientes de cada plato.', input_schema: {type: 'object', properties: {platos: {type: 'array', items: {type: 'object', properties: {n: {type: 'string'}, e: {type: 'string'}, sv: {type: 'integer'}, ing: {type: 'array', items: itemSchema}}, required: ['n', 'ing']}}}, required: ['platos']}},
  ideas: {name: 'ideas', description: 'Platos para cocinar hoy.', input_schema: {type: 'object', properties: {ideas: {type: 'array', items: {type: 'object', properties: {n: {type: 'string'}, e: {type: 'string'}, por_que: {type: 'string'}, tiempo: {type: 'string'}, falta: {type: 'array', items: itemSchema}}, required: ['n', 'e', 'por_que']}}}, required: ['ideas']}},
  receta: {name: 'receta', description: 'Receta paso a paso.', input_schema: {type: 'object', properties: {tiempo: {type: 'string'}, pasos: {type: 'array', items: {type: 'string'}}}, required: ['pasos']}},
  ofertas: {name: 'ofertas', description: 'Ofertas vigentes encontradas en la web.', input_schema: {type: 'object', properties: {ofertas: {type: 'array', items: {type: 'object', properties: {producto: {type: 'string'}, tienda: {type: 'string'}, precio: {type: 'string'}, antes: {type: 'string'}, hasta: {type: 'string'}, fuente: {type: 'string'}, lista: {type: 'string'}}, required: ['producto', 'tienda']}}, nota: {type: 'string'}}, required: ['ofertas']}},
  clasificar: {name: 'clasificar', description: 'Pasillo y emoji de cada producto.', input_schema: {type: 'object', properties: {items: {type: 'array', items: {type: 'object', properties: {i: {type: 'integer'}, n: {type: 'string'}, c: {type: 'string', enum: CAT_IDS}, e: {type: 'string'}}, required: ['i', 'c', 'e']}}}, required: ['items']}},
};

/* ---------- contexto ---------- */
function ctxCatalog(){ return 'CATÁLOGO (pasillo: nombres):\n' + CATS.map(c => c.id + ': ' + allProducts().filter(p => p.c === c.id).map(p => p.n).join(', ')).filter(l => !/: $/.test(l)).join('\n'); }
function ctxHome(o = {}){
  const L = [];
  L.push(`HOY: ${cap1(DOW[toDate(today()).getDay()])} ${today()}.`);
  L.push('PERSONAS DE LA CASA (' + S.people.length + '):\n' + S.people.map(p => `- ${p.n}${p.id === S.set.me ? ' (quien te escribe)' : ''}: le encanta: ${p.likes || '—'}; no le gusta: ${p.no || '—'}; debe evitar: ${p.avoid || '—'}`).join('\n'));
  if(o.pantry !== false && S.pantry.length) L.push('DESPENSA (básicos y cómo van):\n' + S.pantry.map(p => `${p.n}: ${PST[p.st].t.toLowerCase()}${p.exp ? ' (caduca ' + p.exp + ')' : ''}`).join('; '));
  if(o.list !== false){ const pend = S.items.filter(i => !i.cart); if(pend.length) L.push('YA EN LA LISTA: ' + pend.map(i => i.n + (i.q ? ' ' + qtyTxt(i.q, i.u) : '')).join(', ')); }
  if(o.recent){ const t = today(), rec = [...hist().values()].filter(h => h.dates.length && diffD(h.dates[h.dates.length - 1], t) <= 7); if(rec.length) L.push('COMPRADO EN LOS ÚLTIMOS 7 DÍAS: ' + rec.map(h => h.n).join(', ')); }
  if(o.recipes && S.recipes.length) L.push('PLATOS DE LA CASA: ' + S.recipes.map(r => r.n + ((r.ing || []).length ? '' : ' (sin ingredientes)')).join('; '));
  if(o.menu){ const ds = menuDishes(); if(ds.length) L.push('MENÚ YA PUESTO ESTA SEMANA: ' + ds.map(x => DOWL[+x.slot[0]] + ' ' + (x.slot.slice(1) === 'co' ? 'comida' : 'cena') + ': ' + x.n).join('; ')); }
  if(o.top){ const top = [...hist().values()].filter(h => h.dates.length >= 2).sort((a, b) => b.dates.length - a.dates.length).slice(0, 40); if(top.length) L.push('LO QUE MÁS COMPRAN: ' + top.map(h => h.n).join(', ')); }
  return L.join('\n\n');
}
function ctxTrips(){
  const T = [...S.trips].sort((a, b) => a.d < b.d ? -1 : 1).slice(-160);
  if(!T.length) return 'HISTORIAL: no hay compras guardadas.';
  return 'HISTORIAL DE COMPRAS (fecha | tienda | total | pagó | productos con precio si lo hay):\n' + T.map(t => `${t.d} | ${storeName(t.s)} | ${t.tot ? numTxt(t.tot) + ' €' : 'sin total'} | ${pname(t.pay || t.by)} | ${t.it.map(i => i.n + (i.q ? ' ' + qtyTxt(i.q, i.u) : '') + (i.p ? ' ' + numTxt(i.p) + '€' : '')).join(', ')}`).join('\n');
}
async function aiRun(task, ctx, ask, tool, o = {}){
  const sys = [SK.base, typeof task === 'string' ? task : '', o.catalog ? ctxCatalog() : '', 'CONTEXTO DE LA CASA:\n' + ctx, `ENTREGA: responde llamando a la herramienta «${tool}» con todos sus campos. No contestes solo con texto.`].filter(Boolean).join('\n\n');
  const content = (o.images || []).map(b => ({type: 'image', source: {type: 'base64', media_type: 'image/jpeg', data: b}})).concat([{type: 'text', text: ask}]);
  const T = TOOLS[tool], msgs = [{role: 'user', content}], effort = o.effort || 'low';
  const call = () => aiCall({system: sys, messages: msgs, tools: [T], max: (o.max || 3000) + (effort === 'low' ? 2000 : 6000), effort, model: o.model});
  const useOf = j => (j.content || []).find(b => b.type === 'tool_use' && b.name === tool);
  let j = await call(), tu = useOf(j);
  if(!tu){ if((j.content || []).length) msgs.push({role: 'assistant', content: j.content}, {role: 'user', content: `Ahora entrégalo llamando a la herramienta «${tool}».`}); j = await call(); tu = useOf(j); }
  if(!tu) throw new Error('La IA no ha devuelto una propuesta. Prueba otra vez.');
  return aiFix(tu.input, T.input_schema);
}
const cleanItem = x => { if(!x || !x.n) return null; const u = UNITS.some(([v]) => v === x.u) ? x.u : ''; return {n: cap1(String(x.n).trim()), q: x.q > 0 ? x.q : null, u: x.q > 0 ? u : '', c: CAT_MAP[x.c] ? x.c : 'otr', e: x.e || '', nt: x.nt || '', urg: !!x.urg, keepName: true}; };

/* ---------- interfaz común ---------- */
const aiLoading = t => `<div class="ai-load"><span></span><span></span><span></span><p>${t}</p></div>`;
const aiErrBox = e => `<div class="ai-err">${ic('alert')}<div><b>No se ha podido completar.</b><p>${esc(e.message || String(e))}</p>${e.code === 'nokey' ? '<a href="#ajustes" data-act="sheet-close">Ir a Ajustes</a>' : ''}</div></div>`;
let AI_TOK = null;
async function aiGo(title, loadingTxt, fn, done){
  if(!sheetOpen() || !$('#sheet-root .ai-w')) openSheet({title: ic('spark') + ' ' + title, body: '<div class="ai-w"></div>', cls: 'ai-sh'});
  const set = h => { const b = $('#sheet-root .ai-w'); if(b) b.innerHTML = h; };
  if(!aiOn()){ set(aiErrBox({message: 'Para usar la IA pega tu clave de la API de Anthropic en Ajustes → Asistente con IA.', code: 'nokey'})); sheetFoot(''); return; }
  set(aiLoading(loadingTxt)); sheetFoot('<button class="btn wide" data-act="sheet-close">Cancelar</button>');
  const tok = AI_TOK = {};
  try{ const r = await fn(); if(AI_TOK !== tok || !sheetOpen()) return; done(r, set); }
  catch(e){ console.warn(e); if(AI_TOK !== tok) return; set(aiErrBox(e)); sheetFoot('<button class="btn wide" data-act="sheet-close">Cerrar</button>'); }
}
function readImage(file, max = 1600){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .85).split(',')[1]); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se ha podido abrir la foto.')); };
    img.src = url;
  });
}

/* ---------- asistente ---------- */
const CHAT_TOOLS = [
  {name: 'anadir_lista', description: 'Añade productos a la lista de la compra.', input_schema: {type: 'object', properties: {items: {type: 'array', items: itemSchema}}, required: ['items']}},
  {name: 'quitar_lista', description: 'Quita productos de la lista. Usa los nombres tal como aparecen en YA EN LA LISTA.', input_schema: {type: 'object', properties: {nombres: {type: 'array', items: {type: 'string'}}}, required: ['nombres']}},
  {name: 'poner_menu', description: 'Pone platos en el menú de esta semana (sustituye lo que hubiera en ese hueco). Incluye los ingredientes de los platos nuevos.', input_schema: TOOLS.menu.input_schema},
  {name: 'despensa', description: 'Marca cómo va un básico de la despensa (lo añade si no estaba).', input_schema: {type: 'object', properties: {cambios: {type: 'array', items: {type: 'object', properties: {n: {type: 'string'}, estado: {type: 'string', enum: ['hay', 'poco', 'acabado']}}, required: ['n', 'estado']}}}, required: ['cambios']}},
];
let AIC = [], AIC_BUSY = false;
function chatExec(name, inp){
  if(name === 'anadir_lista'){
    const its = (aiFix(inp, CHAT_TOOLS[0].input_schema).items || []).map(cleanItem).filter(Boolean), r = addParsed(its, 'ai');
    return {chip: `🛒 ${addMsg(r)}`, txt: `Hecho: ${r.added} añadidos${r.dup ? ', ' + r.dup + ' ya estaban' : ''}.`};
  }
  if(name === 'quitar_lista'){
    const ns = aiFix(inp, CHAT_TOOLS[1].input_schema).nombres || [], gone = [];
    for(const n of ns){ const i = S.items.find(x => !x.cart && sameName(x.n, n)); if(i){ S.items = S.items.filter(x => x !== i); gone.push(i.n); } }
    return {chip: gone.length ? `🗑️ Quitado: ${esc(gone.join(', '))}` : '', txt: gone.length ? 'Quitado: ' + gone.join(', ') + '.' : 'No encontré esos productos en la lista.'};
  }
  if(name === 'poner_menu'){
    const ps = (aiFix(inp, TOOLS.menu.input_schema).platos || []).filter(p => p && p.n && p.dia >= 0 && p.dia <= 6 && (p.comida === 'co' || p.comida === 'ce')), w = monday(today());
    applyDishes(ps, Math.max(2, S.people.length));
    S.menu[w] = Object.assign({}, S.menu[w] || {});
    for(const p of ps) S.menu[w][p.dia + p.comida] = {n: p._r.n, e: p._r.e, r: p._r.id, sv: p.sv || Math.max(2, S.people.length)};
    const miss = menuMissing(w);
    return {chip: ps.length ? `🍽️ ${ps.length} ${ps.length === 1 ? 'plato' : 'platos'} en el menú` : '', txt: `Puesto en el menú: ${ps.map(p => DOWL[p.dia] + ' ' + (p.comida === 'co' ? 'comida' : 'cena') + ' ' + p._r.n).join('; ')}. Ingredientes de la semana que faltan en casa y no están en la lista: ${miss.map(g => g.n).join(', ') || 'ninguno'}.`};
  }
  if(name === 'despensa'){
    const cs = aiFix(inp, CHAT_TOOLS[3].input_schema).cambios || [], map = {hay: 'ok', poco: 'low', acabado: 'out'}; let n = 0;
    for(const c of cs){ const st = map[c.estado]; if(!st || !c.n) continue; let p = S.pantry.find(x => sameName(x.n, c.n)); if(!p){ panNew({n: c.n}); p = S.pantry[S.pantry.length - 1]; } panSet(p, st); n++; }
    return {chip: n ? `🏠 Despensa: ${n} ${n === 1 ? 'cambio' : 'cambios'}` : '', txt: `Despensa actualizada (${n}).`};
  }
  return {chip: '', txt: 'Herramienta desconocida.'};
}
const chatAdd = html => { const l = $('#chat-log'); if(!l) return; l.insertAdjacentHTML('beforeend', html); const b = $('#sheet-root .sh-b'); if(b) b.scrollTop = b.scrollHeight; };
async function aiChatSend(text){
  text = (text || '').trim(); if(!text || AIC_BUSY) return;
  const inp = $('#chat-in'); if(inp) inp.value = '';
  const opts = $('#ai-opts'); if(opts) opts.classList.add('hidden');
  chatAdd(`<div class="msg me">${esc(text)}</div><div class="msg ai wait" id="chat-wait"><span></span><span></span><span></span></div>`);
  AIC.push({role: 'user', content: text}); AIC_BUSY = true;
  let changed = false;
  try{
    for(let k = 0; k < 6; k++){
      const system = [SK.base, SK.chat, ctxCatalog(), 'DATOS DE LA CASA:\n' + ctxHome({recent: true, recipes: true, menu: true, top: true}) + '\n\n' + ctxTrips()].join('\n\n');
      const j = await aiCall({system, messages: AIC, tools: CHAT_TOOLS, max: 8000, effort: 'medium'});
      AIC.push({role: 'assistant', content: j.content});
      const w = $('#chat-wait'), out = [];
      for(const b of j.content || []) if(b.type === 'text' && b.text.trim()) out.push(`<div class="msg ai">${mdLite(b.text.trim())}</div>`);
      const uses = (j.content || []).filter(b => b.type === 'tool_use');
      const res = uses.map(u => { let r; try{ r = chatExec(u.name, u.input); changed = true; }catch(e){ console.warn(e); r = {chip: '', txt: 'Error: ' + e.message}; } if(r.chip) out.push(`<div class="msg chip">${r.chip}</div>`); return {type: 'tool_result', tool_use_id: u.id, content: r.txt}; });
      if(w) w.insertAdjacentHTML('beforebegin', out.join(''));
      if(!uses.length || j.stop_reason !== 'tool_use') break;
      AIC.push({role: 'user', content: res});
    }
  }catch(e){ console.warn(e); chatAdd(aiErrBox(e)); AIC = AIC.filter((m, i) => !(i === AIC.length - 1 && m.role === 'user')); }
  finally{
    AIC_BUSY = false; const w = $('#chat-wait'); if(w) w.remove();
    if(changed){ save({fast: true}); renderTop(); renderNav(); UI.chatDirty = true; }
    const b = $('#sheet-root .sh-b'); if(b) b.scrollTop = b.scrollHeight;
  }
}
function aiOpen(){
  const q = $('#add-q'); if(q && q.value.trim() && aiOn()){ const t = q.value; q.value = ''; addSuggest(''); return aiParse(t); }
  if(!aiOn()){ openSheet({title: ic('spark') + ' Asistente con IA', body: `<div class="ai-intro"><p>Con la IA pueden <b>pedirle las cosas hablando</b> («pon lasaña el sábado y añade lo que falte»), hacer una <b>foto a una lista, a la nevera, a una receta o al ticket</b>, que les <b>proponga el menú</b> de la semana y preguntarle por sus gastos.</p><p class="dim">Usa una clave de la API de Anthropic. Cada uso cuesta céntimos.</p></div>`, foot: `<a class="btn pri wide" href="#ajustes" data-act="sheet-close">Configurar en Ajustes</a>`}); return; }
  const opt = (act, e, t, d, file) => file ? `<label class="ai-opt"><input type="file" accept="image/*" hidden data-ch="ai-photo" data-mode="${act}"><span class="aoe">${e}</span><b>${t}</b><small>${d}</small></label>` : `<button class="ai-opt" data-act="${act}"><span class="aoe">${e}</span><b>${t}</b><small>${d}</small></button>`;
  AIC = []; UI.chatDirty = false;
  openSheet({title: ic('spark') + ' Asistente', cls: 'ai-sh chat-sh', onClose: () => { if(UI.chatDirty){ UI.chatDirty = false; render(); } }, body: `<div class="ai-w"><div id="chat-log" class="chat"></div><div id="ai-opts">
    <div class="chips wrap sugg">${['¿Qué cenamos hoy con lo que hay?', 'Planifica 3 cenas rápidas y añade lo que falte', '¿Dónde nos sale más barata la compra?', 'Se acabó el café y queda poco aceite'].map(t => `<button class="chip" data-act="chat-chip">${t}</button>`).join('')}</div>
    <div class="ai-opts">${opt('list', '📝', 'Foto de una lista', 'A mano, una nota o una captura', 1)}${opt('fridge', '🧊', 'Foto de la nevera', 'Te digo qué falta', 1)}${opt('recipe', '📖', 'Foto de una receta', 'Sus ingredientes a la lista', 1)}${opt('product', '📦', 'Foto de un producto', 'Para no equivocarse de marca', 1)}${opt('ai-menu', '🍽️', 'Menú de la semana', 'Comidas y cenas para los dos')}${opt('ai-cook', '👩‍🍳', '¿Qué cocinamos hoy?', 'Con lo que hay en casa')}${opt('offers', '🏷️', 'Ofertas de la semana', 'Las busco en la web')}${opt('scan', '📷', 'Escanear un producto', 'Con el código de barras')}</div></div></div>`,
    foot: `<div class="chat-bar"><button class="icon-btn" data-act="voice-ai" aria-label="Dictar">${ic('mic')}</button><input class="inp" id="chat-in" placeholder="Pídeme lo que sea…" enterkeyhint="send" data-enter="chat-send" autocomplete="off"><button class="btn pri" data-act="chat-send" aria-label="Enviar">${ic('send')}</button></div>`});
}
function aiItemsPreview(items, nota, set, src){
  UI.aiItems = items.map(x => Object.assign(cleanItem(x) || {}, {on: true})).filter(x => x.n);
  const pend = new Set(S.items.filter(i => !i.cart).map(i => sing(i.n)));
  if(!UI.aiItems.length){ set(`<div class="empty">No he encontrado nada que añadir.${nota ? '<br>' + esc(nota) : ''}</div>`); sheetFoot('<button class="btn wide" data-act="sheet-close">Cerrar</button>'); return; }
  set(`${nota ? `<div class="ai-note">${ic('spark')}<p>${esc(nota)}</p></div>` : ''}<p class="dim">Toca para quitar lo que no quieras.</p><div class="tiles sug">${UI.aiItems.map((x, k) => `<button class="tile add pick on" style="--cc:${catOf(x.c).col}" data-act="ai-pick" data-k="${k}"><span class="te">${esc(x.e || catOf(x.c).e)}</span><span class="tn">${esc(x.n)}</span>${x.q || x.nt ? `<span class="tq">${esc([qtyTxt(x.q, x.u), x.nt].filter(Boolean).join(' · '))}</span>` : ''}${pend.has(sing(x.n)) ? '<span class="tb">ya en lista</span>' : ''}<span class="tc">${ic('check')}</span></button>`).join('')}</div>`);
  UI.aiSrc = src || 'ai';
  aiItemsFoot();
}
const aiItemsFoot = () => { const n = UI.aiItems.filter(x => x.on).length; sheetFoot(`<button class="btn ghost" data-act="sheet-close">Cancelar</button><span class="sp"></span><button class="btn pri" data-act="ai-add" ${n ? '' : 'disabled'}>${ic('cart')} Añadir ${n} a la lista</button>`); };
function aiParse(text){
  aiGo('Asistente', 'Entendiendo lo que necesitáis…', () => aiRun(SK.parse, ctxHome({recipes: true, menu: true}), 'Lo que nos dicen:\n«' + text + '»', 'lista', {catalog: true, model: AI_FAST}), (r, set) => aiItemsPreview(r.items || [], r.nota, set, 'ai'));
}
async function aiPhoto(el){
  const f = el.files && el.files[0]; if(!f) return;
  const mode = el.dataset.mode || 'list';
  const ask = {list: 'Transcribe la lista de la foto.', fridge: '¿Qué hace falta comprar según la foto?', recipe: 'Ingredientes de la receta de la foto.', product: '¿Qué producto es?'}[mode];
  let img; try{ img = await readImage(f, 1600); }catch(e){ toast(e.message); return; }
  aiGo('Foto', {list: 'Leyendo la lista…', fridge: 'Mirando qué falta…', recipe: 'Sacando los ingredientes…', product: 'Mirando el producto…'}[mode],
    () => aiRun(SK.photo[mode], ctxHome({}), ask, 'lista', {images: [img], catalog: true, effort: mode === 'fridge' ? 'medium' : 'low'}),
    (r, set) => aiItemsPreview(r.items || [], r.nota, set, 'ai'));
}
Object.assign(ACT, {
  'ai-open': () => aiOpen(),
  'ai-text': () => { const q = $('#add-q'); const t = q ? q.value.trim() : ''; if(!t) return aiOpen(); q.value = ''; addSuggest(''); aiParse(t); },
  'chat-send': () => aiChatSend(($('#chat-in') || {}).value),
  'chat-chip': el => aiChatSend(el.textContent),
  'voice-ai': () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, ta = $('#chat-in');
    if(!SR){ if(ta) ta.focus(); toast('Pulsa el 🎙️ del teclado para dictar.'); return; }
    const r = new SR(); r.lang = 'es-ES'; r.interimResults = true; let txt = '';
    r.onresult = e => { txt = Array.from(e.results).map(x => x[0].transcript).join(' '); if(ta) ta.value = txt; };
    r.onend = () => { document.body.classList.remove('listening'); if(txt.trim()) aiChatSend(txt.trim()); };
    document.body.classList.add('listening'); try{ r.start(); toast('🎙️ Te escucho…', null, 6000); }catch(e){ document.body.classList.remove('listening'); }
  },
  'ai-pick': el => { const x = UI.aiItems[+el.dataset.k]; if(!x) return; x.on = !x.on; el.classList.toggle('on', x.on); aiItemsFoot(); },
  'ai-add': () => { const its = UI.aiItems.filter(x => x.on); const r = addParsed(its, UI.aiSrc || 'ai'); closeSheet(); if(location.hash !== '#lista' && location.hash !== '#super' && location.hash !== '') location.hash = '#lista'; commit({fast: true}); toast(addMsg(r)); },
});
Object.assign(CH, {'ai-photo': el => aiPhoto(el), 'fin-ticket': el => aiTicket(el)});

/* ---------- ticket ---------- */
async function aiTicket(el){
  const f = el.files && el.files[0]; if(!f) return;
  const box = $('#fin-tk'); if(!box) return;
  let img; try{ img = await readImage(f, 2200); }catch(e){ toast(e.message); return; }
  box.innerHTML = aiLoading('Leyendo el ticket…');
  try{
    const r = await aiRun(SK.ticket, 'TIENDAS DE LA CASA: ' + S.stores.map(s => s.n).join(', ') + '\nEN EL CARRO: ' + inCart().map(i => i.n).join(', '), 'Lee el ticket de la foto.', 'ticket', {images: [img], catalog: true, effort: 'medium', max: 5000});
    const lines = (r.lineas || []).filter(l => l && l.n);
    UI.ticket = {total: +r.total || sum(lines, l => l.p), lines, store: r.tienda || '', date: r.fecha || ''};
    const tot = $('#fin-tot'); if(tot && UI.ticket.total > 0) tot.value = numTxt(Math.round(UI.ticket.total * 100) / 100);
    const st = r.tienda && S.stores.find(s => norm(r.tienda).includes(norm(s.n)) || norm(s.n).includes(norm(r.tienda).split(' ')[0] || '~'));
    if(st) $$('.chips[data-name="fs"] .chip').forEach(c => c.classList.toggle('on', c.dataset.v === st.id));
    const d = $('#fin-d'); if(d && /^\d{4}-\d{2}-\d{2}$/.test(r.fecha || '') && r.fecha <= today() && diffD(r.fecha, today()) < 60) d.value = r.fecha;
    const its = mergeTicket(inCart().map(i => ({n: i.n, e: i.e, c: i.c, q: i.q, u: i.u})), lines), extra = its.filter(i => i.x).length, priced = its.filter(i => i.p).length;
    box.innerHTML = `<div class="ai-note ok">${ic('receipt')}<p><b>${lines.length} líneas leídas</b> · total ${fmt(UI.ticket.total)}${st ? ' · ' + esc(st.n) : ''}.<br>${priced} productos con precio${extra ? `, de ellos ${extra} que no estaban en la lista (se guardan igual)` : ''}.</p></div>`;
  }catch(e){ box.innerHTML = aiErrBox(e); }
}

/* ---------- menú ---------- */
function aiMenuOpen(){
  const w = weekOf(), filled = menuDishes(w).length;
  openSheet({title: ic('spark') + ' Menú de la semana', cls: 'ai-sh', body: `<div class="ai-w"><p class="dim">Semana del ${shortDate(w)} al ${shortDate(addD(w, 6))}. Tendré en cuenta los gustos de cada uno (Ajustes → Casa), lo que hay en la despensa y sus platos.</p>
    ${field('¿Qué rellenamos?', chips('mw', [['all', 'Comidas y cenas'], ['ce', 'Solo cenas'], ['co', 'Solo comidas']], 'all'))}
    ${filled ? field('Lo que ya está puesto', chips('mk', [['keep', 'Respetarlo'], ['over', 'Cambiarlo todo']], 'keep')) : ''}
    ${field('Raciones por comida', `<input class="inp" id="mn-sv" inputmode="numeric" value="${Math.max(2, S.people.length)}" style="max-width:110px">`)}
    ${field('Algo más <small>(opcional)</small>', `<textarea class="inp" id="mn-x" rows="2" placeholder="Que sea barato, el jueves cenamos fuera, cocinar el domingo para la semana…"></textarea>`)}</div>`,
    foot: `<button class="btn pri wide" data-act="ai-menu-go">${ic('spark')} Proponer menú</button>`});
}
function aiMenuGo(){
  const w = weekOf(), mw = chipVal('mw') || 'all', keep = (chipVal('mk') || 'keep') === 'keep', sv = parseInt(($('#mn-sv') || {}).value, 10) || 2, extra = (($('#mn-x') || {}).value || '').trim();
  const cur = menuWeek(w), slots = [];
  for(let d = 0; d < 7; d++) for(const [k, n] of SLOTS) if((mw === 'all' || mw === k) && !(keep && cur[d + k] && cur[d + k].n)) slots.push(DOWL[d] + ' ' + n.toLowerCase());
  if(!slots.length) return toast('No queda ningún hueco libre con esas opciones.');
  const ask = `Propón platos para estos huecos: ${slots.join(', ')}.\nRaciones: ${sv}.${extra ? '\nPetición: ' + extra : ''}`;
  aiGo('Menú de la semana', 'Pensando el menú…', () => aiRun(SK.menu, ctxHome({recipes: true, menu: keep, top: true, recent: true}), ask, 'menu', {effort: 'medium', max: 9000}), (r, set) => {
    const ps = (r.platos || []).filter(p => p && p.n && p.dia >= 0 && p.dia <= 6 && (p.comida === 'co' || p.comida === 'ce'));
    UI.aiMenu = {w, ps, sv};
    set(`${r.nota ? `<div class="ai-note">${ic('spark')}<p>${esc(r.nota)}</p></div>` : ''}<div class="mprev">${Array.from({length: 7}, (_, d) => { const ds = ps.filter(p => p.dia === d); return ds.length ? `<div class="mp-d"><b>${DOWL[d]}</b>${ds.sort((a, b) => a.comida === 'co' ? -1 : b.comida === 'co' ? 1 : 0).map(p => `<span>${p.comida === 'co' ? '☀️' : '🌙'} ${esc(p.e || '🍽️')} ${esc(p.n)}</span>`).join('')}</div>` : ''; }).join('')}</div>`);
    sheetFoot(`<button class="btn ghost" data-act="ai-menu">Otra propuesta</button><span class="sp"></span><button class="btn pri" data-act="ai-menu-apply">${ic('check')} Poner este menú</button>`);
  });
}
function applyDishes(ps, defSv){
  for(const p of ps){
    let r = S.recipes.find(x => sameName(x.n, p.n));
    const ing = (p.ing || []).map(cleanItem).filter(Boolean).map(g => ({n: g.n, q: g.q, u: g.u, e: g.e, c: g.c}));
    if(!r){ r = {id: uid(), n: cap1(p.n), e: p.e || '🍽️', sv: p.sv || defSv || 2, ing}; S.recipes.push(r); }
    else if(!(r.ing || []).length && ing.length){ r.ing = ing; r.sv = p.sv || r.sv || defSv; }
    p._r = r;
  }
}
Object.assign(ACT, {
  'ai-menu': () => aiMenuOpen(),
  'ai-menu-go': () => aiMenuGo(),
  'ai-menu-apply': () => {
    const M = UI.aiMenu; if(!M) return closeSheet();
    applyDishes(M.ps, M.sv);
    S.menu[M.w] = Object.assign({}, S.menu[M.w] || {});
    for(const p of M.ps) S.menu[M.w][p.dia + p.comida] = {n: p._r.n, e: p._r.e, r: p._r.id, sv: p.sv || M.sv};
    UI.week = M.w; closeSheet(); location.hash = '#menu'; commit();
    toast(`🍽️ Menú puesto. Pulsa «Ingredientes a la lista» cuando quieran.`);
  },
});
/* calcula los ingredientes de los platos que no los tienen; devuelve true si se puede seguir */
function aiFillDishes(dishes){
  return new Promise(resolve => {
    const names = [...new Map(dishes.map(x => [sing(x.n), x])).values()];
    aiGo('Ingredientes del menú', `Calculando los ingredientes de ${names.length} ${names.length === 1 ? 'plato' : 'platos'}…`, () => aiRun(SK.dish, ctxHome({list: false}), 'Platos: ' + names.map(x => `${x.n} (${x.sv || Math.max(2, S.people.length)} raciones)`).join('; '), 'platos', {catalog: true, max: 6000}), (r, set) => {
      applyDishes((r.platos || []).filter(p => p && p.n), Math.max(2, S.people.length));
      save(); closeSheet(); resolve(true);
    });
    const obs = setInterval(() => { if(!sheetOpen()){ clearInterval(obs); resolve(false); } }, 400);
  }).then(ok => { if(ok) render(); return ok; });
}
Object.assign(ACT, {
  'ai-rec': () => {
    recRead(); const R = UI.rec; if(!R || !R.n) return toast('Pon primero el nombre del plato.');
    const btn = $('[data-act="ai-rec"]'); if(btn){ btn.disabled = true; btn.innerHTML = ic('spark') + ' Pensando…'; }
    aiRun(SK.dish, ctxHome({list: false}), `Plato: ${R.n} (${R.sv || 2} raciones).${R.ing.length ? ' Ya apuntado: ' + R.ing.map(g => g.n).join(', ') + '. Revísalo y complétalo.' : ''}`, 'platos', {catalog: true, max: 3000}).then(r => {
      const p = (r.platos || [])[0]; if(!p || !UI.rec) return;
      UI.rec.ing = (p.ing || []).map(cleanItem).filter(Boolean).map(g => ({n: g.n, q: g.q, u: g.u, e: g.e, c: g.c}));
      if(p.e && (!UI.rec.e || UI.rec.e === '🍽️')){ UI.rec.e = p.e; UI.edit.e = p.e; }
      sheetBody(recBody());
    }).catch(e => { toast(esc(e.message)); if(btn){ btn.disabled = false; btn.innerHTML = ic('spark') + ' Rellenar ingredientes con IA'; } });
  },
});

Object.assign(ACT, {
  'ai-steps': () => {
    recRead(); const R = UI.rec; if(!R || !R.n) return toast('Pon primero el nombre del plato.');
    const btn = $('[data-act="ai-steps"]'); if(btn){ btn.disabled = true; btn.innerHTML = ic('spark') + ' Escribiendo la receta…'; }
    aiRun(SK.steps, ctxHome({list: false, pantry: false}), `Plato: ${R.n} (${R.sv || 2} raciones). Ingredientes: ${R.ing.map(g => g.n + (g.q ? ' ' + qtyTxt(g.q, g.u) : '')).join(', ') || 'los habituales'}.`, 'receta', {max: 3000}).then(r => {
      if(!UI.rec) return; UI.rec.st = (r.pasos || []).filter(Boolean).map(String); UI.rec.tm = r.tiempo || ''; sheetBody(recBody());
    }).catch(e => { toast(esc(e.message)); if(btn){ btn.disabled = false; btn.innerHTML = ic('spark') + ' Receta paso a paso'; } });
  },
});

/* ---------- ¿qué cocinamos? ---------- */
Object.assign(ACT, {
  'ai-cook': () => aiGo('¿Qué cocinamos hoy?', 'Mirando lo que hay en casa…', () => aiRun(SK.cook, ctxHome({recent: true, recipes: true}), '¿Qué podemos cocinar hoy?', 'ideas', {effort: 'medium'}), (r, set) => {
    UI.aiIdeas = (r.ideas || []).filter(x => x && x.n);
    set(`<div class="ideas">${UI.aiIdeas.map((x, k) => `<div class="idea"><div class="ih"><span class="ie">${esc(x.e || '🍳')}</span><b>${esc(x.n)}</b>${x.tiempo ? `<small>${ic('clock')} ${esc(x.tiempo)}</small>` : ''}</div><p>${esc(x.por_que || '')}</p>${(x.falta || []).length ? `<div class="if">Falta: ${x.falta.map(f => esc(f.n)).join(', ')}</div><button class="btn sm" data-act="idea-add" data-k="${k}">${ic('cart')} Añadir lo que falta</button>` : '<div class="if ok">Tienen todo 👌</div>'}<button class="btn sm ghost" data-act="idea-menu" data-k="${k}">Ponerlo hoy en el menú</button></div>`).join('')}</div>`);
    sheetFoot('<button class="btn wide" data-act="sheet-close">Cerrar</button>');
  }),
  'idea-add': el => { const x = UI.aiIdeas[+el.dataset.k]; if(!x) return; const r = addParsed((x.falta || []).map(cleanItem).filter(Boolean), 'ai'); commit({fast: true}); toast(addMsg(r)); el.disabled = true; el.textContent = 'Añadido'; },
  'idea-menu': el => {
    const x = UI.aiIdeas[+el.dataset.k]; if(!x) return;
    const t = today(), w = monday(t), d = diffD(w, t), slot = d + (new Date().getHours() < 16 ? 'co' : 'ce');
    const r = recipeFor(x.n, x.e); S.menu[w] = Object.assign({}, S.menu[w] || {}, {[slot]: {n: r.n, e: r.e, r: r.id, sv: Math.max(2, S.people.length)}});
    commit(); toast(`${esc(x.e || '🍽️')} ${esc(x.n)} en el menú de hoy`); el.disabled = true;
  },
});

/* ---------- preguntas sobre los gastos ---------- */
function mdLite(s){ return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>'); }
async function aiAsk(q){
  q = (q || '').trim(); if(!q) return toast('Escribe tu pregunta.');
  aiGo('Pregunta', 'Mirando sus compras…', async () => {
    const sys = [SK.base, SK.ask, 'DATOS DE LA CASA:\n' + ctxHome({pantry: false, list: false}) + '\n\n' + ctxTrips()].join('\n\n');
    const j = await aiCall({system: sys, messages: [{role: 'user', content: q}], max: 6000, effort: 'medium'});
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  }, (txt, set) => {
    set(`<div class="ai-q">${esc(q)}</div><div class="ai-a">${mdLite(txt || 'Sin respuesta.')}</div><div class="ai-say"><input class="inp" id="ai-q2" placeholder="Otra pregunta…" data-enter="ai-ask2"></div>`);
    sheetFoot(`<button class="btn" data-act="sheet-close">Cerrar</button><span class="sp"></span><button class="btn pri" data-act="ai-ask2">${ic('spark')} Preguntar</button>`);
  });
}
Object.assign(ACT, {
  'ai-ask': () => aiAsk(($('#ask-q') || {}).value),
  'ai-ask2': () => aiAsk(($('#ai-q2') || {}).value),
  'ai-ask-open': () => { openSheet({title: ic('spark') + ' Pregunta', cls: 'ai-sh', body: `<div class="ai-w"><div class="ai-say"><input class="inp" id="ai-q2" placeholder="¿Cuánto gastamos al mes en Mercadona?" data-enter="ai-ask2"></div><div class="chips wrap">${['¿Cuánto llevamos gastado este mes?', '¿Dónde nos sale más barata la compra?', '¿Qué productos han subido de precio?', '¿Cuánto gastamos de media por semana?'].map(t => `<button class="chip" data-act="ai-ask-chip">${t}</button>`).join('')}</div></div>`, foot: `<button class="btn pri wide" data-act="ai-ask2">${ic('spark')} Preguntar</button>`}); },
  'ai-ask-chip': el => aiAsk(el.textContent),
});

/* ---------- clasificar en segundo plano lo que no está en el catálogo ---------- */
let AI_CLS_T = null;
function aiClassifyLater(){
  if(!aiOn()) return;
  clearTimeout(AI_CLS_T);
  AI_CLS_T = setTimeout(async () => {
    const its = S.items.filter(i => i.guess && !i.cart).slice(0, 25); if(!its.length) return;
    try{
      const r = await aiRun(SK.classify, '', 'Productos:\n' + its.map((i, k) => k + '. ' + i.n).join('\n'), 'clasificar', {model: AI_FAST, catalog: true});
      let n = 0;
      for(const x of r.items || []){ const i = its[x.i]; if(!i || !S.items.includes(i)) continue; if(CAT_MAP[x.c]) i.c = x.c; if(x.e) i.e = x.e; if(x.n && x.n.length < 40) i.n = cap1(x.n); i.guess = 0; n++;
        if(!allProducts().some(p => sameName(p.n, i.n))) S.catalog.unshift({id: 'c' + uid(), n: i.n, e: i.e, c: i.c, u: '', al: []}); }
      if(n){ S.catalog = S.catalog.slice(0, 400); commit({quiet: false}); }
    }catch(e){ console.warn('clasificar', e); }
  }, 1200);
}

/* ---------- ajustes ---------- */
function aiSection(){
  const c = aiCfg(), U = (c.usage || {})[today().slice(0, 7)] || {in: 0, out: 0, n: 0};
  return `<section class="card"><h3>${ic('spark')} Asistente con IA ${c.key ? '<span class="ok-t">· activado</span>' : ''}</h3>
    <p class="dim">Dictar la compra, leer fotos de listas, neveras, recetas y tickets, proponer el menú y responder preguntas sobre sus gastos. Usa la API de Claude con tu clave; la clave se queda solo en este móvil.</p>
    ${field('Clave de la API de Anthropic', `<input class="inp" id="ai-key" type="password" autocomplete="off" spellcheck="false" placeholder="${c.key ? 'Guardena · ' + esc(c.key.slice(0, 7)) + '…' + esc(c.key.slice(-4)) : 'sk-ant-…'}">`)}
    ${field('Modelo', `<select class="inp" id="ai-model" data-ch="ai-model">${AI_MODELS.map(([v, n]) => `<option value="${v}" ${(c.model || AI_MODELS[0][0]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}
    <div class="row-btns"><button class="btn sm pri" data-act="ai-key-save">Guardar clave</button>${c.key ? `<button class="btn sm" data-act="ai-key-test">Probar</button><button class="btn sm ghost" data-act="ai-key-del">Quitar</button>` : `<a class="btn sm ghost" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">Conseguir una clave</a>`}</div>
    <div class="note">Se paga aparte, por uso (céntimos por consulta). Para apuntar rápido usa el modelo Haiku, que es el más barato. Este mes: <b>${U.n}</b> consultas.</div></section>`;
}
Object.assign(ACT, {
  'ai-key-save': () => { const v = ($('#ai-key').value || '').trim(); if(!v) return toast('Pega tu clave primero.'); if(!/^sk-ant-/.test(v)) return toast('Esa no parece una clave de Anthropic (empiezan por sk-ant-).'); const c = aiCfg(); c.key = v; aiPut(c); render(); toast('Clave guardada en este móvil.'); },
  'ai-key-del': () => { const c = aiCfg(); delete c.key; aiPut(c); render(); toast('Clave quitada de este móvil.'); },
  'ai-key-test': async el => { el.disabled = true; el.textContent = 'Probando…'; try{ await aiCall({system: 'Responde solo: OK', messages: [{role: 'user', content: 'Prueba'}], max: 64, effort: 'low', allowCut: true, model: AI_FAST}); toast('Conexión correcta con la IA ✨'); }catch(e){ toast(esc(e.message)); } render(); },
});
Object.assign(CH, {'ai-model': el => { const c = aiCfg(); c.model = el.value; aiPut(c); }});
