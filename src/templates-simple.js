/* ---------- plantillas sencillas: el día a día, la casa y la familia ---------- */
/* Pocas piezas, para usarlas desde el primer minuto. Las más completas están en templates.js. */

/* La compra se reparte sola por secciones del súper: se mira cada palabra, en español y en inglés. */
const AISLES = () => LX(['Fruta y verdura', 'Carne y pescado', 'Nevera', 'Despensa', 'Pan y desayuno', 'Congelados', 'Bebidas', 'Casa y limpieza', 'Otros'], ['Fruit and veg', 'Meat and fish', 'Fridge', 'Pantry', 'Bread and breakfast', 'Frozen', 'Drinks', 'Cleaning and home', 'Other']);
const AISLE_W = [
  [5, /congelad|helado|hielo|frozen|ice cream|\bice\b/],
  [7, /papel|servilleta|detergente|lavavajillas|suavizante|lejia|friegasuelo|limpia|estropajo|bayeta|fregona|bolsas?\b|basura|champu|\bgel\b|jabon|desodorante|pasta de dientes|dentifric|cepillo|panal|compresa|tampon|toallita|crema|maquinilla|bombilla|\bpilas?\b|toilet|paper|towel|napkin|detergent|dish ?soap|softener|bleach|cleaner|sponge|\bbags?\b|shampoo|shower|\bsoap\b|deodorant|toothpaste|toothbrush|nappies|diaper|wipes|razor|batter(y|ies)|bulb/],
  [6, /\bagua\b|zumo|refresco|cerveza|\bvino\b|cola\b|tonica|\bte\b|infusion|\bwater|juice|soda|\bbeer|\bwine|\btea\b/],
  [4, /\bpan\b|panes|barra|tostada|biscote|molde|cereal|galleta|magdalena|bolleria|croissant|cafe\b|cacao|colacao|avena|granola|mermelada|\bmiel\b|bread|toast|bagel|cookie|biscuit|muffin|coffee|cocoa|\boats?\b|\bjam\b|honey/],
  [0, /manzana|platano|naranja|limon|mandarina|\bperas?\b|\buvas?\b|fresa|melon|sandia|kiwi|pina\b|melocoton|aguacate|tomate|lechuga|ensalada|cebolla|\bajos?\b|patata|zanahoria|pimiento|calabacin|berenjena|pepino|brocoli|coliflor|espinaca|judias? verde|champinon|seta|calabaza|puerro|apio|perejil|fruta|verdura|apple|banana|orange|lemon|\bpears?\b|grape|strawberr|berries|melon|pineapple|peach|avocado|tomato|lettuce|salad|onion|garlic|potato|carrot|pepper|courgette|zucchini|aubergine|eggplant|cucumber|broccoli|cauliflower|spinach|green beans|mushroom|pumpkin|leek|celery|parsley|fruit|vegetable|\bveg\b/],
  [1, /pollo|ternera|cerdo|\bcarne|filete|hamburguesa|chorizo|salchicha|costilla|solomillo|pavo|pescado|salmon|merluza|bacalao|\batun fresco|gamba|marisco|sardina|chicken|\bbeef|\bpork|\bmeat|steak|burger|sausage|\bribs?\b|turkey|\bfish\b|salmon|\bcod\b|\bhake|prawn|shrimp|seafood/],
  [2, /leche|yogur|queso|huevo|mantequilla|nata\b|jamon|embutido|fiambre|tofu|hummus|\bmilk|yogh?urt|cheese|\beggs?\b|butter|\bcream|\bham\b|bacon/],
  [3, /arroz|pasta|espagueti|macarron|fideo|harina|azucar|\bsal\b|aceite|vinagre|lenteja|garbanzo|alubia|judia|legumbre|\batun|conserva|\blata|tomate frito|caldo|especia|pimienta|salsa|mayonesa|ketchup|mostaza|frutos secos|nuez|nueces|almendra|chocolate|patatas fritas|levadura|quinoa|\brice|pasta|spaghetti|noodle|flour|sugar|\bsalt|\boil\b|vinegar|lentil|chickpea|\bbeans?\b|tuna|\bcans?\b|canned|tin of|stock|broth|spice|sauce|mayo|ketchup|mustard|\bnuts?\b|almond|chocolate|crisps|chips|yeast|quinoa/],
];
// «tomate frito» y «atún en lata» son de despensa aunque lleven tomate o atún
const aisleOf = s => { const t = nrm(s); if (/tomate frito|patatas fritas|judias? pinta|tomato sauce|\bcanned|\btinned|en lata|lata de|bote de|\bjar of|tin of|can of/.test(t)) return 3; for (const [k, re] of AISLE_W) if (re.test(t)) return k; return 8; };
const cap1 = s => s.replace(/^\p{Ll}/u, x => x.toUpperCase());
const task = (x, on) => `- [${on ? 'x' : ' '}] ${x}`;

TPLS.push(
  {
    id: 'tareas', c: 'dia', em: 'i:todo', ic: 'tpl',
    name: T2('Tareas de la semana', 'Weekly to-dos'),
    d: T2('Lo que hay que hacer y lo que vuelve cada semana', 'What has to be done and what comes back every week'),
    ask: () => [
      { k: 't', t: 'list', l: LX('¿Qué tienes que hacer esta semana?', 'What do you have to do this week?'), ph: LX('Escribe una tarea y pulsa Intro', 'Type a task and press Enter'), def: [] },
      { k: 'f', t: 'list', l: LX('¿Qué haces todas las semanas?', 'What do you do every week?'), hint: LX('Cada semana vuelve a salir sin marcar.', 'It comes back unticked every week.'), ph: LX('Otra cosa', 'Something else'), def: LX(['Hacer la compra', 'Limpiar la casa', 'Planear la semana que viene'], ['Do the shopping', 'Clean the house', 'Plan next week']) },
    ],
    sample: () => ({ t: LX(['Enviar el presupuesto', 'Llamar al dentista', 'Renovar el abono', 'Devolver los libros', 'Preparar la cena del sábado'], ['Send the quote', 'Call the dentist', 'Renew the travel pass', 'Return the books', 'Plan Saturday’s dinner']), f: LX(['Hacer la compra', 'Limpiar la casa', 'Llamar a mis padres'], ['Do the shopping', 'Clean the house', 'Call my parents']) }),
    per: 'week',
    make: (a, ex) => {
      const [ta, di, he] = LX(['Tarea', 'Día', 'Hecha'], ['Task', 'Day', 'Done']), w = weekStart(), X = [[1, 1], [2, 1], [3, 0], [4, 0], [5, 0]];
      return [
        LX('Tareas · semana del %corta%', 'To-dos · week of %corta%'), LX('#tareas', '#todo'),
        kpi(LX('Esta semana', 'This week'), [[LX('Hechas', 'Done'), 'marcas de @tar & @fij', 'filas de @tar & @fij'], [LX('Por hacer', 'To do'), 'filas de @tar & @fij - marcas de @tar & @fij']]),
        LX('## Tareas', '## Tasks'),
        tb('tar', [[ta, 'text'], [di, 'date'], [he, 'check']], a.t.map((x, i) => [x, ex ? dStr(X[i][0], w) : '', ex && !!X[i][1]]), { ag: 1, np: 'open', rn: 'tarea', add: LX('Añadir una tarea', 'Add a task') }),
        LX('## Todas las semanas', '## Every week'),
        tb('fij', [[ta, 'text'], [he, 'check']], a.f.map((x, i) => [x, ex && i === 0]), { add: LX('Añadir una que se repite', 'Add one that repeats') }),
        how(LX('Ponle día a una tarea y te avisaré en «Hoy».', 'Give a task a day and I will remind you in Today.'), LX('Marca lo que vayas acabando: el resumen de arriba se actualiza.', 'Tick what you finish: the summary at the top updates.'), LX('Al pulsar «Empezar la semana siguiente», lo que falte pasa a la nueva y lo de todas las semanas vuelve sin marcar.', 'When you press “Start next week”, what is left moves to the new one and what you do every week comes back unticked.')),
      ];
    },
  },
  {
    id: 'mes', c: 'dia', em: 'i:cal', ic: 'tpl',
    name: T2('Tareas del mes', 'Monthly to-dos'),
    d: T2('Lo de este mes, lo de todos los meses y sus avisos', 'This month, every month, and their reminders'),
    ask: () => [
      { k: 't', t: 'list', l: LX('¿Qué quieres dejar hecho este mes?', 'What do you want to get done this month?'), ph: LX('Escribe una tarea y pulsa Intro', 'Type a task and press Enter'), def: [] },
      { k: 'f', t: 'pairs', num: [1, 31], l: LX('¿Qué se repite todos los meses?', 'What repeats every month?'), hint: LX('Al lado, el día que toca. Te avisaré en «Hoy».', 'Next to each, its day. I will remind you in Today.'), def: LX([{ l: 'Pagar el alquiler', v: 1 }, { l: 'Revisar los gastos', v: 28 }], [{ l: 'Pay the rent', v: 1 }, { l: 'Review the spending', v: 28 }]) },
    ],
    sample: () => ({ t: LX(['Pasar la ITV', 'Pedir cita en el médico', 'Comprar los billetes', 'Cambiar las bombillas', 'Terminar el informe'], ['Service the car', 'Book the doctor', 'Buy the tickets', 'Change the light bulbs', 'Finish the report']), f: LX([{ l: 'Pagar el alquiler', v: 1 }, { l: 'Copia de seguridad de las fotos', v: 15 }, { l: 'Revisar los gastos', v: 28 }], [{ l: 'Pay the rent', v: 1 }, { l: 'Back up the photos', v: 15 }, { l: 'Review the spending', v: 28 }]) }),
    per: 'month',
    make: (a, ex) => {
      const [ta, fe, ar, he] = LX(['Tarea', 'Fecha', 'Área', 'Hecha'], ['Task', 'Date', 'Area', 'Done']), A = LX(['Casa', 'Trabajo', 'Salud', 'Dinero', 'Personal'], ['Home', 'Work', 'Health', 'Money', 'Personal']), m = monthStart(), end = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), day = v => dStr(Math.min(Math.max(1, Math.round(chNum(v)) || 1), end) - 1, m);
      const X = [[A[4], -9, 1], [A[2], -3, 1], [A[4], 2, 0], [A[0], 4, 0], [A[1], 5, 0]];
      return [
        LX('Tareas · %mes%', 'To-dos · %mes%'), LX('#tareas', '#todo'),
        kpi(LX('Este mes', 'This month'), [[LX('Hechas', 'Done'), 'marcas de @tar & @fij', 'filas de @tar & @fij'], [LX('Por hacer', 'To do'), 'filas de @tar & @fij - marcas de @tar & @fij']]),
        LX('## Tareas', '## Tasks'),
        tb('tar', [[ta, 'text'], [ar, 'select', { op: A }], [fe, 'date'], [he, 'check']], a.t.map((x, i) => (ex ? [x, X[i][0], dStr(X[i][1]), !!X[i][2]] : [x])), { ag: 1, np: 'open', rn: 'tarea', add: LX('Añadir una tarea', 'Add a task') }),
        LX('## Todos los meses', '## Every month'),
        tb('fij', [[ta, 'text'], [fe, 'date'], [he, 'check']], a.f.filter(x => x.l).map((x, i) => [x.l, day(x.v), ex && i < 2]), { ag: 1, add: LX('Añadir una que se repite', 'Add one that repeats') }),
        gr(LX('anillo', 'donut'), '@tar', ar, LX('En qué se te va el mes', 'Where the month goes')),
        how(LX('Las tareas con fecha salen en «Hoy» y en el calendario.', 'Tasks with a date show in Today and in the calendar.'), LX('Elige un área para ver en qué se te va el mes.', 'Choose an area to see where your month goes.'), LX('Al pulsar «Empezar el mes siguiente», lo que falte pasa al nuevo y lo de todos los meses vuelve con su fecha.', 'When you press “Start next month”, what is left moves on and what repeats comes back with its date.')),
      ];
    },
  },
  {
    id: 'menu', c: 'casa', em: 'i:cutlery', ic: 'tpl',
    name: T2('Menú de la semana', 'Weekly menu'),
    d: T2('Qué se come cada día, con su lista de la compra', 'What to eat each day, with its shopping list'),
    ask: () => [
      { k: 'c', t: 'choice', l: LX('¿Qué comidas quieres planear?', 'Which meals do you want to plan?'), op: LX(['Comida y cena', 'Todas', 'Solo cenas'], ['Lunch and dinner', 'All of them', 'Dinners only']), def: LX('Comida y cena', 'Lunch and dinner') },
      { k: 'p', t: 'list', l: LX('Platos que gustan en casa (opcional)', 'Dishes you like at home (optional)'), hint: LX('Los guardo como ideas para cuando no sepas qué hacer.', 'I keep them as ideas for when you do not know what to make.'), ph: LX('Lentejas', 'Lentil stew'), def: [] },
    ],
    sample: () => ({ c: LX('Comida y cena', 'Lunch and dinner'), p: LX(['Lentejas', 'Pasta con verduras', 'Pollo al horno', 'Tortilla de patatas'], ['Lentil stew', 'Vegetable pasta', 'Roast chicken', 'Spanish omelette']) }),
    per: 'week',
    make: (a, ex) => {
      const [de, co, ce] = LX(['Desayuno', 'Comida', 'Cena'], ['Breakfast', 'Lunch', 'Dinner']), op = LX(['Comida y cena', 'Todas', 'Solo cenas'], ['Lunch and dinner', 'All of them', 'Dinners only']), M = a.c === op[1] ? [de, co, ce] : a.c === op[2] ? [ce] : [co, ce], w = weekStart();
      const E = LX([['Lentejas', 'Tortilla y ensalada'], ['Pasta con verduras', 'Crema de calabacín'], ['Pollo al horno', 'Sándwich y fruta'], ['Arroz con pescado', 'Revuelto de setas'], ['Garbanzos con espinacas', 'Pizza casera'], ['Comida con mis padres', 'Ensalada completa'], ['Paella', 'Sopa y queso']], [['Lentil stew', 'Omelette and salad'], ['Vegetable pasta', 'Courgette soup'], ['Roast chicken', 'Sandwich and fruit'], ['Rice with fish', 'Mushroom scramble'], ['Chickpeas with spinach', 'Homemade pizza'], ['Lunch at my parents’', 'Big salad'], ['Paella', 'Soup and cheese']]);
      const [pr, ca, se, ya] = LX(['Producto', 'Cantidad', 'Sección', 'Ya'], ['Product', 'Amount', 'Aisle', 'Got it']), S9 = AISLES(), L = LX([['Tomates', '1 kg', 1], ['Pollo', '1', 1], ['Calabacines', '3', 0], ['Huevos', '12', 0], ['Lentejas', '500 g', 1], ['Pan', '2 barras', 0]], [['Tomatoes', '1 kg', 1], ['Chicken', '1', 1], ['Courgettes', '3', 0], ['Eggs', '12', 0], ['Lentils', '500 g', 1], ['Bread', '2 loaves', 0]]);
      return [
        LX('Menú · semana del %corta%', 'Menu · week of %corta%'), LX('#menú', '#menu'),
        tb('men', [[LX('Día', 'Day'), 'date'], ...M.map(x => [x, 'text'])], [0, 1, 2, 3, 4, 5, 6].map(i => [dStr(i, w), ...(ex ? E[i] : [])]), { ag: 0, iti: 1, np: 'clean' }),
        LX('## La compra', '## Shopping'),
        { text: '```chart\n' + LX('tipo: progreso\ntítulo: En el carro\nfuente: tabla: @com', 'type: progress\ntitle: In the cart\nsource: table: @com') + '\n```' },
        tb('com', [[pr, 'text'], [ca, 'text'], [se, 'select', { op: S9 }], [ya, 'check']], ex ? L.map(([x, n, k]) => [x, n, S9[aisleOf(x)], !!k]) : [], { np: 'clear', add: LX('Añadir un producto', 'Add a product') }),
        tg(LX('Platos que gustan en casa', 'Dishes we like'), a.p.length ? a.p.map(x => '- ' + x) : [q('- ', LX('Un plato que siempre sale bien', 'A dish that always works'))]),
        how(LX('Escribe el menú y apunta en la compra lo que te falte para hacerlo.', 'Write the menu and add to the shopping what you need for it.'), LX('En el súper, ordena la tabla por sección y ve marcando.', 'At the shop, sort the table by aisle and tick as you go.'), LX('Al pulsar «Empezar la semana siguiente», el menú y la compra quedan en blanco y los platos se conservan.', 'When you press “Start next week”, the menu and the shopping start blank and the dishes stay.')),
      ];
    },
  },
  {
    id: 'compra', c: 'casa', em: 'i:cart', ic: 'tpl',
    name: T2('Lista de la compra', 'Shopping list'),
    d: T2('Escribe lo que falta y se ordena por secciones', 'Write what you need and it sorts itself by aisle'),
    ask: () => [{ k: 'p', t: 'list', l: LX('¿Qué falta en casa?', 'What do you need?'), hint: LX('Escríbelo todo seguido, con comas, o pega una lista: la ordeno por secciones del súper.', 'Write it all in a row, with commas, or paste a list: I sort it by aisle.'), ph: LX('Leche, tomates, pan…', 'Milk, tomatoes, bread…'), def: [] }],
    sample: () => ({ p: LX(['Tomates', 'Plátanos', 'Lechuga', 'Pollo', 'Salmón', 'Leche', 'Huevos', 'Yogures', 'Arroz', 'Aceite de oliva', 'Pan', 'Café', 'Detergente', 'Papel de cocina'], ['Tomatoes', 'Bananas', 'Lettuce', 'Chicken', 'Salmon', 'Milk', 'Eggs', 'Yoghurt', 'Rice', 'Olive oil', 'Bread', 'Coffee', 'Detergent', 'Kitchen towels']) }),
    make: (a, ex) => {
      const S9 = AISLES(), G = S9.map(() => []);
      a.p.forEach(x => G[aisleOf(x)].push(cap1(x)));
      const some = a.p.length ? G.map((L, k) => [S9[k], L]).filter(x => x[1].length) : [0, 1, 2, 3, 7].map(k => [S9[k], null]);
      return [
        LX('Lista de la compra', 'Shopping list'), LX('#compra', '#shopping'),
        { text: '```chart\n' + LX('tipo: progreso\ntítulo: En el carro\nfuente: nota', 'type: progress\ntitle: In the cart\nsource: note') + '\n```' },
        some.map(([h, L], k) => ['### ' + h, ...(L ? L.map((x, i) => task(x, ex && k < 2 && i < 2)) : [q('- [ ] ', LX('Un producto', 'A product'))])]),
        how(LX('Marca cada cosa al echarla al carro.', 'Tick each thing as it goes in the cart.'), LX('Cuando acabes, escribe `/desmarcar` y la tendrás lista para la próxima vez.', 'When you finish, type `/untick` and it is ready for next time.')),
      ];
    },
  },
  {
    id: 'casa', c: 'casa', em: 'i:broom', ic: 'tpl',
    name: T2('Tareas de casa', 'Chores'),
    d: T2('Reparte las tareas; cada semana rotan los turnos', 'Share the chores; turns rotate every week'),
    ask: () => [
      { k: 'who', t: 'list', l: LX('¿Quién vive en casa?', 'Who lives at home?'), hint: LX('Con dos o más, los turnos cambian solos cada semana.', 'With two or more, turns change by themselves every week.'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [LX('Yo', 'Me')] },
      { k: 't', t: 'list', l: LX('¿Qué hay que hacer cada semana?', 'What has to be done every week?'), ph: LX('Otra tarea', 'Another chore'), def: LX(['Cocina', 'Baño', 'Aspirar y fregar', 'Lavadora', 'Basura y reciclaje', 'Compra'], ['Kitchen', 'Bathroom', 'Vacuum and mop', 'Laundry', 'Rubbish and recycling', 'Shopping']) },
    ],
    sample: () => ({ who: ['Ana', 'Leo', 'Nora'], t: LX(['Cocina', 'Baño', 'Aspirar y fregar', 'Lavadora', 'Basura y reciclaje', 'Compra'], ['Kitchen', 'Bathroom', 'Vacuum and mop', 'Laundry', 'Rubbish and recycling', 'Shopping']) }),
    per: 'week',
    make: (a, ex) => {
      const W = a.who.length ? a.who : [LX('Yo', 'Me')], [ta, qu, di, he] = LX(['Tarea', 'Quién', 'Día', 'Hecha'], ['Chore', 'Who', 'Day', 'Done']), w = weekStart();
      return [
        LX('Casa · semana del %corta%', 'Home · week of %corta%'), LX('#casa', '#home'),
        { text: '```chart\n' + LX('tipo: progreso\ntítulo: Esta semana\nfuente: tabla: @tar', 'type: progress\ntitle: This week\nsource: table: @tar') + '\n```' },
        LX('## Esta semana', '## This week'),
        tb('tar', [[ta, 'text'], [qu, 'select', { op: W, def: W[0] }], [di, 'date'], [he, 'check']], a.t.map((x, i) => [x, W[i % W.length], dStr(i % 7, w), ex && i < 4 && i !== 2]), { ag: 1, np: 'turn', add: LX('Añadir una tarea', 'Add a chore') }),
        W.length > 1 && [LX('## Reparto', '## Fair share'), tb('per', [[LX('Persona', 'Person'), 'text'], [LX('Tareas', 'Chores'), 'calc', { cf: { op: 'count', t: '@tar', k: qu } }], [LX('Hechas', 'Done'), 'calc', { cf: { op: 'done', t: '@tar', k: qu } }], [LX('Avance', 'Progress'), 'calc', { cf: { op: 'pct', a: LX('Hechas', 'Done'), b: LX('Tareas', 'Chores') } }]], W.map(x => [x]), { add: LX('Añadir a alguien', 'Add someone') })],
        LX('## De vez en cuando', '## Now and then'),
        tb('vez', [[LX('Qué', 'What'), 'text'], [LX('Cada cuánto', 'How often'), 'text'], [LX('Próxima vez', 'Next time'), 'date']], LX([['Limpiar la nevera', 'Cada mes', dStr(12)], ['Cambiar las sábanas', 'Cada 2 semanas', dStr(6)], ['Limpiar los filtros', 'Cada 3 meses', dStr(40)]], [['Clean the fridge', 'Every month', dStr(12)], ['Change the sheets', 'Every 2 weeks', dStr(6)], ['Clean the filters', 'Every 3 months', dStr(40)]]), { ag: 1, np: 'open', add: LX('Añadir otra', 'Add another') }),
        how(LX('Marca lo que hagas: el reparto se cuenta solo.', 'Tick what you do: the share counts itself.'), W.length > 1 ? LX('Al pulsar «Empezar la semana siguiente», cada tarea pasa a la siguiente persona.', 'When you press “Start next week”, each chore goes to the next person.') : LX('Al pulsar «Empezar la semana siguiente», todo vuelve sin marcar.', 'When you press “Start next week”, everything comes back unticked.'), LX('Cambia la fecha en «De vez en cuando» cuando lo hagas y te avisaré la próxima.', 'Change the date in “Now and then” when you do it and I will remind you next time.')),
      ];
    },
  },
  {
    id: 'familia', c: 'casa', em: 'i:family', ic: 'tpl',
    name: T2('Familia', 'Family'),
    d: T2('Citas, tallas, teléfonos y papeles que caducan', 'Appointments, sizes, phones and papers that expire'),
    ask: () => [{ k: 'who', t: 'list', l: LX('¿Quiénes sois?', 'Who is in the family?'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [LX('Yo', 'Me')] }],
    sample: () => ({ who: ['Marta', 'Luis', 'Emma', 'Hugo'] }),
    make: (a, ex) => {
      const W = a.who.length ? a.who : [LX('Yo', 'Me')], n = i => W[i % W.length], qu = LX('Quién', 'Who'), di = LX('Día', 'Day');
      return [
        LX('Familia', 'Family'), LX('#familia', '#family'),
        LX('## Citas', '## Appointments'),
        tb('cit', [[LX('Qué', 'What'), 'text'], [qu, 'select', { op: W }], [di, 'date'], [LX('Hora', 'Time'), 'text']], ex ? LX([['Pediatra', n(3), dStr(1), '17:30'], ['Reunión del colegio', n(0), dStr(4), '18:00'], ['Dentista', n(2), dStr(9), '10:15']], [['Paediatrician', n(3), dStr(1), '17:30'], ['School meeting', n(0), dStr(4), '18:00'], ['Dentist', n(2), dStr(9), '10:15']]) : [], { ag: 1, add: LX('Añadir una cita', 'Add an appointment') }),
        LX('## De cada uno', '## About each one'),
        tb('cad', [[LX('Persona', 'Person'), 'text'], [LX('Cumpleaños', 'Birthday'), 'text'], [LX('Ropa', 'Clothes'), 'text'], [LX('Calzado', 'Shoes'), 'text'], [LX('Alergias', 'Allergies'), 'text']], W.map((x, i) => (ex ? [x, LX(['14 de marzo', '2 de junio', '21 de enero', '9 de octubre'], ['14 March', '2 June', '21 January', '9 October'])[i], ['M', 'L', LX('10 años', 'Age 10'), LX('6 años', 'Age 6')][i], ['38', '43', '34', '29'][i], ['', LX('Penicilina', 'Penicillin'), '', LX('Frutos secos', 'Nuts')][i]] : [x])), { add: LX('Añadir a alguien', 'Add someone') }),
        LX('## Papeles que caducan', '## Papers that expire'),
        tb('pap', [[LX('Documento', 'Document'), 'text'], [qu, 'select', { op: W }], [LX('Caduca', 'Expires'), 'date']], ex ? LX([['Pasaporte', n(0), dStr(48)], ['DNI', n(1), dStr(130)], ['Seguro del coche', n(1), dStr(210)]], [['Passport', n(0), dStr(48)], ['Driving licence', n(1), dStr(130)], ['Car insurance', n(1), dStr(210)]]) : [], { ag: 1, add: LX('Añadir un documento', 'Add a document') }),
        LX('## Teléfonos', '## Phone numbers'),
        tb('tel', [[LX('Contacto', 'Contact'), 'text'], [LX('Teléfono', 'Phone'), 'text'], [LX('Para qué', 'What for'), 'text']], ex ? LX([['Colegio', '900 000 001', 'Secretaría, de 9 a 14'], ['Pediatra', '900 000 002', 'Cita y urgencias'], ['Abuela Rosa', '900 000 003', 'Recoger a los niños']], [['School', '900 000 001', 'Office, 9 to 2'], ['Paediatrician', '900 000 002', 'Appointments and emergencies'], ['Grandma Rose', '900 000 003', 'Picking up the kids']]) : [], { ag: 0, add: LX('Añadir un teléfono', 'Add a phone number') }),
        how(LX('Las citas y los papeles que caducan te avisan en «Hoy» cuando llega su día.', 'Appointments and papers that expire remind you in Today when their day comes.'), LX('Comparte la nota desde su menú para que la tenga toda la familia.', 'Share the note from its menu so the whole family has it.')),
      ];
    },
  },
  {
    id: 'receta', c: 'casa', em: 'i:chef', ic: 'tpl',
    name: T2('Receta', 'Recipe'),
    d: T2('Ingredientes y pasos, fáciles de seguir en la cocina', 'Ingredients and steps, easy to follow in the kitchen'),
    ask: () => [
      { k: 'n', t: 'text', l: LX('¿Qué vas a cocinar?', 'What are you cooking?'), ph: LX('Tortilla de patatas', 'Spanish omelette') },
      { k: 'r', t: 'num', l: LX('¿Para cuántas personas?', 'For how many people?'), ph: '4' },
      { k: 'i', t: 'list', l: LX('Ingredientes', 'Ingredients'), hint: LX('Pega la lista tal cual: cada línea es uno.', 'Paste the list as it is: each line is one.'), ph: LX('4 huevos', '4 eggs'), def: [] },
    ],
    sample: () => ({ n: LX('Tortilla de patatas', 'Spanish omelette'), r: 4, i: LX(['600 g de patatas', '6 huevos', '1 cebolla', '250 ml de aceite de oliva', '1 cucharadita de sal'], ['600 g of potatoes', '6 eggs', '1 onion', '250 ml of olive oil', '1 teaspoon of salt']) }),
    make: (a, ex) => {
      const D = LX(['Fácil', 'Media', 'Difícil'], ['Easy', 'Medium', 'Hard']);
      return [
        a.n || LX('Receta', 'Recipe'), LX('#receta', '#recipe'),
        tb('fic', [[LX('Personas', 'Serves'), 'text'], [LX('Preparación', 'Prep'), 'text'], [LX('Al fuego', 'Cooking'), 'text'], [LX('Dificultad', 'Difficulty'), 'select', { op: D }]], [[a.r ? String(a.r) : '4', ex ? '15 min' : '', ex ? '30 min' : '', ex ? D[0] : '']], { ag: 0 }),
        LX('## Ingredientes', '## Ingredients'),
        a.i.length ? a.i.map((x, i) => task(x, ex && i < 2)) : [q('- [ ] ', LX('Cantidad e ingrediente', 'Amount and ingredient')), q('- [ ] ', LX('Otro ingrediente', 'Another ingredient'))],
        LX('## Pasos', '## Steps'),
        ex ? LX(['1. Pela las patatas y la cebolla y córtalas en láminas finas.', '2. Fríelas a fuego suave en el aceite unos 20 minutos, hasta que estén tiernas.', '3. Escurre bien el aceite y mézclalas con los huevos batidos y la sal. Déjalo reposar 5 minutos.', '4. Cuaja la mezcla 3 minutos por cada lado en una sartén caliente.'], ['1. Peel the potatoes and the onion and slice them thinly.', '2. Fry them gently in the oil for about 20 minutes, until tender.', '3. Drain the oil well and mix them with the beaten eggs and the salt. Rest for 5 minutes.', '4. Cook the mix for 3 minutes on each side in a hot pan.']) : [q('1. ', LX('Qué se hace primero', 'What to do first')), q('2. ', LX('Y después', 'And then'))],
        LX('## La próxima vez', '## Next time'),
        ex ? LX('Con la cebolla más hecha queda más dulce. Para 6 personas: 900 g de patatas y 9 huevos.', 'A darker onion makes it sweeter. For 6 people: 900 g of potatoes and 9 eggs.') : q('', LX('Qué cambiarías: más sal, menos tiempo…', 'What you would change: more salt, less time…')),
      ];
    },
  },
  {
    id: 'cumples', c: 'casa', em: 'i:gift', ic: 'tpl',
    name: T2('Cumpleaños y regalos', 'Birthdays and gifts'),
    d: T2('Que no se te pase ninguno, con ideas y presupuesto', 'Never miss one, with ideas and a budget'),
    ask: () => [
      { k: 'who', t: 'list', l: LX('¿De quién te quieres acordar?', 'Who do you want to remember?'), hint: LX('Luego les pones la fecha y te aviso en «Hoy».', 'Then you add the date and I remind you in Today.'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [] },
      { k: 'max', t: 'money', l: LX('¿Cuánto sueles gastar en cada uno? (opcional)', 'How much do you usually spend on each? (optional)'), ph: '30' },
    ],
    sample: () => ({ who: LX(['Mamá', 'Papá', 'Laura', 'Dani', 'Sofía'], ['Mum', 'Dad', 'Laura', 'Dani', 'Sophie']), max: 30 }),
    per: 'year',
    make: (a, ex) => {
      const [pe, cu, id, pr, ga, li] = LX(['Persona', 'Cumpleaños', 'Idea de regalo', 'Presupuesto', 'Gastado', 'Listo'], ['Person', 'Birthday', 'Gift idea', 'Budget', 'Spent', 'Ready']), X = LX([['Entradas para el teatro', 42, 1], ['Juego de herramientas', 35, 1], ['Un libro de fotografía', '', 0], ['Funda para la guitarra', '', 0], ['', '', 0]], [['Theatre tickets', 42, 1], ['Tool set', 35, 1], ['A photography book', '', 0], ['A guitar case', '', 0], ['', '', 0]]);
      return [
        LX('Cumpleaños y regalos · %año%', 'Birthdays and gifts · %año%'), LX('#regalos', '#gifts'),
        kpi(LX('Este año', 'This year'), [[LX('Regalos listos', 'Gifts ready'), 'marcas de @cum', 'filas de @cum'], [ga, `suma «${ga}» de @cum`, `suma «${pr}» de @cum`]]),
        tb('cum', [[pe, 'text'], [cu, 'date'], [id, 'text'], [pr, 'money', a.max ? { def: fmtMoney(+a.max) } : null], [ga, 'money'], [li, 'check']], a.who.map((x, i) => (ex ? [x, dStr([-40, -12, 6, 33, 71][i]), X[i][0], 40 - (i % 3) * 5, X[i][1], !!X[i][2]] : [x, '', '', a.max ? +a.max : ''])), { ag: 1, np: 'clean', nk: 2, add: LX('Añadir a alguien', 'Add someone') }),
        LX('## Ideas para cualquiera', '## Ideas for anyone'),
        ex ? LX(['- Una cena hecha en casa', '- Una planta para el escritorio', '- Una foto juntos, impresa'], ['- A home-cooked dinner', '- A plant for the desk', '- A photo together, printed']) : [q('- ', LX('Algo que alguien dijo que le gustaría', 'Something someone said they would like'))],
        how(LX('Pon la fecha de este año y te avisaré en «Hoy» cuando llegue.', 'Add this year’s date and I will remind you in Today when it comes.'), LX('Apunta la idea en cuanto se te ocurra: es lo que más cuesta.', 'Write the idea down as soon as you have it: it is the hardest part.'), LX('Al pulsar «Empezar el año siguiente», se quedan las personas con su fecha nueva y lo demás en blanco.', 'When you press “Start next year”, people stay with their new date and the rest is blank.')),
      ];
    },
  },
  {
    id: 'bitacora', c: 'dia', em: 'i:smile', ic: 'tpl',
    name: T2('Diario del mes', 'Monthly journal'),
    d: T2('Una línea al día y la curva de tu ánimo', 'One line a day and the curve of your mood'),
    ask: () => [], sample: () => ({}),
    per: 'month',
    make: (a, ex) => {
      const [di, an, me, su] = LX(['Día', 'Ánimo', 'Lo mejor del día', 'Sueño (h)'], ['Day', 'Mood', 'Best of the day', 'Sleep (h)']), X = LX([['3', 'Terminé el informe', '6,5'], ['4', 'Café con Laura', '7'], ['2', 'Dormí fatal, tarde de sofá', '5'], ['4', 'Paseo por la playa', '7,5'], ['5', 'Cumpleaños de Dani', '7'], ['4', 'Leí dos capítulos', '8'], ['3', 'Día normal', '7'], ['5', 'Cena con la familia', '7,5']], [['3', 'Finished the report', '6.5'], ['4', 'Coffee with Laura', '7'], ['2', 'Slept badly, quiet afternoon', '5'], ['4', 'Walk on the beach', '7.5'], ['5', 'Dani’s birthday', '7'], ['4', 'Read two chapters', '8'], ['3', 'An ordinary day', '7'], ['5', 'Family dinner', '7.5']]);
      return [
        LX('Diario · %mes%', 'Journal · %mes%'), LX('#diario', '#journal'),
        gr(LX('línea', 'line'), '@dia', an, LX('Mi ánimo', 'My mood'), [LX('referencia: media', 'reference: average')]),
        LX('## Día a día', '## Day by day'),
        tb('dia', [[di, 'date', { def: 'hoy' }], [an, 'stars'], [me, 'text'], [su, 'number']], ex ? X.map((x, i) => [dStr(i - 7), ...x]) : [], { ag: 0, np: 'clear', add: LX('Escribir el día de hoy', 'Write about today') }),
        tg(LX('Preguntas para pensar', 'Questions to think about'), [q('', LX('¿Qué me ha dado energía este mes?', 'What gave me energy this month?')), q('', LX('¿Qué me la ha quitado?', 'What took it away?')), q('', LX('¿Qué quiero repetir el mes que viene?', 'What do I want to repeat next month?'))]),
        how(LX('Un minuto cada noche: unas estrellas y una frase.', 'One minute every night: some stars and one sentence.'), LX('Con unos días verás la curva de tu ánimo y su media.', 'After a few days you will see the curve of your mood and its average.'), LX('Nadie más lo lee: se queda en este dispositivo.', 'Nobody else reads it: it stays on this device.')),
      ];
    },
  },
  {
    id: 'reunion', c: 'trabajo', em: 'i:chat', ic: 'tpl',
    name: T2('Reunión', 'Meeting'),
    d: T2('Qué se habló, qué se decidió y quién hace qué', 'What was discussed, what was decided and who does what'),
    ask: () => [
      { k: 'n', t: 'text', l: LX('¿De qué es la reunión?', 'What is the meeting about?'), ph: LX('Seguimiento del proyecto', 'Project check-in') },
      { k: 'd', t: 'date', l: LX('¿Cuándo es?', 'When is it?'), def: isoOf(tDay(0)) },
      { k: 'who', t: 'list', l: LX('¿Quién va?', 'Who is coming?'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [LX('Yo', 'Me')] },
    ],
    sample: () => ({ n: LX('Lanzamiento de la web', 'Website launch'), d: isoOf(tDay(0)), who: ['Ana', 'Luis', 'Marta'] }),
    make: (a, ex) => {
      const W = a.who.length ? a.who : [LX('Yo', 'Me')], n = i => W[i % W.length], d = fromIso(a.d) || tDay(0), k = Math.round((+d - +tDay(0)) / DAY);
      return [
        a.n || LX('Reunión', 'Meeting'), LX('#reunión', '#meeting'),
        tb('fic', [[LX('Fecha', 'Date'), 'date'], [LX('Hora', 'Time'), 'text'], [LX('Lugar', 'Place'), 'text'], [LX('Asisten', 'Attendees'), 'text']], [[dStr(k), ex ? '10:00' : '', ex ? LX('Sala 2', 'Room 2') : '', W.join(', ')]], { ag: 2 }),
        LX('## Qué hay que tratar', '## What to cover'),
        ex ? LX(['1. Fecha de publicación', '2. Textos que faltan', '3. Quién contesta los correos'], ['1. Launch date', '2. Missing copy', '3. Who answers the emails']) : [q('1. ', LX('Lo primero, lo más importante', 'First, what matters most')), q('2. ', LX('Otro tema', 'Another topic'))],
        LX('## Notas', '## Notes'),
        ex ? LX('Los textos de servicios llegan el jueves. Luis propone publicar primero en español y después en inglés.', 'The service copy arrives on Thursday. Luis suggests launching in one language first and the rest later.') : q('', LX('Lo que se va hablando', 'What is being said')),
        LX('## Qué se ha decidido', '## What was decided'),
        ex ? LX(['- Publicamos el día 15', '- Ana revisa todos los textos'], ['- We launch on the 15th', '- Ana reviews all the copy']) : [q('- ', LX('Una decisión por línea', 'One decision per line'))],
        LX('## Quién hace qué', '## Who does what'),
        tb('tar', [[LX('Tarea', 'Task'), 'text'], [LX('Quién', 'Who'), 'select', { op: W }], [LX('Para', 'By'), 'date'], [LX('Hecha', 'Done'), 'check']], ex ? LX([['Enviar los textos', n(2), dStr(2), true], ['Probar el formulario', n(1), dStr(4), false], ['Avisar a los clientes', n(0), dStr(6), false]], [['Send the copy', n(2), dStr(2), true], ['Test the form', n(1), dStr(4), false], ['Tell the clients', n(0), dStr(6), false]]) : [], { ag: 1, rn: 'tarea', add: LX('Añadir una tarea', 'Add a task') }),
        how(LX('Escribe los temas antes de empezar: la reunión dura menos.', 'Write the topics before you start: the meeting is shorter.'), LX('Cada tarea con su persona y su fecha. Las tuyas salen en «Hoy».', 'Each task with its person and its date. They show in Today.'), LX('Para compartir el acta, usa «Compartir» en el menú de la nota.', 'To share the minutes, use “Share” in the note menu.')),
      ];
    },
  },
);

/* el orden en que se enseñan, dentro de cada apartado */
const TPL_ORD = ['tareas', 'semana', 'mes', 'habitos', 'bitacora', 'menu', 'compra', 'casa', 'familia', 'receta', 'cumples', 'evento', 'mascota', 'coche', 'finanzas', 'suscripciones', 'objetivos', 'viaje', 'lecturas', 'entreno', 'salud', 'comparar', 'curso', 'examen', 'clase', 'tfg', 'idioma', 'proyecto', 'reunion', 'facturas', 'horas', 'empleo'];
