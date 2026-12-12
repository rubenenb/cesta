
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
  {id:'pre', n:'Platos preparados', e:'🍱', col:'#e07b39'},
  {id:'hig', n:'Higiene y cuidado', e:'🧴', col:'#8a69d4'},
  {id:'bbe', n:'Bebé', e:'🍼', col:'#e58fb1'},
  {id:'lim', n:'Limpieza y hogar', e:'🧽', col:'#3c9d8f'},
  {id:'mas', n:'Mascotas', e:'🐾', col:'#9a7b5a'},
  {id:'far', n:'Farmacia', e:'💊', col:'#d9667a'},
  {id:'otr', n:'Otros', e:'🛍️', col:'#7a8596'},
];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.id, c]));
const CAT_IDS = CATS.map(c => c.id);
const catOf = id => CAT_MAP[id] || CAT_MAP.otr;

const CATALOG_TXT = {
fru: `# Fruta
🍌|Plátanos|platano,banana,bananas,cambur,cambures|kg
🍎|Manzanas|manzana,manzana golden,manzana fuji|kg
🍐|Peras|pera,pera conferencia|kg
🍊|Naranjas|naranja,naranjas de zumo|kg
🍊|Mandarinas|mandarina,clementinas|kg
🍋|Limones|limon|ud
🍈|Limas|lima|ud
🍇|Uvas|uva|kg
🍓|Fresas|fresa,fresones|bandeja
🫐|Arándanos|arandano|bandeja
🍒|Frambuesas|frambuesa,moras,frutos rojos|bandeja
🍉|Sandía|sandia,patilla|ud
🍈|Melón|melon|ud
🍍|Piña|pina|ud
🥝|Kiwis|kiwi|ud
🍑|Melocotones|melocoton,durazno,duraznos|kg
🍑|Nectarinas|nectarina,paraguayos,paraguayo|kg
🍑|Albaricoques|albaricoque|kg
🟣|Ciruelas|ciruela|kg
🥭|Mango|mangos|ud
🍒|Cerezas|cereza,picotas|kg
🥑|Aguacates|aguacate,palta|ud
🥥|Coco|cocos|ud
🍈|Papaya|lechosa|ud
🟤|Higos|higo,brevas|bandeja
🍎|Granada|granadas|ud
🟠|Caquis|caqui,persimon|kg
🟡|Maracuyá|parchita,fruta de la pasion|ud
🍊|Pomelo|pomelos,toronja|ud
🍌|Plátano macho|platano verde,platano maduro,platano para freir,topocho|ud
# Verdura
🍅|Tomates|tomate,tomate de ensalada,tomate pera,tomate rama|kg
🍅|Tomates cherry|cherry,cherrys|bandeja
🥔|Patatas|patata,papas,papa|kg
🧅|Cebollas|cebolla|kg
🧅|Cebolla morada|cebolla roja|ud
🧅|Cebolletas|cebolleta,cebollin,cebollino|ud
🧄|Ajos|ajo,cabeza de ajo|ud
🥕|Zanahorias|zanahoria|kg
🥦|Brócoli|brocoli,brocolis|ud
🥦|Coliflor|coliflores|ud
🥬|Lechuga|lechugas,lechuga iceberg,lechuga romana|ud
🥬|Cogollos|cogollo|paquete
🥗|Ensalada en bolsa|canonigos,rucula,mezclum,ensalada|bolsa
🥒|Pepino|pepinos|ud
🥒|Calabacín|calabacin,calabacines|ud
🫑|Pimientos|pimiento,pimiento rojo,pimiento verde,pimenton fresco|ud
🌶️|Pimientos de Padrón|pimientos del padron|bolsa
🌶️|Guindillas|guindilla,chile,chiles,aji,aji dulce,jalapeños|ud
🍆|Berenjena|berenjenas|ud
🌽|Maíz|maiz,mazorca,mazorcas,jojoto|ud
🍄|Champiñones|champinon,champiñon|bandeja
🍄|Setas|seta,shiitake,portobello|bandeja
🥬|Espinacas|espinaca|bolsa
🥬|Acelgas|acelga|ud
🥬|Repollo|col,lombarda|ud
🥬|Kale|col rizada|bolsa
🫛|Judías verdes|judias verdes,judia verde,vainitas|kg
🫛|Guisantes frescos||kg
🍠|Boniato|boniatos,batata,camote|kg
🎃|Calabaza|calabazas,auyama|ud
🥬|Puerros|puerro,ajoporro|ud
🥬|Apio|apio españa,celeri|ud
🌱|Espárragos|esparrago,esparragos trigueros|ud
🌱|Alcachofas|alcachofa|kg
🟣|Remolacha|remolachas|ud
⚪|Nabos|nabo,rabanos,rabanitos|ud
🥔|Yuca|mandioca|kg
🫚|Jengibre|jengibre fresco|ud
# Hierbas frescas
🌿|Perejil||ud
🌿|Cilantro||ud
🌿|Albahaca||ud
🌿|Hierbabuena|menta|ud
🌿|Romero|tomillo,eneldo|ud
🌱|Brotes|germinados,brotes de soja|bandeja`,
pan: `# Pan
🥖|Pan|barra de pan,barra,baguette,pan del dia,canilla|ud
🍞|Pan de molde|pan bimbo,pan de sandwich|paquete
🍞|Pan integral|pan de centeno,pan de semillas|ud
🥯|Pan de pueblo|hogaza,pan gallego,chapata|ud
🍔|Pan de hamburguesa|panes de hamburguesa|paquete
🌭|Pan de perrito|pan de hot dog|paquete
🫓|Pan de pita|pita,pan arabe|paquete
🫓|Tortillas de trigo|wraps,wrap,fajitas|paquete
🌮|Tortillas de maíz|tortillas para tacos|paquete
🍞|Pan tostado|biscotes,tostadas|paquete
🥨|Picos de pan|picos,colines,regañas|paquete
🥯|Bagels|bagel|paquete
# Bollería
🥐|Croissants|croissant,cruasanes,cruasan|paquete
🍩|Donuts|donut,donas,rosquillas|paquete
🧁|Magdalenas|magdalena,muffins,bolleria|paquete
🥐|Napolitanas|napolitana,caracolas,palmeras|paquete
🍰|Bizcocho|bizcochos,sobaos,ensaimadas|ud
🥧|Empanada|empanada gallega|ud
🍰|Tarta|tartas,pastel,torta|ud`,
car: `# Pollo y pavo
🍗|Pechuga de pollo|pechugas de pollo,filetes de pollo,pechuga,pollo|kg
🍗|Muslos de pollo|contramuslos,muslos|kg
🍗|Alitas de pollo|alitas,alas de pollo|kg
🐔|Pollo entero|pollo asado,pollo de corral|ud
🍗|Pollo troceado|pollo en trozos,jamoncitos|kg
🦃|Filetes de pavo|pavo|kg
🍔|Hamburguesas de pollo|burger de pollo|paquete
# Ternera
🥩|Filetes de ternera|ternera,filete,filetes,bistec|kg
🥩|Entrecot|chuleton,solomillo de ternera,lomo de res|kg
🥩|Carne picada|carne molida,picada|kg
🥩|Carne para guisar|ragout,carne de guiso,morcillo,aguja|kg
🍔|Hamburguesas|hamburguesa,burger meat|paquete
🥩|Falda para mechar|carne mechada,falda|kg
🥩|Albóndigas|albondiga|bandeja
# Cerdo
🍖|Lomo de cerdo|lomo,cinta de lomo,cerdo|kg
🍖|Chuletas|chuleta,chuletas de cerdo|kg
🍖|Costillas|costilla,costillas de cerdo|kg
🍖|Solomillo de cerdo|solomillo|kg
🥓|Bacon|beicon,panceta,tocineta|paquete
🥩|Secreto ibérico|secreto,presa,pluma|kg
🌭|Salchichas|salchicha,frankfurt|paquete
🌭|Salchichas frescas|longaniza,butifarra,chistorra|bandeja
🍖|Codillo|lacon|ud
🥓|Torreznos|chicharron,chicharrones|bandeja
# Otras carnes
🐑|Cordero|chuletas de cordero,paletilla|kg
🐇|Conejo||ud
🍢|Pinchos morunos|pinchos,brochetas|bandeja
🍖|Hígado|higado,casqueria,callos|kg`,
pes: `# Pescado
🐟|Merluza|merluzas,lomos de merluza|kg
🍣|Salmón|salmon,lomos de salmon|kg
🐟|Bacalao|bacalao fresco,bacalao desalado|kg
🐟|Dorada|doradas|ud
🐟|Lubina|lubinas|ud
🐟|Atún fresco|atun rojo,bonito fresco|kg
🐟|Lenguado|gallo,gallos|kg
🐟|Rape|rodaballo|kg
🐟|Trucha|truchas|ud
🐟|Sardinas|sardina|kg
🐟|Boquerones|boqueron,anchoas frescas|kg
🐟|Caballa|jurel|kg
🐟|Pez espada|emperador|kg
🍣|Salmón ahumado|ahumados|paquete
🍥|Surimi|palitos de cangrejo,gulas|paquete
# Marisco
🍤|Gambas|gamba,camarones|kg
🍤|Langostinos|langostino|kg
🦑|Calamares|calamar,chipirones|kg
🦑|Sepia|choco,chocos|kg
🐙|Pulpo|pulpo cocido|kg
🦪|Mejillones|mejillon|kg
🦪|Almejas|almeja,berberechos,navajas|kg
🦀|Marisco|necoras,centollo,buey de mar,cigalas|kg`,
cha: `# Embutido
🍖|Jamón serrano|jamon,jamon iberico|paquete
🥓|Jamón cocido|jamon york,jamon dulce,york|paquete
🦃|Pechuga de pavo|pavo en lonchas,fiambre de pavo|paquete
🌭|Chorizo|chorizos|paquete
🍕|Salchichón|salchichon,fuet,embutido|paquete
🥓|Lomo embuchado|caña de lomo|paquete
🥓|Mortadela|chopped|paquete
🌭|Morcilla|morcillas|ud
🥩|Cecina||paquete
🫙|Paté|pate,sobrasada|ud
🥓|Taquitos de jamón|taquitos,taquitos de bacon,bacon en tiras|paquete
# Quesos
🧀|Queso en lonchas|queso de sandwich,lonchas de queso|paquete
🧀|Queso rallado|queso para pizza,rallado|bolsa
🧀|Queso fresco|queso burgos,requeson|ud
🧀|Mozzarella|mozarella,burrata|ud
🧀|Queso curado|queso manchego,queso semicurado,queso|ud
🧀|Queso tierno|queso de tetilla,queso gallego|ud
🧀|Queso de cabra|rulo de cabra|ud
🧀|Queso azul|roquefort,gorgonzola,cabrales|ud
🧀|Parmesano|grana padano|ud
🧀|Queso feta|feta|ud
🧀|Queso llanero|queso blanco,queso latino,queso de mano,queso para arepas|ud
🧀|Quesitos|babybel|paquete
# Frescos preparados
🫙|Hummus|humus|ud
🥑|Guacamole||ud
🥟|Masa de empanada|hojaldre,masa de pizza,masa quebrada|ud
🍝|Pasta fresca|raviolis,tortellini,ñoquis|paquete`,
lac: `# Leche y bebidas vegetales
🥛|Leche|leche entera,leche semidesnatada,leche desnatada,brick de leche|L
🥛|Leche sin lactosa|leche deslactosada|L
🌾|Bebida de avena|leche de avena|L
🥛|Bebida de almendras|leche de almendras|L
🥛|Bebida de soja|leche de soja,bebida vegetal|L
🥥|Leche de coco||lata
🥛|Leche condensada|leche evaporada|bote
🥛|Leche en polvo||bote
# Huevos y mantequilla
🥚|Huevos|huevo,docena de huevos|docena
🧈|Mantequilla||ud
🧈|Margarina||ud
# Yogures y postres
🥣|Yogures|yogur,yogurt,yogures naturales,yogur natural|pack
🥣|Yogur griego|griego|pack
🥣|Yogur proteico|skyr,yogur de proteinas|pack
🥤|Yogur líquido|actimel,yogur bebible|pack
🥛|Kéfir|kefir|ud
🍮|Natillas||pack
🍮|Flan|flanes|pack
🍮|Arroz con leche|cuajada|pack
🧀|Queso batido|queso cottage,requeson batido|ud
# Nata y untables
🥛|Nata para cocinar|nata,nata liquida,crema de leche|ud
🍦|Nata montada|nata para montar|ud
🧀|Queso crema|philadelphia,queso untar,queso de untar|ud`,
des: `# Pasta, arroz y legumbres
🍝|Pasta|macarrones,penne,fusilli,pasta corta|paquete
🍝|Espaguetis|spaghetti,tallarines|paquete
🍜|Fideos|fideo,fideos de sopa|paquete
🍜|Noodles|ramen,fideos chinos,fideos de arroz|paquete
🍝|Placas de lasaña|lasaña,canelones|paquete
🍚|Arroz|arroz blanco,arroz largo|kg
🍚|Arroz basmati|arroz jazmin,arroz integral|kg
🍚|Arroz redondo|arroz bomba,arroz para paella|kg
🥣|Cuscús|cuscus,quinoa,bulgur|paquete
🫘|Garbanzos|garbanzo|bote
🫘|Lentejas|lenteja|bote
🫘|Alubias|judias,judias blancas,frijoles,fabes|bote
🫘|Caraotas negras|frijoles negros,caraotas,alubias negras|paquete
🥫|Legumbres cocidas|legumbres|bote
# Harinas y repostería
🫓|Harina de maíz|harina pan,harina para arepas,harina precocida|kg
🌾|Harina de trigo|harina,harina de reposteria,harina de fuerza|kg
🌽|Maicena|fecula de maiz|caja
🍞|Pan rallado|pan molido,rebozado|paquete
🧁|Levadura|levadura quimica,impulsor,levadura fresca|ud
🍬|Azúcar|azucar,azucar moreno|kg
🍬|Azúcar glas|azucar glass|paquete
🍯|Edulcorante|stevia,sacarina|ud
🍫|Chocolate para postres|chocolate de cobertura,pepitas de chocolate|ud
🍮|Gelatina|preparado de flan|caja
🌿|Vainilla|esencia de vainilla|ud
🟤|Papelón|panela|ud
# Aceites y condimentos
🫒|Aceite de oliva|aceite,aove,aceite de oliva virgen|L
🌻|Aceite de girasol||L
🧂|Sal|sal fina,sal gorda|ud
🍶|Vinagre|vinagre de jerez,vinagre de vino,vinagre de manzana|ud
🍶|Vinagre balsámico|modena|ud
🌶️|Especias|comino,curry,canela,curcuma,nuez moscada|ud
🌶️|Pimentón|pimenton dulce,pimenton picante|ud
🌿|Orégano|oregano|ud
⚫|Pimienta|pimienta negra|ud
🍃|Laurel||ud
🧄|Ajo en polvo|cebolla en polvo,adobo|ud
🥣|Caldo|caldo de pollo,caldo de verduras,caldo de carne|L
🧊|Pastillas de caldo|avecrem,cubitos de caldo|caja
# Salsas
🥫|Tomate frito|salsa de tomate|bote
🥫|Tomate triturado|tomate natural,tomate en lata|lata
🍅|Tomate concentrado|pasta de tomate|lata
🫙|Mayonesa|mayo,alioli|bote
🍅|Kétchup|ketchup,catsup|bote
🌭|Mostaza|mostaza dijon|bote
🍝|Salsa para pasta|boloñesa,pesto,carbonara|bote
🥢|Salsa de soja|soja,teriyaki|ud
🌶️|Salsa picante|tabasco,sriracha|ud
🍖|Salsa barbacoa|bbq|ud
🥗|Salsa para ensalada|salsa cesar,salsa de yogur|ud
🧄|Salsa de ajo|salsa rosa,guasacaca|ud
# Conservas
🐟|Atún en lata|atun,atun en aceite,bonito|pack
🐟|Sardinas en lata|sardinillas,caballa en lata|lata
🦪|Mejillones en lata|berberechos en lata,conservas|lata
🐟|Anchoas|anchoa|lata
🌽|Maíz dulce|maiz dulce,maiz en lata|lata
🫒|Aceitunas|aceituna,olivas|bote
🥒|Pepinillos|encurtidos,alcaparras|bote
🫑|Pimientos del piquillo|pimientos asados,piquillos|bote
🌱|Espárragos en conserva|esparragos blancos|bote
🍄|Champiñones en lata||lata
🫛|Guisantes en lata||lata
🍑|Fruta en almíbar|melocoton en almibar,piña en almibar|lata
# Otros
🍲|Sopa de sobre|sopa,crema de sobre|ud
🥔|Puré de patatas|pure|caja
🌰|Semillas|sesamo,chia,lino|ud`,
dul: `# Desayuno
☕|Café|cafe,cafe molido,cafe en grano|paquete
☕|Cápsulas de café|capsulas,nespresso,dolce gusto|caja
☕|Café soluble|nescafe,descafeinado|bote
🍵|Té|te,te verde,te negro|caja
🍵|Infusiones|infusion,manzanilla,poleo,tila|caja
🥣|Cereales|cereal,corn flakes|caja
🥣|Muesli|granola|paquete
🌾|Copos de avena|avena,porridge|paquete
🍫|Cacao en polvo|cola cao,colacao,nesquik,cacao|bote
🍯|Miel|miel de flores|bote
🍓|Mermelada|confitura|bote
🍫|Crema de cacao|nutella,nocilla|bote
🥜|Crema de cacahuete|mantequilla de cacahuete,mantequilla de mani|bote
🧇|Tortitas|crepes,gofres,pancakes,panquecas|paquete
🍯|Sirope|sirope de arce,dulce de leche,arequipe|bote
# Dulces
🍪|Galletas|galleta,galletas maria,cookies|paquete
🍫|Chocolate|tableta de chocolate,chocolate negro,chocolate con leche|ud
🍬|Bombones|bombon|caja
🍬|Golosinas|gominolas,caramelos,chuches|bolsa
🍬|Chicles|chicle|paquete
🍫|Barritas|barritas de cereales,barritas energeticas,barritas proteicas|pack
🍰|Turrón|turron,polvorones,mazapan|ud
# Snacks
🥔|Patatas fritas|patatas de bolsa,chips|bolsa
🌽|Nachos|doritos,tortilla chips|bolsa
🍿|Palomitas|palomitas de microondas,cotufas|paquete
🥜|Frutos secos|almendras,nueces,anacardos,pistachos,avellanas|bolsa
🥜|Cacahuetes|cacahuete,mani|bolsa
🌻|Pipas|quicos,kikos|bolsa
🍘|Tortitas de arroz|tortitas de maiz|paquete
🍪|Galletas saladas|crackers|paquete
🥨|Snacks|gusanitos,cortezas,aperitivos|bolsa
🍇|Pasas|datiles,orejones,fruta deshidratada|bolsa`,
beb: `# Agua y refrescos
💧|Agua|agua mineral,garrafa de agua,botellas de agua|pack
🫧|Agua con gas|soda,sifon|botella
🥤|Refrescos|refresco,gaseosa|pack
🥤|Cola|coca cola,cocacola,pepsi|pack
🍊|Refresco de naranja|fanta,kas|pack
🍋|Refresco de limón|sprite,seven up|pack
🥤|Tónica|tonica|pack
🧊|Té frío|nestea,te helado|botella
🥤|Bebida isotónica|isotonica,aquarius,powerade,gatorade|botella
⚡|Bebida energética|red bull,monster,energetica|lata
🧉|Malta|maltin|pack
# Zumos y batidos
🧃|Zumo|zumo de naranja,zumos,nectar,jugo|L
🍅|Gazpacho|salmorejo|L
🥛|Batidos|batido,batido de chocolate|pack
🥛|Horchata||L
# Cerveza, vino y licores
🍺|Cerveza|cervezas,birra,latas de cerveza|pack
🍺|Cerveza sin alcohol|cerveza 0,0,cerveza sin|pack
🍷|Vino|vino tinto,vinos,rioja,ribera|botella
🥂|Vino blanco|albariño,verdejo,rosado|botella
🍾|Cava|champan,espumoso|botella
🍏|Sidra||botella
🍹|Vermut|tinto de verano,sangria|botella
🥃|Ron||botella
🥃|Whisky||botella
🍸|Ginebra|vodka|botella
🥃|Licores|licor,tequila,orujo|botella`,
con: `# Congelados
🍕|Pizza|pizzas,pizza congelada|ud
🧊|Hielo|bolsa de hielo,cubitos|bolsa
🍦|Helado|helados,tarrina de helado|ud
🍦|Polos|polo,helados de hielo|caja
🥦|Verduras congeladas|menestra,salteado de verduras|bolsa
🫛|Guisantes congelados|guisantes|bolsa
🥬|Espinacas congeladas||bolsa
🍟|Patatas congeladas|patatas fritas congeladas,patatas para freir|bolsa
🐟|Pescado congelado|merluza congelada|bolsa
🐟|Varitas de pescado|palitos de pescado|caja
🍗|Nuggets|nuggets de pollo,empanados,san jacobos|bolsa
🥟|Croquetas|croqueta|bolsa
🥟|Empanadillas|empanadilla|bolsa
🍤|Gambas congeladas|langostinos congelados,marisco congelado|bolsa
🦑|Anillas de calamar|calamares a la romana|bolsa
🍔|Hamburguesas congeladas||caja
🍝|Lasaña congelada|canelones congelados|ud
🥟|Gyozas|dumplings,rollitos de primavera|bolsa
🧀|Tequeños|deditos de queso|caja
🍓|Fruta congelada|frutos rojos congelados|bolsa
🍚|Arroz congelado|salteado de arroz,paella congelada|bolsa
🥖|Pan congelado||bolsa
🍰|Tarta helada|tarta congelada|ud`,
pre: `# Listo para comer
🍳|Tortilla de patatas|tortilla española|ud
🥗|Ensaladilla|ensaladilla rusa|ud
🍱|Platos preparados|plato preparado,comida preparada|ud
🥪|Sándwiches|sandwich,bocadillo,bocadillos|ud
🍣|Sushi||bandeja
🥗|Ensalada preparada|ensalada cesar,ensalada de pasta|ud
🍲|Cremas y sopas|crema de verduras,crema de calabaza,sopa preparada|ud
🍛|Arroz preparado|vasitos de arroz|pack
🥟|Empanadas rellenas|empanadas argentinas|ud
🍕|Pizza fresca||ud
🧆|Proteína vegetal|falafel,hamburguesa vegetal,tofu,seitan|ud`,
hig: `# Baño
🧻|Papel higiénico|papel de baño,rollos de papel|paquete
🧼|Gel de ducha|gel,gel de baño|ud
🧴|Champú|champu,shampoo|ud
🧴|Acondicionador|suavizante de pelo,mascarilla de pelo|ud
🧼|Jabón de manos|jabon,jabon liquido,pastilla de jabon|ud
🧴|Desodorante|desodorantes|ud
🪥|Pasta de dientes|dentifrico,colgate,pasta dental|ud
🪥|Cepillo de dientes|cepillos de dientes,recambios cepillo|ud
🧴|Enjuague bucal|colutorio,listerine|ud
🦷|Hilo dental|seda dental|ud
# Cuidado personal
🪒|Cuchillas de afeitar|cuchillas,maquinillas|paquete
🧴|Espuma de afeitar|gel de afeitar|ud
🧴|Crema hidratante|crema,crema corporal,body milk|ud
🧴|Crema de manos||ud
🧴|Crema facial|serum,contorno de ojos|ud
☀️|Protector solar|crema solar,protector|ud
💄|Maquillaje|rimel,pintalabios|ud
🧴|Desmaquillante|agua micelar,discos desmaquillantes|ud
💅|Quitaesmalte|esmalte,acetona|ud
🧴|Gomina|laca,espuma de pelo,cera de pelo|ud
🎨|Tinte|tinte de pelo|ud
🌸|Compresas|compresa,salvaslips|paquete
🌸|Tampones|tampon,copa menstrual|caja
🤧|Pañuelos|clinex,kleenex,pañuelos de papel|paquete
🧻|Toallitas|toallitas humedas|paquete
🦻|Bastoncillos|algodon|paquete
🌺|Colonia|perfume|ud
🎀|Gomas de pelo|peine,cepillo de pelo,horquillas|ud`,
bbe: `# Bebé
🍼|Pañales|pañal|paquete
🧻|Toallitas de bebé||paquete
🍼|Leche de fórmula|leche de continuacion|bote
🥣|Potitos|papilla,cereales de bebe|pack
🧴|Crema del pañal|gel de bebe|ud`,
lim: `# Ropa
🧺|Detergente|detergente ropa,jabon de ropa,capsulas lavadora|ud
🌸|Suavizante|suavizante de ropa|ud
🧴|Quitamanchas|blanqueador,vanish|ud
# Cocina
🍽️|Lavavajillas|pastillas lavavajillas|ud
🧴|Lavavajillas a mano|fairy,jabon de platos,mistol|ud
🧂|Sal para lavavajillas|abrillantador|ud
🧽|Estropajos|estropajo,esponjas|paquete
🧻|Papel de cocina|rollo de cocina,papel absorbente|paquete
🧻|Servilletas|servilleta|paquete
🧻|Papel de aluminio|papel albal|rollo
🧻|Film transparente|papel film|rollo
🧻|Papel de horno|papel vegetal|rollo
🛍️|Bolsas de congelar|bolsas zip,bolsas de bocadillo|caja
🥡|Táperes|tuppers,fiambreras|ud
🍽️|Platos y vasos desechables|vasos de plastico,platos de carton,cubiertos de plastico|paquete
# Casa
🗑️|Bolsas de basura|bolsas basura|rollo
🧹|Friegasuelos|fregasuelos,limpiador de suelos|ud
🧴|Lejía|lejia,cloro|ud
🧴|Limpiador multiusos|multiusos,limpiahogar|ud
🧴|Desengrasante|quitagrasas,kh7|ud
🧴|Limpiador de baño|antical,wc,pato wc,viakal|ud
✨|Limpiacristales|limpia cristales|ud
🧽|Bayetas|bayeta,trapos,microfibra|paquete
🧹|Fregona|mocho,recambio fregona,escoba,recogedor|ud
🧤|Guantes de limpieza|guantes|ud
🌬️|Ambientador|ambientadores|ud
🕯️|Velas|vela,cerillas,mechero|ud
🐜|Insecticida|antimosquitos,matacucarachas|ud
💡|Bombillas|bombilla|ud
🔋|Pilas|pila,baterias|paquete`,
mas: `# Perro
🐶|Pienso para perro|comida de perro,pienso perro|bolsa
🥫|Comida húmeda para perro|latas perro|pack
🦴|Premios para perro|snacks perro,huesos,chuches perro|paquete
🛍️|Bolsas para perro|bolsas para cacas|paquete
# Gato
🐱|Pienso para gato|comida de gato,pienso gato|bolsa
🥫|Comida húmeda para gato|latas gato,sobres gato|pack
🐾|Arena para gato|arena gato,arena|bolsa
# Cuidado
🧻|Empapadores||paquete
🐾|Antiparasitario|pipeta,collar antiparasitario|ud`,
far: `# Botiquín
🩹|Tiritas|tirita,apositos|caja
💊|Paracetamol|gelocatil,dolocatil|caja
💊|Ibuprofeno|ibuprofen|caja
💊|Antiácido|almax,omeprazol|caja
🤧|Antigripal|frenadol,jarabe para la tos|caja
🍬|Pastillas para la garganta|strepsils|caja
💊|Vitaminas|multivitaminico,vitamina c,vitamina d|bote
🩹|Vendas|gasas,esparadrapo|ud
🧴|Pomada|voltaren,crema antiinflamatoria|ud
🤒|Termómetro|termometro|ud
💧|Suero fisiológico|suero,suero fisiologico,monodosis|caja
🧴|Gel desinfectante|gel hidroalcoholico|ud
🧴|Alcohol|agua oxigenada,betadine|ud
🦟|Repelente de mosquitos|after bite|ud
😷|Mascarillas|mascarilla|caja
👁️|Líquido de lentillas|lentillas,liquido lentillas|ud
🔴|Preservativos|condones|caja`,
otr: `# Otros
🌷|Flores|ramo de flores|ud
🪴|Plantas|planta,tierra,macetas|ud
🔥|Carbón|carbon,pastillas de encendido,barbacoa|bolsa
🎁|Regalo|papel de regalo,tarjeta|ud
🖊️|Papelería|boligrafos,cuadernos,folios,celo|ud
📰|Prensa|periodico,revista|ud
🧰|Ferretería|pegamento,cinta americana,tornillos|ud
🧦|Ropa|calcetines,ropa interior|ud`,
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
  let g = '';
  for(const line of txt.split('\n')){
    if(line[0] === '#'){ g = line.slice(1).trim(); continue; }
    const [e, n, al, u] = line.split('|');
    if(!n) continue;
    CATALOG.push({id: 'k' + CATALOG.length, n, e, c, g, u: u || '', al: (al || '').split(',').map(s => s.trim()).filter(Boolean), base: true});
  }
}
/* nombre del ingrediente en TheMealDB (candidatos separados por |) para enseñar su foto */
const EN = {"Plátanos": "banana|bananas", "Manzanas": "apple|apples", "Peras": "pear|pears", "Naranjas": "orange|oranges", "Mandarinas": "clementine|mandarin|tangerine", "Limones": "lemon|lemons", "Limas": "lime|limes", "Uvas": "grapes", "Fresas": "strawberries|strawberry", "Arándanos": "blueberries", "Frambuesas": "raspberries|raspberry", "Sandía": "watermelon", "Melón": "melon|cantaloupe", "Piña": "pineapple|pineapple_chunks", "Kiwis": "kiwi", "Melocotones": "peaches|peach", "Nectarinas": "nectarine|nectarines", "Albaricoques": "apricot|apricots", "Ciruelas": "plum|plums", "Mango": "mango", "Cerezas": "cherry|cherries", "Aguacates": "avocado", "Coco": "coconut", "Papaya": "papaya|green_papaya", "Higos": "figs|fig", "Granada": "pomegranate", "Pomelo": "grapefruit", "Plátano macho": "plantain", "Maracuyá": "passion_fruit|passion_fruit_pulp", "Tomates": "tomatoes|tomato", "Tomates cherry": "cherry_tomatoes", "Patatas": "potatoes|potato", "Cebollas": "onions|onion", "Cebolla morada": "red_onions|red_onion", "Cebolletas": "spring_onions|scallions", "Ajos": "garlic", "Zanahorias": "carrots|carrot", "Brócoli": "broccoli", "Coliflor": "cauliflower", "Lechuga": "lettuce", "Cogollos": "little_gem_lettuce|lettuce", "Ensalada en bolsa": "rocket|lettuce", "Pepino": "cucumber", "Calabacín": "zucchini|courgettes", "Pimientos": "red_pepper|bell_pepper|peppers", "Guindillas": "red_chilli|chilli", "Berenjena": "aubergine|egg_plants", "Maíz": "sweetcorn|corn", "Champiñones": "mushrooms", "Setas": "chestnut_mushroom|mushrooms", "Espinacas": "spinach", "Repollo": "cabbage", "Kale": "kale", "Judías verdes": "green_beans", "Guisantes frescos": "peas", "Boniato": "sweet_potatoes|sweet_potato", "Calabaza": "pumpkin|butternut_squash|squash", "Puerros": "leek|leeks", "Apio": "celery", "Espárragos": "asparagus", "Remolacha": "beetroot", "Nabos": "turnips", "Jengibre": "ginger", "Perejil": "parsley", "Cilantro": "coriander|cilantro", "Albahaca": "basil", "Hierbabuena": "mint", "Romero": "rosemary", "Alcachofas": "artichoke", "Acelgas": "chard|swiss_chard", "Yuca": "cassava", "Pan": "bread", "Pan de molde": "bread", "Pan integral": "wholegrain_bread|bread", "Tortillas de trigo": "flour_tortilla", "Tortillas de maíz": "corn_tortillas", "Croissants": "croissant|croissants", "Pan de pita": "pita_bread", "Pan de hamburguesa": "burger_buns|buns", "Bagels": "bagel", "Pechuga de pollo": "chicken_breast|chicken_breasts", "Muslos de pollo": "chicken_thighs|chicken_legs", "Alitas de pollo": "chicken_wings|chicken_legs", "Pollo entero": "chicken|whole_chicken", "Pollo troceado": "chicken", "Filetes de pavo": "turkey|turkey_mince", "Filetes de ternera": "beef|beef_fillet", "Entrecot": "sirloin_steak|steak|beef_fillet", "Carne picada": "minced_beef|lean_minced_beef", "Carne para guisar": "beef_brisket|stewing_beef|beef_shin", "Hamburguesas": "minced_beef", "Lomo de cerdo": "pork", "Chuletas": "pork_chops|pork", "Costillas": "pork_ribs|pork_back_ribs|ribs", "Solomillo de cerdo": "pork_tenderloin|pork", "Bacon": "bacon", "Salchichas": "sausages", "Cordero": "lamb|lamb_loin_chops", "Conejo": "rabbit", "Merluza": "white_fish|hake|cod", "Salmón": "salmon", "Bacalao": "cod", "Atún fresco": "tuna", "Sardinas": "sardines", "Caballa": "mackerel", "Gambas": "prawns|king_prawns", "Langostinos": "king_prawns|tiger_prawns|prawns", "Calamares": "squid|baby_squid", "Mejillones": "mussels", "Almejas": "clams", "Pulpo": "octopus", "Rape": "monkfish", "Lubina": "sea_bass", "Dorada": "sea_bream", "Trucha": "trout", "Salmón ahumado": "smoked_salmon", "Boquerones": "anchovy_fillet", "Lenguado": "sole", "Jamón serrano": "parma_ham|prosciutto", "Jamón cocido": "ham", "Chorizo": "chorizo", "Salchichón": "salami", "Queso en lonchas": "cheese_slices|cheddar_cheese", "Queso rallado": "shredded_mexican_cheese|parmesan", "Queso fresco": "ricotta|cheese_curds", "Mozzarella": "mozzarella|mozzarella_balls", "Queso curado": "cheese", "Queso de cabra": "goats_cheese", "Queso azul": "stilton_cheese|blue_cheese", "Parmesano": "parmesan|parmesan_cheese", "Queso feta": "feta|cubed_feta_cheese", "Masa de empanada": "puff_pastry", "Hummus": "hummus", "Leche": "milk|whole_milk", "Huevos": "eggs|egg", "Mantequilla": "butter", "Yogures": "yogurt", "Yogur griego": "greek_yogurt", "Nata para cocinar": "double_cream|cream|heavy_cream", "Queso crema": "cream_cheese", "Leche de coco": "coconut_milk", "Leche condensada": "condensed_milk", "Bebida de soja": "soya_milk", "Bebida de almendras": "almond_milk", "Pasta": "penne_rigate|macaroni|pasta", "Espaguetis": "spaghetti", "Fideos": "vermicelli_pasta|fideo", "Noodles": "rice_noodles|noodles|egg_noodles", "Placas de lasaña": "lasagne_sheets", "Arroz": "rice", "Arroz basmati": "basmati_rice", "Arroz redondo": "paella_rice|arborio_rice|rice", "Cuscús": "couscous", "Garbanzos": "chickpeas", "Lentejas": "brown_lentils|lentils|green_red_lentils", "Alubias": "cannellini_beans|haricot_beans", "Caraotas negras": "black_beans", "Legumbres cocidas": "chickpeas", "Harina de trigo": "flour|plain_flour", "Harina de maíz": "corn_flour|cornmeal", "Maicena": "cornstarch", "Pan rallado": "breadcrumbs", "Levadura": "yeast|baking_powder", "Azúcar": "sugar", "Azúcar glas": "icing_sugar", "Chocolate para postres": "dark_chocolate|plain_chocolate|chocolate_chips", "Gelatina": "gelatine_leafs", "Vainilla": "vanilla|vanilla_extract", "Aceite de oliva": "olive_oil", "Aceite de girasol": "sunflower_oil|vegetable_oil", "Sal": "salt", "Vinagre": "vinegar|white_vinegar", "Vinagre balsámico": "balsamic_vinegar", "Especias": "curry_powder|cumin|paprika", "Pimentón": "paprika|smoked_paprika", "Orégano": "oregano|dried_oregano", "Pimienta": "black_pepper|pepper", "Laurel": "bay_leaf|bay_leaves", "Ajo en polvo": "garlic_powder", "Caldo": "chicken_stock|vegetable_stock", "Pastillas de caldo": "vegetable_stock_cube|chicken_stock_cube", "Tomate frito": "tomato_sauce|passata", "Tomate triturado": "chopped_tomatoes|canned_tomatoes", "Tomate concentrado": "tomato_puree", "Mayonesa": "mayonnaise", "Kétchup": "tomato_ketchup", "Mostaza": "mustard", "Salsa de soja": "soy_sauce", "Salsa picante": "hotsauce", "Salsa barbacoa": "barbeque_sauce|bbq_sauce", "Atún en lata": "tuna", "Sardinas en lata": "sardines|pilchards", "Anchoas": "anchovy_fillet", "Maíz dulce": "sweetcorn", "Aceitunas": "green_olives|black_olives", "Semillas": "sesame_seed", "Champiñones en lata": "mushrooms", "Guisantes en lata": "peas", "Copos de avena": "rolled_oats|oats", "Cacao en polvo": "cocoa|cacao", "Miel": "honey", "Mermelada": "raspberry_jam|apricot_jam|jam", "Crema de cacahuete": "peanut_butter", "Galletas": "digestive_biscuits|biscuits", "Chocolate": "dark_chocolate|plain_chocolate|milk_chocolate", "Frutos secos": "almonds|walnuts|cashew_nuts", "Cacahuetes": "peanuts", "Pasas": "raisins|sultanas", "Sirope": "maple_syrup|golden_syrup", "Café": "coffee", "Vino": "red_wine", "Vino blanco": "white_wine|dry_white_wine", "Agua": "water", "Ron": "rum|dark_rum", "Zumo": "orange_juice", "Guisantes congelados": "frozen_peas|peas", "Helado": "ice_cream", "Espinacas congeladas": "spinach"};
for(const p of CATALOG) if(EN[p.n]) p.en = EN[p.n];
/* claves de cada producto (nombre y sinónimos, en singular y sin acentos) */
function keysOf(p){ return [p.n].concat(p.al || []).map(sing).filter(Boolean); }
