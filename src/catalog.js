
/* ============================================================
   Cesta · catálogo de productos y pasillos
   Formato de cada línea: emoji|Nombre|sinónimos separados por coma|unidad habitual
   ============================================================ */
const CATS = [
  {id:'fru', n:'Frutas y verduras', e:'🥦', col:'#2e9e5b'},
  {id:'pan', n:'Panadería', e:'🥖', col:'#c98a3d'},
  {id:'car', n:'Carne', e:'🥩', col:'#d4544d'},
  {id:'pes', n:'Pescado y marisco', e:'🐟', col:'#2f86c9'},
  {id:'cha', n:'Charcutería y quesos', e:'🧀', col:'#d99a1e'},
  {id:'lac', n:'Lácteos y huevos', e:'🥛', col:'#5f84d1'},
  {id:'des', n:'Despensa', e:'🥫', col:'#b06c3b'},
  {id:'dul', n:'Desayuno, dulces y snacks', e:'🍪', col:'#c75b8e'},
  {id:'beb', n:'Bebidas', e:'🥤', col:'#159a9a'},
  {id:'con', n:'Congelados', e:'🧊', col:'#3aa7d4'},
  {id:'hig', n:'Higiene y cuidado', e:'🧴', col:'#8a69d4'},
  {id:'lim', n:'Limpieza y hogar', e:'🧽', col:'#3c9d8f'},
  {id:'mas', n:'Mascotas', e:'🐾', col:'#9a7b5a'},
  {id:'far', n:'Farmacia', e:'💊', col:'#d9667a'},
  {id:'otr', n:'Otros', e:'🛍️', col:'#7a8596'},
];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));
const CAT_IDS = CATS.map(c => c.id);
const catOf = id => CAT_MAP[id] || CAT_MAP.otr;

const CATALOG_TXT = {
fru: `🍌|Plátanos|platano,banana,bananas|ud
🍎|Manzanas|manzana|kg
🍐|Peras|pera|kg
🍊|Naranjas|naranja|kg
🍊|Mandarinas|mandarina|kg
🍋|Limones|limon,lima,limas|ud
🍇|Uvas|uva|kg
🍓|Fresas|fresa,fresones|bandeja
🫐|Arándanos|arandano,frutos rojos|bandeja
🍉|Sandía|sandia|ud
🍈|Melón|melon|ud
🍍|Piña|pina|ud
🥝|Kiwis|kiwi|ud
🍑|Melocotones|melocoton,nectarina,nectarinas|kg
🥭|Mango|mangos|ud
🍒|Cerezas|cereza|kg
🥑|Aguacates|aguacate,palta|ud
🍅|Tomates|tomate,tomates cherry,cherry|kg
🥔|Patatas|patata,papas,papa|kg
🧅|Cebollas|cebolla,cebolleta|kg
🧄|Ajos|ajo,cabeza de ajo|ud
🥕|Zanahorias|zanahoria|kg
🥦|Brócoli|brocoli,brocolis|ud
🥬|Lechuga|lechugas,lechuga iceberg,cogollos|ud
🥗|Ensalada en bolsa|canonigos,rucula,mezclum,ensalada|bolsa
🥒|Pepino|pepinos|ud
🥒|Calabacín|calabacin,calabacines|ud
🫑|Pimientos|pimiento,pimiento rojo,pimiento verde|ud
🍆|Berenjena|berenjenas|ud
🌽|Maíz|maiz,mazorca|ud
🍄|Champiñones|champinon,champiñon,setas|bandeja
🥬|Espinacas|espinaca|bolsa
🫛|Judías verdes|judias verdes,judia verde|kg
🍠|Boniato|boniatos,batata|kg
🎃|Calabaza|calabazas|ud
🌿|Perejil|cilantro,hierbas frescas,albahaca|ud
🥬|Puerros|puerro|ud
🫚|Jengibre|jengibre fresco|ud
🍌|Plátano macho|platano verde,platano para freir|ud`,
pan: `🥖|Pan|barra de pan,barra,baguette,pan del dia|ud
🍞|Pan de molde|pan bimbo,pan de sandwich,pan integral|paquete
🥐|Croissants|croissant,cruasanes,cruasan|paquete
🫓|Tortillas de trigo|wraps,wrap,fajitas|paquete
🍔|Pan de hamburguesa|panes de hamburguesa|paquete
🌭|Pan de perrito|pan de hot dog|paquete
🥨|Picos de pan|picos,colines,regañas|paquete`,
car: `🍗|Pechuga de pollo|pechugas de pollo,filetes de pollo,pechuga,pollo|kg
🍗|Muslos de pollo|contramuslos,muslos,alitas,alas de pollo|kg
🐔|Pollo entero|pollo asado,pollo de corral|ud
🥩|Filetes de ternera|ternera,filete,filetes,bistec|kg
🥩|Carne picada|carne molida,picada|kg
🍖|Lomo de cerdo|lomo,cinta de lomo,cerdo|kg
🍖|Chuletas|chuleta,chuletas de cerdo|kg
🍖|Costillas|costilla,costillas de cerdo|kg
🥓|Bacon|beicon,panceta|paquete
🌭|Salchichas|salchicha,frankfurt|paquete
🍔|Hamburguesas|hamburguesa,burger meat|paquete
🦃|Filetes de pavo|pavo|kg
🐑|Cordero|chuletas de cordero|kg
🍢|Pinchos morunos|pinchos|bandeja`,
pes: `🐟|Merluza|merluzas,lomos de merluza|kg
🍣|Salmón|salmon,lomos de salmon|kg
🐟|Bacalao|bacalao fresco,bacalao desalado|kg
🐟|Dorada|doradas|ud
🐟|Lubina|lubinas|ud
🍤|Gambas|langostinos,gamba,camarones|kg
🦑|Calamares|calamar,chipirones,sepia|kg
🐙|Pulpo|pulpo cocido|kg
🦪|Mejillones|mejillon,almejas|kg
🐟|Sardinas|boquerones,sardina|kg`,
cha: `🍖|Jamón serrano|jamon,jamon serrano,jamon iberico|paquete
🥓|Jamón cocido|jamon york,jamon dulce,york|paquete
🦃|Pechuga de pavo|pavo en lonchas,fiambre de pavo|paquete
🌭|Chorizo|chorizos|paquete
🍕|Salchichón|salchichon,fuet,embutido|paquete
🧀|Queso en lonchas|queso de sandwich,lonchas de queso|paquete
🧀|Queso rallado|queso para pizza,rallado|bolsa
🧀|Queso fresco|queso burgos,requeson|ud
🧀|Mozzarella|mozarella,burrata|ud
🧀|Queso curado|queso manchego,queso semicurado,queso|ud
🫙|Hummus|humus|ud
🥟|Masa de empanada|hojaldre,masa de pizza,masa quebrada|ud`,
lac: `🥛|Leche|leche entera,leche semidesnatada,leche desnatada,brick de leche|L
🥛|Leche sin lactosa|leche deslactosada|L
🌾|Bebida de avena|leche de avena,bebida vegetal,leche de almendras,bebida de soja|L
🥚|Huevos|huevo,docena de huevos|docena
🧈|Mantequilla|margarina|ud
🥣|Yogures|yogur,yogurt,yogures naturales|pack
🥣|Yogur griego|griego,yogur proteico,skyr|pack
🍮|Natillas|flan,flanes,postres|pack
🥛|Nata para cocinar|nata,nata liquida,crema de leche|ud
🥛|Kéfir|kefir|ud
🧀|Queso crema|philadelphia,queso untar|ud`,
des: `🍝|Pasta|espaguetis,macarrones,tallarines,spaghetti,penne,fusilli|paquete
🍚|Arroz|arroz blanco,arroz basmati,arroz bomba|kg
🫘|Garbanzos|garbanzo|bote
🫘|Lentejas|lenteja|bote
🫘|Alubias|judias,frijoles,caraotas,caraotas negras|bote
🫓|Harina de maíz|harina pan,harina para arepas,harina precocida|kg
🌾|Harina de trigo|harina,harina de reposteria|kg
🫒|Aceite de oliva|aceite,aove,aceite de oliva virgen|L
🌻|Aceite de girasol|aceite de girasol|L
🧂|Sal|sal fina,sal gorda|ud
🍬|Azúcar|azucar,edulcorante,stevia|kg
🥫|Tomate frito|tomate frito,salsa de tomate|bote
🥫|Tomate triturado|tomate natural,tomate en lata|lata
🐟|Atún en lata|atun,atun en aceite,bonito|pack
🌽|Maíz dulce|maiz dulce,maiz en lata|lata
🫒|Aceitunas|aceituna,olivas|bote
🥣|Caldo|caldo de pollo,caldo de verduras,pastillas de caldo,avecrem|ud
🌶️|Especias|oregano,pimenton,comino,pimienta,curry,canela|ud
🍶|Vinagre|vinagre de jerez,vinagre de vino|ud
🫙|Mayonesa|mayo,alioli|bote
🍅|Kétchup|ketchup,catsup|bote
🌭|Mostaza|mostaza dijon|bote
🍜|Fideos|fideo,fideos de sopa,noodles|paquete
🍞|Pan rallado|pan molido,rebozado|paquete
🍫|Levadura|levadura quimica,impulsor|ud
🍝|Salsa para pasta|salsa boloñesa,pesto,salsa carbonara|bote
🥫|Legumbres cocidas|legumbres|bote
🍖|Conservas|conserva,mejillones en lata,berberechos,sardinas en lata|lata
🧂|Sésamo|semillas,chia,semillas de chia|ud
🍲|Sopa de sobre|sopa|ud`,
dul: `☕|Café|cafe,cafe molido,capsulas de cafe,cafe soluble,nespresso|paquete
🍵|Té e infusiones|te,infusion,manzanilla,poleo|caja
🥣|Cereales|cereal,muesli,granola,corn flakes|caja
🌾|Copos de avena|avena,porridge|paquete
🍪|Galletas|galleta,galletas maria,cookies|paquete
🍫|Chocolate|tableta de chocolate,chocolate negro,bombones|ud
🍫|Cacao en polvo|cola cao,colacao,nesquik,cacao|bote
🍯|Miel|miel de flores|bote
🍓|Mermelada|confitura|bote
🧁|Magdalenas|bolleria,bizcocho,donuts,dulces|paquete
🥔|Patatas fritas|patatas de bolsa,chips,snacks|bolsa
🍿|Palomitas|palomitas de microondas|paquete
🥜|Frutos secos|almendras,nueces,cacahuetes,anacardos,pistachos|bolsa
🥜|Crema de cacahuete|mantequilla de cacahuete|bote
🍬|Golosinas|gominolas,caramelos,chuches,chicles|bolsa
🍘|Tortitas de arroz|tortitas,tortitas de maiz|paquete
🧇|Tortitas para sartén|crepes,gofres,pancakes|paquete
🍫|Barritas|barritas de cereales,barritas energeticas,barritas proteicas|pack`,
beb: `💧|Agua|agua mineral,garrafa de agua,botellas de agua|pack
🥤|Refrescos|refresco,cola,coca cola,fanta,aquarius,tonica,gaseosa|pack
🧃|Zumo|zumo de naranja,zumos,nectar|L
🍺|Cerveza|cervezas,birra,latas de cerveza|pack
🍷|Vino|vino tinto,vino blanco,vinos,albariño,rioja|botella
🍾|Cava|champan,espumoso,sidra|botella
🥤|Bebida isotónica|isotonica,aquarius,powerade,gatorade|botella
⚡|Bebida energética|red bull,monster,energetica|lata
🥃|Licores|ron,ginebra,whisky,vodka,licor|botella
🥛|Batidos|batido,batido de chocolate|pack`,
con: `🍕|Pizza|pizzas,pizza congelada|ud
🧊|Hielo|bolsa de hielo,cubitos|bolsa
🍦|Helado|helados,polos,tarrina|ud
🥦|Verduras congeladas|menestra,salteado de verduras,guisantes|bolsa
🍟|Patatas congeladas|patatas fritas congeladas,patatas para freir|bolsa
🐟|Pescado congelado|merluza congelada,varitas de pescado,palitos de pescado|bolsa
🍗|Nuggets|nuggets de pollo,empanados,san jacobos|bolsa
🥟|Croquetas|croqueta,empanadillas|bolsa
🍤|Marisco congelado|gambas congeladas,langostinos congelados|bolsa`,
hig: `🧻|Papel higiénico|papel de baño,rollos de papel|paquete
🧴|Champú|champu,shampoo|ud
🧴|Acondicionador|suavizante de pelo,mascarilla de pelo|ud
🧼|Gel de ducha|gel,gel de baño|ud
🧼|Jabón de manos|jabon,jabon liquido|ud
🪥|Pasta de dientes|dentifrico,colgate,pasta dental|ud
🪥|Cepillo de dientes|cepillos de dientes,recambios cepillo|ud
🧴|Desodorante|desodorantes|ud
🪒|Cuchillas de afeitar|cuchillas,maquinillas,espuma de afeitar|paquete
🧴|Crema hidratante|crema,crema corporal,crema de manos|ud
☀️|Protector solar|crema solar,protector|ud
🌸|Compresas y tampones|compresas,tampones,salvaslips|paquete
🤧|Pañuelos|clinex,kleenex,pañuelos de papel|paquete
🧻|Toallitas|toallitas humedas,toallitas desmaquillantes|paquete
🦻|Bastoncillos|algodon,discos desmaquillantes|paquete
🧴|Enjuague bucal|colutorio,listerine,seda dental|ud`,
lim: `🧺|Detergente|detergente ropa,jabon de ropa,capsulas lavadora|ud
🌸|Suavizante|suavizante de ropa|ud
🍽️|Lavavajillas|pastillas lavavajillas,fairy,jabon de platos|ud
🧹|Friegasuelos|fregasuelos,limpiador de suelos|ud
🧽|Estropajos|estropajo,esponjas|paquete
🧻|Papel de cocina|rollo de cocina,papel absorbente|paquete
🗑️|Bolsas de basura|bolsas basura|rollo
🧴|Lejía|lejia,cloro|ud
🧴|Limpiador multiusos|multiusos,desengrasante,limpiahogar|ud
🧽|Bayetas|bayeta,trapos,microfibra|paquete
✨|Limpiacristales|limpia cristales|ud
🧤|Guantes de limpieza|guantes|ud
🧻|Papel de aluminio|papel albal,film transparente,papel de horno|rollo
💡|Bombillas|bombilla|ud
🔋|Pilas|pila,baterias|paquete
🌬️|Ambientador|ambientadores,velas|ud
🧴|Quitagrasas|antical,limpiador baño,wc,pato wc|ud`,
mas: `🐶|Pienso para perro|comida de perro,pienso perro|bolsa
🐱|Pienso para gato|comida de gato,pienso gato|bolsa
🥫|Comida húmeda mascota|latas perro,latas gato,sobres gato|pack
🐾|Arena para gato|arena gato,arena|bolsa
🦴|Premios mascota|snacks perro,huesos,chuches perro|paquete
🧻|Empapadores|bolsas para cacas,bolsas perro|paquete`,
far: `🩹|Tiritas|tirita,apositos|caja
💊|Paracetamol|gelocatil,dolocatil|caja
💊|Ibuprofeno|ibuprofen|caja
💊|Vitaminas|multivitaminico,vitamina c,vitamina d|bote
🤒|Termómetro|termometro|ud
💧|Suero fisiológico|suero,suero fisiologico,monodosis|caja
🧴|Gel desinfectante|gel hidroalcoholico,alcohol,agua oxigenada,betadine|ud
😷|Mascarillas|mascarilla|caja
👁️|Líquido de lentillas|lentillas,liquido lentillas|ud`,
};
const UNITS = [['', 'Sin unidad'], ['ud', 'ud'], ['kg', 'kg'], ['g', 'g'], ['L', 'L'], ['ml', 'ml'], ['paquete', 'paquete'], ['pack', 'pack'], ['bote', 'bote'], ['lata', 'lata'], ['botella', 'botella'], ['bolsa', 'bolsa'], ['bandeja', 'bandeja'], ['caja', 'caja'], ['docena', 'docena'], ['rollo', 'rollo']];
const UNIT_PL = {ud:'ud', kg:'kg', g:'g', L:'L', ml:'ml', paquete:'paquetes', pack:'packs', bote:'botes', lata:'latas', botella:'botellas', bolsa:'bolsas', bandeja:'bandejas', caja:'cajas', docena:'docenas', rollo:'rollos'};

/* ---------- índice de búsqueda ---------- */
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
// singular aproximado, palabra a palabra: «tomates» → «tomate», «limones» → «limon», «nueces» → «nuez»
const sing1 = w => w.length > 4 && /ces$/.test(w) ? w.slice(0, -3) + 'z' : w.length > 4 && /[^aeiou]es$/.test(w) && !/(ses|res|les)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w;
const sing = s => norm(s).split(' ').map(sing1).join(' ');
const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'en', 'y', 'un', 'una', 'unos', 'unas', 'al', 'a']);
const CATALOG = [];
for(const [c, txt] of Object.entries(CATALOG_TXT)){
  for(const line of txt.split('\n')){
    const [e, n, al, u] = line.split('|');
    if(!n) continue;
    CATALOG.push({id: 'k' + CATALOG.length, n, e, c, u: u || '', al: (al || '').split(',').map(s => s.trim()).filter(Boolean), base: true});
  }
}
/* claves de cada producto (nombre y sinónimos, en singular y sin acentos) */
function keysOf(p){ return [p.n].concat(p.al || []).map(sing).filter(Boolean); }
