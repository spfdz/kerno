/* ---------- más plantillas: trabajo por cuenta propia, estudios, dinero, salud y casa ---------- */
const HOY = () => ({ def: 'hoy' });
TPLS.push(
  {
    id: 'facturas', c: 'trabajo', em: 'i:receipt', ic: 'tpl',
    name: T2('Facturas y cobros', 'Invoices'),
    d: T2('Qué has cobrado, qué te deben y cuándo vence', 'What you have been paid, what you are owed and when it is due'),
    ask: () => [
      { k: 'who', t: 'list', l: LX('¿Quiénes son tus clientes?', 'Who are your clients?'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [] },
      { k: 'max', t: 'money', l: LX('¿Cuánto quieres facturar este año? (opcional)', 'How much do you want to invoice this year? (optional)'), ph: '24000' },
    ],
    sample: () => ({ who: ['Estudio Norte', LX('Café Central', 'Central Café'), 'Marta Ruiz'], max: 24000 }),
    per: 'year',
    make: (a, ex) => {
      const st = LX(['Por enviar', 'Enviada', 'Cobrada'], ['To send', 'Sent', 'Paid']), W = a.who.length ? a.who : [LX('Primer cliente', 'First client')], n = i => W[i % W.length], [cl, co, im, ve, es, fa] = LX(['Cliente', 'Concepto', 'Importe', 'Vence', 'Estado', 'Facturado'], ['Client', 'For', 'Amount', 'Due', 'Status', 'Invoiced']);
      const X = LX([['Diseño de la web', 1800, -40, 2], ['Carta y menús', 420, -22, 2], ['Mantenimiento de diciembre', 350, -3, 1], ['Fotos de producto', 680, 9, 1], ['Logotipo', 540, 20, 0]], [['Website design', 1800, -40, 2], ['Menus', 420, -22, 2], ['December upkeep', 350, -3, 1], ['Product photos', 680, 9, 1], ['Logo', 540, 20, 0]]);
      return [
        LX('Facturas %año%', 'Invoices %año%'), LX('#facturas', '#invoices'),
        kpi(LX('Este año', 'This year'), [[LX('Cobrado', 'Paid'), `suma «${im}» de @fac donde «${es}» = ${st[2]}`, chNum(a.max) ? fmtMoney(chNum(a.max)) : ''], [LX('Por cobrar', 'Owed to you'), `suma «${im}» de @fac donde «${es}» = ${st[1]}`], [LX('Por enviar', 'To send'), `suma «${im}» de @fac donde «${es}» = ${st[0]}`]]),
        LX('## Facturas', '## Invoices'),
        tb('fac', [[cl, 'select', { op: W }], [co, 'text'], [im, 'money'], [ve, 'date'], [es, 'status', { op: st, def: st[0] }]], ex ? X.map(([c, m, d, s], i) => [n(i), c, m, dStr(d), st[s]]) : [], { ag: 1, np: 'open', add: LX('Añadir una factura', 'Add an invoice') }),
        LX('## Clientes', '## Clients'),
        tb('cli', [[cl, 'text'], [fa, 'calc', { cf: { op: 'sum', t: '@fac', v: im, k: cl } }], [LX('Contacto', 'Contact'), 'text']], W.map((x, i) => [x, '', ex ? ['hola@estudionorte.es', '600 000 021', 'marta@ruiz.es'][i] : '']), { add: LX('Añadir un cliente', 'Add a client') }),
        gr(LX('anillo', 'donut'), '@cli', fa, LX('De quién viene el dinero', 'Where the money comes from')),
        tg(LX('Mis datos para facturar', 'My billing details'), [q('', LX('Nombre, NIF y dirección', 'Name, tax number and address')), q('', LX('Número de cuenta', 'Bank account'))]),
        how(LX('Apunta la factura al hacerla y cambia su estado cuando la envíes y cuando la cobres.', 'Add the invoice when you write it, and change its status when you send it and when you get paid.'), LX('El día que vence te avisaré en «Hoy», hasta que la marques como cobrada.', 'I will remind you in Today on the day it is due, until you mark it as paid.'), LX('Al pulsar «Empezar el año siguiente», pasan las que siguen sin cobrar.', 'When you press “Start next year”, the unpaid ones move on.')),
      ];
    },
  },
  {
    id: 'horas', c: 'trabajo', em: 'i:stopwatch', ic: 'tpl',
    name: T2('Horas de trabajo', 'Time sheet'),
    d: T2('Apuntas las horas y sabes cuánto cobrar', 'Log your hours and know what to charge'),
    ask: () => [{ k: 'p', t: 'pairs', money: 1, l: LX('¿En qué trabajas y a cuánto la hora?', 'What do you work on, and at what hourly rate?'), hint: LX('Si no cobras por horas, deja el precio en blanco.', 'If you do not charge by the hour, leave the rate blank.'), def: LX([{ l: 'Proyecto 1', v: '' }, { l: 'Proyecto 2', v: '' }], [{ l: 'Project 1', v: '' }, { l: 'Project 2', v: '' }]) }],
    sample: () => ({ p: LX([{ l: 'Web de la tienda', v: 35 }, { l: 'Clases', v: 20 }, { l: 'Gestión', v: '' }], [{ l: 'Shop website', v: 35 }, { l: 'Lessons', v: 20 }, { l: 'Admin', v: '' }]) }),
    per: 'month',
    make: (a, ex) => {
      const P = a.p.filter(x => x.l), n = i => P[i % P.length]?.l || '', [pr, ho, eh, im] = LX(['Proyecto', 'Horas', 'Precio por hora', 'Importe'], ['Project', 'Hours', 'Hourly rate', 'Amount']);
      const X = LX([[-6, 0, 'Página de inicio', 5], [-5, 1, 'Dos alumnos', 3], [-3, 0, 'Carrito y pagos', 6.5], [-2, 2, 'Correos y facturas', 1.5], [-1, 0, 'Pruebas en el móvil', 4], [0, 1, 'Preparar examen', 2]], [[-6, 0, 'Home page', 5], [-5, 1, 'Two students', 3], [-3, 0, 'Cart and payments', 6.5], [-2, 2, 'Emails and invoices', 1.5], [-1, 0, 'Testing on phones', 4], [0, 1, 'Prepare exam', 2]]);
      return [
        LX('Horas · %mes%', 'Hours · %mes%'), LX('#horas', '#hours'),
        kpi(LX('Este mes', 'This month'), [[ho, `suma «${ho}» de @hor`], [LX('Para cobrar', 'To charge'), `suma «${im}» de @pro`], [LX('Media por apunte', 'Average entry'), `media «${ho}» de @hor`]]),
        LX('## Día a día', '## Day by day'),
        tb('hor', [[LX('Fecha', 'Date'), 'date', HOY()], [pr, 'select', { op: P.map(x => x.l) }], [LX('Qué hice', 'What I did'), 'text'], [ho, 'number']], ex ? X.map(([d, p, t, h]) => [dStr(d), n(p), t, fmtN(h)]) : [], { ag: 0, np: 'clear', add: LX('Apuntar horas', 'Log hours') }),
        LX('## Por proyecto', '## By project'),
        tb('pro', [[pr, 'text'], [eh, 'money'], [ho, 'calc', { cf: { op: 'sum', t: '@hor', v: ho, k: pr } }], [im, 'calc', { cf: { op: 'mul', a: eh, b: ho } }]], P.map(x => [x.l, +x.v ? +x.v : '']), { add: LX('Añadir un proyecto', 'Add a project') }),
        gr(LX('anillo', 'donut'), '@pro', ho, LX('En qué se van las horas', 'Where the hours go')),
        how(LX('Apunta las horas al acabar, con su proyecto. Media hora es 0,5.', 'Log the hours when you finish, with their project. Half an hour is 0.5.'), LX('El importe de cada proyecto se calcula con su precio.', 'Each project’s amount is worked out from its rate.'), LX('Al pulsar «Empezar el mes siguiente», los proyectos se quedan y las horas empiezan de cero.', 'When you press “Start next month”, the projects stay and the hours start from zero.')),
      ];
    },
  },
  {
    id: 'empleo', c: 'trabajo', em: 'i:case', ic: 'tpl',
    name: T2('Buscar trabajo', 'Job search'),
    d: T2('Cada oferta, en qué punto está y qué toca ahora', 'Every application, where it stands and what is next'),
    ask: () => [
      { k: 'r', t: 'text', l: LX('¿De qué buscas trabajo?', 'What job are you looking for?'), ph: LX('Diseño de producto', 'Product design') },
      { k: 'e', t: 'list', l: LX('¿Dónde te gustaría trabajar?', 'Where would you like to work?'), hint: LX('Las que ya tengas en mente. Podrás añadir más.', 'The ones you already have in mind. You can add more.'), ph: LX('Escribe una empresa y pulsa Intro', 'Type a company and press Enter'), def: [] },
    ],
    sample: () => ({ r: LX('Diseño de producto', 'Product design'), e: ['Nómada', 'Banco Azul', 'Taller 9', 'Lumen', 'Ribera'] }),
    make: (a, ex) => {
      const st = LX(['Por enviar', 'Enviada', 'Entrevista', 'Oferta', 'Descartada'], ['To send', 'Sent', 'Interview', 'Offer', 'Rejected']), [em, pu, es, pa] = LX(['Empresa', 'Puesto', 'Estado', 'Siguiente paso'], ['Company', 'Role', 'Status', 'Next step']), X = [[2, 2], [1, 5], [3, 8], [0, 1], [4, '']];
      return [
        a.r ? `${LX('Buscar trabajo', 'Job search')} · ${a.r}` : LX('Buscar trabajo', 'Job search'), LX('#empleo', '#jobs'),
        kpi(LX('Cómo va', 'How it is going'), [[LX('Enviadas', 'Sent'), `filas de @ofe donde «${es}» ≠ ${st[0]}`], [LX('Entrevistas', 'Interviews'), `filas de @ofe donde «${es}» = ${st[2]}|${st[3]}`], [LX('Ofertas', 'Offers'), `filas de @ofe donde «${es}» = ${st[3]}`]]),
        LX('## Candidaturas', '## Applications'),
        tb('ofe', [[em, 'text'], [pu, 'text'], [es, 'status', { op: st, def: st[0] }], [pa, 'date']], a.e.map((x, i) => (ex ? [x, a.r, st[X[i][0]], X[i][1] === '' ? '' : dStr(X[i][1])] : [x, a.r || '', st[0]])), { ag: 1, rn: 'libre', add: LX('Añadir una candidatura', 'Add an application') }),
        LX('## Mi presentación', '## My pitch'),
        ex ? LX('> Llevo cinco años diseñando productos digitales. Me gusta hablar con quien los usa y quitar lo que sobra.', '> I have spent five years designing digital products. I like talking to the people who use them and removing what is not needed.') : q('> ', LX('Quién eres y qué sabes hacer, en dos frases', 'Who you are and what you do, in two sentences')),
        LX('## Antes de cada entrevista', '## Before each interview'),
        LX(['- [ ] Leer la oferta otra vez y apuntar qué piden', '- [ ] Buscar qué hace la empresa y quién me entrevista', '- [ ] Preparar dos ejemplos de cosas que hice', '- [ ] Pensar tres preguntas para ellos'], ['- [ ] Read the ad again and note what they ask for', '- [ ] Look up what the company does and who I will meet', '- [ ] Prepare two examples of things I did', '- [ ] Think of three questions for them']),
        tg(LX('Preguntas que suelen hacer', 'Questions they usually ask'), LX([['Háblame de ti', 'Quién eres, qué has hecho y por qué este puesto'], ['¿Por qué quieres trabajar aquí?', 'Algo concreto de la empresa que te guste'], ['Cuéntame un problema que resolviste', 'Qué pasaba, qué hiciste y qué cambió'], ['¿Cuánto quieres cobrar?', 'Una cifra que hayas mirado antes']], [['Tell me about yourself', 'Who you are, what you have done and why this role'], ['Why do you want to work here?', 'Something specific you like about the company'], ['Tell me about a problem you solved', 'What was wrong, what you did and what changed'], ['What salary do you expect?', 'A figure you have checked beforehand']]).map(([x, y]) => `${x} :: ${y}`)),
        how(LX('Cambia el estado de cada candidatura según avance y pon el día del siguiente paso: te avisaré en «Hoy».', 'Change each application’s status as it moves on and set the day of the next step: I will remind you in Today.'), LX('Pulsa «Abrir» en una empresa para guardar la oferta y tus notas de la entrevista.', 'Press “Open” on a company to keep the ad and your interview notes.'), LX('Las preguntas son tarjetas: practícalas en Repaso con tus respuestas.', 'The questions are cards: practise them in Review with your own answers.')),
      ];
    },
  },
  {
    id: 'tfg', c: 'estudio', em: 'i:diploma', ic: 'tpl',
    name: T2('Trabajo largo o TFG', 'Thesis or long paper'),
    d: T2('Las partes con su fecha, las palabras y las fuentes', 'Parts with their dates, word counts and sources'),
    ask: () => [
      { k: 't', t: 'text', l: LX('¿De qué va?', 'What is it about?'), ph: LX('El agua en las ciudades', 'Water in cities') },
      { k: 'd', t: 'date', half: 1, l: LX('¿Cuándo se entrega?', 'When is it due?'), def: isoOf(tDay(90)) },
      { k: 'w', t: 'num', half: 1, l: LX('¿Cuántas palabras?', 'How many words?'), ph: '10000' },
      { k: 'p', t: 'list', l: LX('Las partes', 'The parts'), def: LX(['Introducción', 'Marco teórico', 'Metodología', 'Resultados', 'Conclusiones'], ['Introduction', 'Background', 'Method', 'Results', 'Conclusions']) },
    ],
    sample: () => ({ t: LX('El agua en las ciudades', 'Water in cities'), d: isoOf(tDay(60)), w: 10000, p: LX(['Introducción', 'Marco teórico', 'Metodología', 'Resultados', 'Conclusiones'], ['Introduction', 'Background', 'Method', 'Results', 'Conclusions']) }),
    make: (a, ex) => {
      const st = ST3(), d = fromIso(a.d) || tDay(90), D = Math.max(a.p.length || 1, Math.round((+d - +tDay(0)) / DAY) - 7), N = Math.max(1, a.p.length), w = chNum(a.w) || 0, share = i => (w ? Math.round((w * (N > 3 ? (i === 0 || i === N - 1 ? 0.12 : 0.76 / (N - 2)) : 1 / N)) / 50) * 50 : ''), [pa, wo, me, av, en, es] = LX(['Parte', 'Palabras', 'Meta', 'Avance', 'Para el', 'Estado'], ['Part', 'Words', 'Target', 'Progress', 'By', 'Status']), X = [[1150, 2], [2100, 1], [600, 1], [0, 0], [0, 0]];
      return [
        a.t || LX('Mi trabajo', 'My paper'), LX('#trabajo', '#paper'),
        kpi(LX('Cómo voy', 'How I am doing'), [[LX('Días para la entrega', 'Days to deadline'), `días hasta ${isoOf(d)}`], [wo, `suma «${wo}» de @par`, w ? String(w) : ''], [LX('Partes listas', 'Parts done'), `filas de @par donde «${es}» = ${st[2]}`, `filas de @par`]]),
        LX('## Las partes', '## The parts'),
        tb('par', [[pa, 'text'], [wo, 'number'], [me, 'number'], [av, 'calc', { cf: { op: 'pct', a: wo, b: me } }], [en, 'date'], [es, 'status', { op: st, def: st[0] }]], a.p.map((x, i) => [x, ex ? fmtN(X[i][0]) : '', share(i) === '' ? '' : fmtN(share(i)), '', dStr(Math.round((D * (i + 1)) / N)), st[ex ? X[i][1] : 0]]), { ag: 1, rn: 'tarea', add: LX('Añadir una parte', 'Add a part') }),
        LX('## La idea', '## The idea'),
        ex ? LX('> ¿Cómo pueden las ciudades aprovechar el agua de lluvia sin grandes obras?', '> How can cities use rainwater without major works?') : q('> ', LX('La pregunta que quieres contestar, en una frase', 'The question you want to answer, in one sentence')),
        LX('## Fuentes', '## Sources'),
        tb('fue', [[LX('Título', 'Title'), 'text'], [LX('Autor', 'Author'), 'text'], [LX('Año', 'Year'), 'text'], [LX('Para qué me sirve', 'What it is for'), 'text'], [LX('Leída', 'Read'), 'check']], ex ? LX([['Ciudades esponja', 'K. Yu', '2015', 'Definición y ejemplos', true], ['Drenaje urbano', 'P. Molina', '2019', 'Datos de costes', false]], [['Sponge cities', 'K. Yu', '2015', 'Definition and examples', true], ['Urban drainage', 'P. Molina', '2019', 'Cost figures', false]]) : [], { ag: 0, add: LX('Añadir una fuente', 'Add a source') }),
        LX('## Dudas para la tutoría', '## Questions for my supervisor'),
        ex ? LX(['- [ ] ¿Cuántas entrevistas hacen falta?', '- [x] Formato de las citas'], ['- [ ] How many interviews are enough?', '- [x] Citation format']) : [q('- [ ] ', LX('Algo que preguntar', 'Something to ask'))],
        how(LX('Las fechas reparten el trabajo y dejan la última semana para repasar. Cámbialas si lo necesitas.', 'The dates spread the work and leave the last week to review. Change them if you need to.'), LX('Pon cuántas palabras llevas en cada parte: el avance se calcula solo.', 'Write how many words you have in each part: the progress is worked out for you.'), LX('Pulsa «Abrir» en una parte para escribirla en su propia nota.', 'Press “Open” on a part to write it in its own note.')),
      ];
    },
  },
  {
    id: 'idioma', c: 'estudio', em: 'i:translate', ic: 'tpl',
    name: T2('Aprender un idioma', 'Learn a language'),
    d: T2('Palabras que se convierten en tarjetas y minutos de práctica', 'Words that become cards, and minutes of practice'),
    ask: () => [
      { k: 'l', t: 'text', l: LX('¿Qué idioma estudias?', 'Which language are you learning?'), ph: LX('Italiano', 'Italian') },
      { k: 'm', t: 'num', l: LX('¿Cuántos minutos quieres practicar al mes?', 'How many minutes do you want to practise a month?'), ph: '600' },
    ],
    sample: () => ({ l: LX('Italiano', 'Italian'), m: 600 }),
    per: 'month',
    make: (a, ex) => {
      const K = LX(['Escuchar', 'Hablar', 'Leer', 'Escribir'], ['Listening', 'Speaking', 'Reading', 'Writing']), [fe, qu, mi, no] = LX(['Fecha', 'Qué', 'Minutos', 'Con qué'], ['Date', 'What', 'Minutes', 'With what']), X = LX([[-6, 0, 25, 'Pódcast'], [-5, 2, 30, 'Un cuento'], [-3, 1, 45, 'Clase con Giulia'], [-2, 0, 20, 'Canciones'], [-1, 3, 25, 'Diario'], [0, 1, 40, 'Intercambio']], [[-6, 0, 25, 'Podcast'], [-5, 2, 30, 'A short story'], [-3, 1, 45, 'Lesson with Giulia'], [-2, 0, 20, 'Songs'], [-1, 3, 25, 'Journal'], [0, 1, 40, 'Exchange']]);
      return [
        `${a.l || LX('Idioma', 'Language')} · %mes%`, LX('#idiomas', '#languages'),
        kpi(LX('Este mes', 'This month'), [[mi, `suma «${mi}» de @pra`, String(chNum(a.m) || 600)], [LX('Ratos de práctica', 'Practice sessions'), 'filas de @pra'], [LX('Media por rato', 'Average session'), `media «${mi}» de @pra`]]),
        LX('## Palabras nuevas', '## New words'),
        ex ? LX(['la finestra ::: la ventana', 'magari ::: ojalá, quizás', 'scegliere ::: elegir', 'comunque ::: de todas formas'], ['la finestra ::: the window', 'magari ::: maybe, I wish', 'scegliere ::: to choose', 'comunque ::: anyway']) : [q('', LX('palabra ::: traducción', 'word ::: translation')), q('', LX('Otra palabra', 'Another word'))],
        LX('## Frases que quiero usar', '## Phrases I want to use'),
        ex ? LX(['Non vedo l’ora ::: Tengo muchas ganas', 'Mi sa che piove ::: Me parece que llueve'], ['Non vedo l’ora ::: I can’t wait', 'Mi sa che piove ::: I think it is raining']) : q('', LX('frase ::: qué significa', 'phrase ::: what it means')),
        LX('## Práctica', '## Practice'),
        tb('pra', [[fe, 'date', HOY()], [qu, 'select', { op: K }], [mi, 'number'], [no, 'text']], ex ? X.map(([d, k, m, t]) => [dStr(d), K[k], m, t]) : [], { ag: 0, np: 'clear', add: LX('Apuntar un rato', 'Log a session') }),
        gr(LX('anillo', 'donut'), '@pra', mi, LX('Qué practico más', 'What I practise most'), [LX('etiquetas: ', 'labels: ') + qu]),
        tg(LX('Se me resiste', 'What I still get wrong'), [ex ? LX('- Cuándo usar «di» y cuándo «da»', '- When to use “di” and when “da”') : q('- ', LX('Una regla o un sonido que te cuesta', 'A rule or a sound you find hard'))]),
        how(LX('Escribe `palabra ::: traducción` y se convierte en dos tarjetas, una en cada sentido.', 'Type `word ::: translation` and it becomes two cards, one in each direction.'), LX('Repásalas en «Repaso»: te las preguntaré justo antes de que las olvides.', 'Go over them in Review: I will ask you just before you forget them.'), LX('Al pulsar «Empezar el mes siguiente», tus palabras se quedan en esta nota y siguen en Repaso.', 'When you press “Start next month”, your words stay in this note and in Review.')),
      ];
    },
  },
  {
    id: 'entreno', c: 'personal', em: 'i:dumbbell', ic: 'tpl',
    name: T2('Entrenamiento', 'Workouts'),
    d: T2('Lo que haces cada día y cuánto mejoras', 'What you do each day and how much you improve'),
    ask: () => [
      { k: 'n', t: 'num', l: LX('¿Cuántos días al mes quieres moverte?', 'How many days a month do you want to be active?'), ph: '12' },
      { k: 'e', t: 'list', l: LX('¿Qué haces?', 'What do you do?'), def: LX(['Fuerza', 'Correr', 'Caminar'], ['Strength', 'Running', 'Walking']) },
    ],
    sample: () => ({ n: 12, e: LX(['Fuerza', 'Correr', 'Bici', 'Yoga'], ['Strength', 'Running', 'Cycling', 'Yoga']) }),
    per: 'month',
    make: (a, ex) => {
      const E = a.e.length ? a.e : LX(['Fuerza', 'Correr'], ['Strength', 'Running']), [fe, qu, mi, co, an] = LX(['Fecha', 'Qué', 'Minutos', 'Cómo me sentí', 'Notas'], ['Date', 'What', 'Minutes', 'How it felt', 'Notes']), X = LX([[-13, 0, 45, 4, 'Pierna'], [-11, 1, 32, 3, '5 km'], [-9, 0, 50, 4, 'Espalda'], [-7, 3, 30, 5, ''], [-5, 1, 35, 4, '5,6 km'], [-3, 2, 60, 5, 'Con Dani'], [-1, 0, 48, 4, 'Pierna']], [[-13, 0, 45, 4, 'Legs'], [-11, 1, 32, 3, '5 km'], [-9, 0, 50, 4, 'Back'], [-7, 3, 30, 5, ''], [-5, 1, 35, 4, '5.6 km'], [-3, 2, 60, 5, 'With Dani'], [-1, 0, 48, 4, 'Legs']]);
      const [mk, em, ah, me] = LX(['Marca', 'Al empezar', 'Ahora', 'Mejora'], ['Record', 'At the start', 'Now', 'Change']);
      return [
        LX('Entrenamiento · %mes%', 'Workouts · %mes%'), LX('#entreno', '#workout'),
        kpi(LX('Este mes', 'This month'), [[LX('Días', 'Days'), 'filas de @ses', String(chNum(a.n) || 12)], [mi, `suma «${mi}» de @ses`], [LX('Sensación media', 'Average feeling'), `media «${co}» de @ses`]]),
        LX('## Lo que he hecho', '## What I did'),
        tb('ses', [[fe, 'date', HOY()], [qu, 'select', { op: E }], [mi, 'number'], [co, 'stars'], [an, 'text']], ex ? X.map(([d, k, m, s, t]) => [dStr(d), E[k % E.length], m, s, t]) : [], { ag: 0, np: 'clear', add: LX('Apuntar un entreno', 'Log a workout') }),
        gr(LX('columnas', 'columns'), '@ses', mi, LX('Minutos cada día', 'Minutes each day'), [LX('referencia: media', 'reference: average')]),
        LX('## Mis marcas', '## My records'),
        tb('mar', [[mk, 'text'], [em, 'number'], [ah, 'number'], [me, 'calc', { cf: { op: 'sub', a: ah, b: em } }]], ex ? LX([['Sentadilla (kg)', 40, 55], ['Flexiones seguidas', 8, 16], ['Correr sin parar (min)', 15, 35]], [['Squat (kg)', 40, 55], ['Push-ups in a row', 8, 16], ['Running without stopping (min)', 15, 35]]) : [], { add: LX('Añadir una marca', 'Add a record') }),
        tg(LX('Meses anteriores', 'Previous months'), [tb('his', [[LX('Mes', 'Month'), 'text'], [LX('Días', 'Days'), 'number'], [mi, 'number']], ex ? LX([['Octubre', 9, 380], ['Noviembre', 11, 465]], [['October', 9, 380], ['November', 11, 465]]) : [], { np: 'hist' })]),
        how(LX('Apunta cada entreno al acabar: qué, cuánto rato y qué tal.', 'Log each workout when you finish: what, how long and how it went.'), LX('En «Mis marcas» pon lo que quieras mejorar; la diferencia se calcula sola.', 'In “My records” write what you want to improve; the change is worked out for you.'), LX('Al pulsar «Empezar el mes siguiente», se guarda el resumen y las marcas siguen.', 'When you press “Start next month”, the summary is saved and the records stay.')),
      ];
    },
  },
  {
    id: 'salud', c: 'personal', em: 'i:steth', ic: 'tpl',
    name: T2('Salud', 'Health'),
    d: T2('Citas, medicación y preguntas para el médico', 'Appointments, medicines and questions for the doctor'),
    ask: () => [
      { k: 'n', t: 'text', l: LX('¿De quién es?', 'Who is it for?'), hint: LX('Puedes tener una por persona.', 'You can keep one per person.'), ph: LX('Mi nombre', 'My name') },
      { k: 'm', t: 'list', l: LX('¿Qué medicación toma? (opcional)', 'Which medicines do they take? (optional)'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [] },
    ],
    sample: () => ({ n: 'Carmen', m: LX(['Medicamento A', 'Medicamento B'], ['Medicine A', 'Medicine B']) }),
    make: (a, ex) => {
      const [fe, mx, mn, pu] = LX(['Fecha', 'Máxima', 'Mínima', 'Pulso'], ['Date', 'Upper', 'Lower', 'Pulse']);
      return [
        a.n ? `${LX('Salud de', 'Health of')} ${a.n}` : LX('Salud', 'Health'), LX('#salud', '#health'),
        LX('## Lo que hay que saber', '## What to know'),
        tb('fic', [[LX('Qué', 'What'), 'text'], [LX('Detalle', 'Detail'), 'text']], LX([['Grupo sanguíneo', ex ? 'A+' : ''], ['Alergias', ex ? 'Ninguna conocida' : ''], ['Centro de salud', ex ? 'Centro Norte · 900 000 010' : ''], ['Avisar a', ex ? 'Laura (hija) · 600 000 012' : '']], [['Blood type', ex ? 'A+' : ''], ['Allergies', ex ? 'None known' : ''], ['Clinic', ex ? 'North Clinic · 900 000 010' : ''], ['Call', ex ? 'Laura (daughter) · 600 000 012' : '']]), { ag: 0, add: LX('Añadir un dato', 'Add a detail') }),
        LX('## Citas', '## Appointments'),
        tb('cit', [[LX('Con quién', 'With'), 'text'], [LX('Día', 'Day'), 'date'], [LX('Hora', 'Time'), 'text'], [LX('Hecha', 'Done'), 'check']], ex ? LX([['Análisis de sangre', dStr(-6), '8:30', true], ['Médica de cabecera', dStr(3), '11:20', false], ['Oculista', dStr(24), '17:00', false]], [['Blood test', dStr(-6), '8:30', true], ['Family doctor', dStr(3), '11:20', false], ['Optician', dStr(24), '17:00', false]]) : [], { ag: 1, rn: 'libre', add: LX('Añadir una cita', 'Add an appointment') }),
        LX('## Para preguntar en la próxima', '## To ask next time'),
        ex ? LX(['- [ ] ¿Repetimos el análisis?', '- [ ] Me mareo al levantarme'], ['- [ ] Do we repeat the test?', '- [ ] I feel dizzy when I get up']) : [q('- [ ] ', LX('Algo que no se te olvide contar', 'Something you do not want to forget'))],
        LX('## Medicación', '## Medicines'),
        tb('med', [[LX('Nombre', 'Name'), 'text'], [LX('Cuándo', 'When'), 'text'], [LX('Quién la mandó', 'Prescribed by'), 'text'], [LX('Hasta', 'Until'), 'date']], a.m.map((x, i) => (ex ? [x, LX(['Con el desayuno', 'Por la noche'], ['With breakfast', 'At night'])[i], LX('Médica de cabecera', 'Family doctor'), i ? dStr(20) : ''] : [x])), { ag: 0, add: LX('Añadir un medicamento', 'Add a medicine') }),
        tg(LX('Tensión y pulso', 'Blood pressure and pulse'), [
          gr(LX('línea', 'line'), '@ten', mx, LX('Tensión', 'Blood pressure'), [LX('comparar con: ', 'compare with: ') + mn]),
          tb('ten', [[fe, 'date', HOY()], [mx, 'number'], [mn, 'number'], [pu, 'number']], ex ? [[-28, 126, 80, 72], [-21, 124, 79, 70], [-14, 121, 78, 71], [-7, 123, 77, 69], [0, 119, 76, 68]].map(([d, ...v]) => [dStr(d), ...v]) : [], { ag: 0, add: LX('Apuntar una medida', 'Log a reading') }),
        ]),
        how(LX('Copia la medicación tal como la escribió tu médico. Kerno solo la guarda, no da consejos.', 'Copy the medicines exactly as your doctor wrote them. Kerno only stores them; it gives no advice.'), LX('Las citas salen en «Hoy» cuando llega su día.', 'Appointments show in Today when their day comes.'), LX('Para llevarla a la consulta, usa «Exportar a PDF» en el menú de la nota.', 'To take it to the doctor, use “Export to PDF” in the note menu.')),
      ];
    },
  },
  {
    id: 'suscripciones', c: 'personal', em: 'i:repeat', ic: 'tpl',
    name: T2('Suscripciones', 'Subscriptions'),
    d: T2('Cuánto te cuestan al año y cuándo se renuevan', 'What they cost a year and when they renew'),
    ask: () => [{ k: 's', t: 'pairs', money: 1, l: LX('¿Qué pagas todos los meses?', 'What do you pay every month?'), hint: LX('Con lo que cuesta al mes. Las anuales las pones después.', 'With what each costs a month. Yearly ones can be added later.'), def: LX([{ l: 'Música', v: '' }, { l: 'Series', v: '' }, { l: 'Gimnasio', v: '' }, { l: 'Nube', v: '' }], [{ l: 'Music', v: '' }, { l: 'TV shows', v: '' }, { l: 'Gym', v: '' }, { l: 'Cloud', v: '' }]) }],
    sample: () => ({ s: LX([{ l: 'Gimnasio', v: 35 }, { l: 'Series', v: 13.99 }, { l: 'Música', v: 10.99 }, { l: 'Nube', v: 2.99 }], [{ l: 'Gym', v: 35 }, { l: 'TV shows', v: 13.99 }, { l: 'Music', v: 10.99 }, { l: 'Cloud', v: 2.99 }]) }),
    make: (a, ex) => {
      const [se, pr, ve, an, re, us] = LX(['Servicio', 'Precio', 'Veces al año', 'Al año', 'Se renueva', 'Lo uso'], ['Service', 'Price', 'Times a year', 'Per year', 'Renews', 'I use it']), al = LX('Al año', 'Per year');
      const R = a.s.filter(x => x.l).map((x, i) => [x.l, +x.v ? +x.v : '', 12, '', ex ? dStr([4, 11, 17, 25][i]) : '', ex ? [3, 5, 5, 4][i] : '']);
      if (ex) R.push(LX(['Seguro del móvil', 59, 1, '', dStr(70), 1], ['Phone insurance', 59, 1, '', dStr(70), 1]));
      return [
        LX('Suscripciones', 'Subscriptions'), LX('#suscripciones', '#subscriptions'),
        kpi(LX('Lo que cuestan', 'What they cost'), [[al, `suma «${an}» de @sus`], [LX('Al mes', 'Per month'), `«${al}» / 12`], [LX('Cuántas son', 'How many'), 'filas de @sus']]),
        tb('sus', [[se, 'text'], [pr, 'money'], [ve, 'number', { def: '12' }], [an, 'calc', { cf: { op: 'mul', a: pr, b: ve } }], [re, 'date'], [us, 'stars']], R, { ag: 1, add: LX('Añadir una suscripción', 'Add a subscription') }),
        gr(LX('barras', 'bars'), '@sus', an, LX('De más a menos cara', 'From most to least expensive'), [LX('orden: mayor', 'sort: desc')]),
        LX('## Para dar de baja', '## To cancel'),
        ex ? LX(['- [ ] El seguro del móvil, antes de que se renueve'], ['- [ ] The phone insurance, before it renews']) : [q('- [ ] ', LX('La que menos usas', 'The one you use least'))],
        how(LX('En «Veces al año» pon 12 si se paga cada mes, 4 si es cada tres meses y 1 si es anual.', 'In “Times a year” write 12 if it is monthly, 4 if quarterly and 1 if yearly.'), LX('El día que se renueva te avisaré en «Hoy», a tiempo de decidir.', 'I will remind you in Today on the day it renews, in time to decide.'), LX('Pon estrellas a lo que de verdad usas: lo caro con pocas estrellas es lo primero que sobra.', 'Give stars to what you really use: expensive with few stars is the first to go.')),
      ];
    },
  },
  {
    id: 'comparar', c: 'personal', em: 'i:scale', ic: 'tpl',
    name: T2('Decidir una compra', 'Compare before buying'),
    d: T2('Pones las opciones, las puntúas y ves cuál gana', 'List the options, score them and see which one wins'),
    ask: () => [
      { k: 'q', t: 'text', l: LX('¿Qué quieres comprar?', 'What do you want to buy?'), ph: LX('Un portátil', 'A laptop') },
      { k: 'o', t: 'list', l: LX('¿Qué opciones tienes?', 'What are your options?'), ph: LX('Escribe una y pulsa Intro', 'Type one and press Enter'), def: LX(['Opción A', 'Opción B'], ['Option A', 'Option B']) },
      { k: 'm', t: 'money', l: LX('¿Cuánto quieres gastar como mucho? (opcional)', 'What is the most you want to spend? (optional)'), ph: '900' },
    ],
    sample: () => ({ q: LX('Un portátil', 'A laptop'), o: LX(['Modelo ligero', 'Modelo potente', 'Reacondicionado'], ['Light model', 'Powerful model', 'Refurbished']), m: 900 }),
    make: (a, ex) => {
      const [op, pr, ca, en, pt] = LX(['Opción', 'Precio', 'Calidad', 'Es lo que necesito', 'Puntos'], ['Option', 'Price', 'Quality', 'Fits my needs', 'Points']), X = [[849, 4, 5], [1190, 5, 3], [520, 3, 4]];
      const PC = LX([[['Pesa poco, batería de todo el día'], ['Pocos puertos']], [['Muy rápido'], ['Caro y pesado']], [['Barato, con garantía de un año'], ['Batería usada']]], [[['Light, battery lasts all day'], ['Few ports']], [['Very fast'], ['Expensive and heavy']], [['Cheap, one-year warranty'], ['Used battery']]]);
      return [
        a.q ? `${LX('Decidir', 'Choosing')} · ${a.q}` : LX('Decidir una compra', 'Compare before buying'), LX('#compras', '#buying'),
        kpi(LX('De un vistazo', 'At a glance'), [[LX('Mejor puntuación', 'Best score'), `max «${pt}» de @opc`, '10'], [LX('La más barata', 'Cheapest'), `min «${pr}» de @opc`, chNum(a.m) ? fmtMoney(chNum(a.m)) : ''], [LX('Opciones', 'Options'), 'filas de @opc']]),
        LX('## Las opciones', '## The options'),
        tb('opc', [[op, 'text'], [pr, 'money'], [ca, 'stars'], [en, 'stars'], [pt, 'calc', { cf: { op: 'add', a: ca, b: en } }]], a.o.map((x, i) => (ex ? [x, ...X[i]] : [x])), { ag: 0, rn: 'libre', add: LX('Añadir una opción', 'Add an option') }),
        gr(LX('barras', 'bars'), '@opc', pt, LX('Quién va ganando', 'Who is winning'), [LX('orden: mayor', 'sort: desc')]),
        LX('## Lo bueno y lo malo', '## Pros and cons'),
        a.o.slice(0, 6).map((x, i) => ['### ' + x, ...(ex ? [`- ${LX('A favor', 'For')}: ${PC[i][0][0]}`, `- ${LX('En contra', 'Against')}: ${PC[i][1][0]}`] : [q('- ', LX('A favor', 'For')), q('- ', LX('En contra', 'Against'))])]),
        LX('## Mi decisión', '## My decision'),
        ex ? LX('> [!tip] El ligero: entra en el presupuesto y lo voy a llevar encima todos los días.', '> [!tip] The light one: it fits the budget and I will carry it every day.') : q('> [!tip] ', LX('Cuál y por qué, para no darle más vueltas', 'Which one and why, so you can stop thinking about it')),
        how(LX('Puntúa cada opción de una a cinco estrellas. Los puntos se suman solos.', 'Score each option from one to five stars. The points add up by themselves.'), LX('Pulsa «Abrir» en una opción para guardar enlaces y capturas.', 'Press “Open” on an option to keep links and screenshots.'), LX('Si dos empatan, gana la que menos dudas te deje.', 'If two tie, pick the one that leaves you with fewer doubts.')),
      ];
    },
  },
  {
    id: 'coche', c: 'casa', em: 'i:car', ic: 'tpl',
    name: T2('Coche', 'Car'),
    d: T2('Revisiones a tiempo y lo que te cuesta', 'Services on time and what it costs you'),
    ask: () => [{ k: 'n', t: 'text', l: LX('¿Qué coche es?', 'Which car is it?'), ph: LX('El coche de casa', 'The family car') }],
    sample: () => ({ n: LX('El coche de casa', 'The family car') }),
    per: 'year',
    make: (a, ex) => {
      const K = LX(['Combustible', 'Taller', 'Seguro', 'Peajes y parking', 'Otros'], ['Fuel', 'Garage', 'Insurance', 'Tolls and parking', 'Other']), [fe, qu, im, km] = LX(['Fecha', 'En qué', 'Importe', 'Kilómetros'], ['Date', 'What for', 'Amount', 'Kilometres']), X = [[-80, 2, 310, ''], [-52, 0, 58, 84200], [-31, 1, 145, 84900], [-20, 0, 61.5, 85300], [-9, 3, 12.4, ''], [-2, 0, 55, 86050]];
      return [
        `${a.n || LX('Coche', 'Car')} · %año%`, LX('#coche', '#car'),
        kpi(LX('Este año', 'This year'), [[LX('Gastado', 'Spent'), `suma «${im}» de @gas`], [K[0], `suma «${im}» de @gas donde «${qu}» = ${K[0]}`], [LX('Kilómetros', 'Kilometres'), `max «${km}» de @gas`]]),
        LX('## Lo que toca', '## What is due'),
        tb('rev', [[LX('Qué', 'What'), 'text'], [LX('Cada cuánto', 'How often'), 'text'], [LX('La próxima', 'Next'), 'date'], [LX('Hecho', 'Done'), 'check']], LX([['Cambio de aceite', 'Cada año o 15.000 km', ex ? dStr(12) : '', ''], ['Pasar la inspección', 'Lo que diga la pegatina', ex ? dStr(74) : '', ''], ['Renovar el seguro', 'Cada año', ex ? dStr(280) : '', ''], ['Presión de las ruedas', 'Cada mes', ex ? dStr(5) : '', '']], [['Oil change', 'Every year or 15,000 km', ex ? dStr(12) : '', ''], ['Inspection', 'As required where you live', ex ? dStr(74) : '', ''], ['Renew the insurance', 'Every year', ex ? dStr(280) : '', ''], ['Tyre pressure', 'Every month', ex ? dStr(5) : '', '']]), { ag: 1, add: LX('Añadir una revisión', 'Add a service') }),
        LX('## Gastos', '## Costs'),
        tb('gas', [[fe, 'date', HOY()], [qu, 'select', { op: K }], [im, 'money'], [km, 'number']], ex ? X.map(([d, k, m, z]) => [dStr(d), K[k], m, z === '' ? '' : fmtN(z)]) : [], { ag: 0, np: 'clear', add: LX('Apuntar un gasto', 'Log a cost') }),
        gr(LX('anillo', 'donut'), '@gas', im, LX('En qué se va', 'Where it goes'), [LX('etiquetas: ', 'labels: ') + qu]),
        tg(LX('Datos del coche', 'Car details'), [tb('dat', [[LX('Qué', 'What'), 'text'], [LX('Detalle', 'Detail'), 'text']], LX([['Matrícula', ex ? '0000 ABC' : ''], ['Seguro y teléfono de asistencia', ex ? '900 000 030' : ''], ['Taller de confianza', ex ? 'Talleres Río · 900 000 031' : ''], ['Medida de las ruedas', ex ? '205/55 R16' : '']], [['Plate', ex ? 'ABC 000' : ''], ['Insurance and roadside help', ex ? '900 000 030' : ''], ['Trusted garage', ex ? 'River Garage · 900 000 031' : ''], ['Tyre size', ex ? '205/55 R16' : '']]), { ag: 0 })]),
        how(LX('Pon la fecha de cada revisión y te avisaré en «Hoy» cuando llegue.', 'Set the date of each service and I will remind you in Today when it comes.'), LX('Al repostar, apunta también los kilómetros: verás cuántos llevas.', 'When you refuel, log the kilometres too: you will see how many you have done.'), LX('Al pulsar «Empezar el año siguiente», las revisiones se quedan y los gastos empiezan de cero.', 'When you press “Start next year”, the services stay and the costs start from zero.')),
      ];
    },
  },
  {
    id: 'mascota', c: 'casa', em: 'i:paw', ic: 'tpl',
    name: T2('Mascota', 'Pet'),
    d: T2('Vacunas, veterinario, peso y todo lo suyo', 'Vaccines, vet, weight and everything about them'),
    ask: () => [{ k: 'n', t: 'text', l: LX('¿Cómo se llama?', 'What is their name?'), ph: 'Luna' }],
    sample: () => ({ n: 'Luna' }),
    make: (a, ex) => {
      const [fe, pe] = LX(['Fecha', 'Peso (kg)'], ['Date', 'Weight (kg)']);
      return [
        a.n || LX('Mi mascota', 'My pet'), LX('#mascota', '#pet'),
        LX('## Lo suyo', '## About them'),
        tb('fic', [[LX('Qué', 'What'), 'text'], [LX('Detalle', 'Detail'), 'text']], LX([['Nació', ex ? '12/4/2022' : ''], ['Número de chip', ex ? '000 000 000 000 000' : ''], ['Veterinario', ex ? 'Clínica Sur · 900 000 040' : ''], ['Qué come', ex ? 'Pienso, 2 veces al día' : ''], ['Alergias o cuidados', ex ? 'No le sienta bien el pollo' : '']], [['Born', ex ? '12/4/2022' : ''], ['Chip number', ex ? '000 000 000 000 000' : ''], ['Vet', ex ? 'South Clinic · 900 000 040' : ''], ['Food', ex ? 'Dry food, twice a day' : ''], ['Allergies or care', ex ? 'Chicken does not agree with her' : '']]), { ag: 0, add: LX('Añadir un dato', 'Add a detail') }),
        LX('## Veterinario', '## Vet'),
        tb('vet', [[LX('Qué', 'What'), 'text'], [LX('Día', 'Day'), 'date'], [LX('Precio', 'Price'), 'money'], [LX('Hecho', 'Done'), 'check']], ex ? LX([['Vacuna de la rabia', dStr(-30), 38, true], ['Desparasitar', dStr(6), 12, false], ['Revisión anual', dStr(45), 45, false]], [['Rabies vaccine', dStr(-30), 38, true], ['Deworming', dStr(6), 12, false], ['Yearly check-up', dStr(45), 45, false]]) : LX([['Vacunas'], ['Desparasitar'], ['Revisión anual']], [['Vaccines'], ['Deworming'], ['Yearly check-up']]), { ag: 1, rn: 'libre', add: LX('Añadir una visita', 'Add a visit') }),
        LX('## Peso', '## Weight'),
        gr(LX('línea', 'line'), '@pes', pe, LX('Cómo va su peso', 'How the weight is going')),
        tb('pes', [[fe, 'date', HOY()], [pe, 'number']], ex ? [[-180, 11.2], [-120, 11.9], [-60, 12.4], [-5, 12.3]].map(([d, v]) => [dStr(d), fmtN(v)]) : [], { ag: 0, add: LX('Apuntar el peso', 'Log the weight') }),
        tg(LX('Si se queda con otra persona', 'If someone else looks after them'), ex ? LX(['- [ ] Comida para los días que esté', '- [ ] Cartilla y teléfono del veterinario', '- [ ] Correa, cama y su juguete', '- Sale tres veces: mañana, tarde y noche'], ['- [ ] Food for the days away', '- [ ] Health card and the vet’s phone', '- [ ] Lead, bed and favourite toy', '- Goes out three times: morning, afternoon and night']) : LX(['- [ ] Comida para los días que esté', '- [ ] Cartilla y teléfono del veterinario', '- [ ] Su cama y su juguete'], ['- [ ] Food for the days away', '- [ ] Health card and the vet’s phone', '- [ ] Bed and favourite toy'])),
        how(LX('Pon el día de cada vacuna o visita y te avisaré en «Hoy».', 'Set the day of each vaccine or visit and I will remind you in Today.'), LX('Pulsa «Abrir» en una visita para guardar lo que dijo el veterinario.', 'Press “Open” on a visit to keep what the vet said.'), LX('Si alguien la cuida unos días, comparte la nota desde su menú.', 'If someone looks after them for a few days, share the note from its menu.')),
      ];
    },
  },
  {
    id: 'evento', c: 'casa', em: 'i:balloon', ic: 'tpl',
    name: T2('Fiesta o evento', 'Party or event'),
    d: T2('Invitados, preparativos y presupuesto', 'Guests, preparations and budget'),
    ask: () => [
      { k: 'n', t: 'text', l: LX('¿Qué se celebra?', 'What are you celebrating?'), ph: LX('El cumpleaños de Sofía', 'Sophie’s birthday') },
      { k: 'd', t: 'date', half: 1, l: LX('¿Cuándo?', 'When?'), def: isoOf(tDay(30)) },
      { k: 'm', t: 'money', half: 1, l: LX('Presupuesto', 'Budget'), ph: '300' },
      { k: 'g', t: 'list', l: LX('¿A quién invitas?', 'Who are you inviting?'), hint: LX('Escríbelos seguidos, con comas.', 'Write them in a row, with commas.'), ph: 'Ana, Luis, Marta…', def: [] },
    ],
    sample: () => ({ n: LX('El cumpleaños de Sofía', 'Sophie’s birthday'), d: isoOf(tDay(16)), m: 300, g: ['Ana', 'Luis', 'Marta', 'Dani', 'Laura', 'Hugo'] }),
    make: (a, ex) => {
      const d = fromIso(a.d) || tDay(30), D = Math.max(1, Math.round((+d - +tDay(0)) / DAY)), st = LX(['Sin respuesta', 'Viene', 'No viene'], ['No answer', 'Coming', 'Not coming']), [no, re, cu, al] = LX(['Nombre', 'Respuesta', 'Cuántos son', 'Alergias o notas'], ['Name', 'Answer', 'How many', 'Allergies or notes']), [co, pv, ga] = LX(['En qué', 'Previsto', 'Gastado'], ['What for', 'Planned', 'Spent']), X = [[1, 2, ''], [1, 1, LX('Sin gluten', 'Gluten-free')], [1, 4, ''], [0, 1, ''], [2, 1, ''], [1, 2, LX('Llega tarde', 'Arriving late')]];
      const T = LX([['Reservar el sitio', 0.15], ['Mandar las invitaciones', 0.25], ['Encargar la tarta', 0.6], ['Preparar la música', 0.75], ['Hacer la compra', 0.9], ['Decorar', 1]], [['Book the place', 0.15], ['Send the invitations', 0.25], ['Order the cake', 0.6], ['Get the music ready', 0.75], ['Do the shopping', 0.9], ['Decorate', 1]]), m = chNum(a.m) || 0, B = LX([['Comida y bebida', 0.5, 118], ['Sitio', 0.25, 75], ['Tarta', 0.12, 32], ['Decoración', 0.13, 0]], [['Food and drinks', 0.5, 118], ['Venue', 0.25, 75], ['Cake', 0.12, 32], ['Decorations', 0.13, 0]]);
      return [
        a.n || LX('Mi fiesta', 'My party'), LX('#evento', '#event'),
        kpi(LX('Cómo va', 'How it is going'), [[LX('Días que faltan', 'Days to go'), `días hasta ${isoOf(d)}`], [LX('Vienen', 'Coming'), `suma «${cu}» de @inv donde «${re}» = ${st[1]}`], [ga, `suma «${ga}» de @pre`, m ? fmtMoney(m) : '']]),
        LX('## Invitados', '## Guests'),
        tb('inv', [[no, 'text'], [re, 'status', { op: st, def: st[0] }], [cu, 'number', { def: '1' }], [al, 'text']], a.g.map((x, i) => (ex ? [x, st[X[i][0]], X[i][1], X[i][2]] : [x, st[0], 1])), { ag: 0, add: LX('Añadir a alguien', 'Add someone') }),
        LX('## Preparativos', '## Preparations'),
        tb('tar', [[LX('Tarea', 'Task'), 'text'], [LX('Para el', 'By'), 'date'], [LX('Hecha', 'Done'), 'check']], T.map(([x, k], i) => [x, dStr(Math.max(0, Math.min(D, Math.round(D * k)))), ex && i < 2]), { ag: 1, add: LX('Añadir una tarea', 'Add a task') }),
        LX('## Presupuesto', '## Budget'),
        tb('pre', [[co, 'text'], [pv, 'money'], [ga, 'money']], B.map(([x, k, g]) => [x, m ? round5(m * k) : '', ex && g ? g : '']), { ag: 0, add: LX('Añadir un gasto', 'Add a cost') }),
        gr(LX('comparar', 'compare'), '@pre', pv, LX('Previsto y gastado', 'Planned and spent'), [LX('comparar con: ', 'compare with: ') + ga]),
        tg(LX('Ideas', 'Ideas'), [ex ? LX('- Un photocall con luces de colores', '- A photo corner with coloured lights') : q('- ', LX('Un juego, una canción, un detalle', 'A game, a song, a small gift'))]),
        how(LX('Cambia la respuesta de cada invitado cuando te conteste: el total se cuenta solo.', 'Change each guest’s answer when they reply: the total counts itself.'), LX('Los preparativos ya tienen fecha, repartida hasta el día. Salen en «Hoy».', 'The preparations already have dates, spread until the day. They show in Today.'), LX('Apunta lo que gastas al lado de lo previsto para no pasarte.', 'Write what you spend next to what you planned so you stay within it.')),
      ];
    },
  },
);
