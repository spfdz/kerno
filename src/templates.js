/* ---------- las plantillas ---------- */
/* Cada una se construye con lo que responde la persona: make(a, ex) devuelve sus bloques.
   ex = true solo en la vista previa, que enseña datos de ejemplo; la nota de verdad nace limpia. */
const tDay = (k, at) => { const x = at ? new Date(at) : new Date(); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() + k); return x; };
const dStr = (k, at) => fmtDateStr(tDay(k, at));
const isoOf = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
const fromIso = s => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(s + 'T00:00') : null);
const pl = (n, es1, es2, en1, en2) => LX(n === 1 ? es1 : es2, n === 1 ? en1 : en2);

/* tabla: columnas [título, tipo, extra] y filas; el dinero va como número */
function tb(key, cols, rows = [], o = {}) {
  const R = rows.map(r => cols.map((c, i) => { const v = r[i]; return v == null ? '' : typeof v === 'number' && c[1] === 'money' ? fmtMoney(v) : typeof v === 'number' && c[1] === 'progress' ? fmtPct(v) : v === true ? '✓' : v === false ? '' : String(v); }));
  const cx = cols.map(c => c[2] || null);
  while (cx.length && !cx.at(-1)) cx.pop();
  return { key, text: tableToMd([cols.map(c => c[0]), ...R]), ct: cols.map(c => c[1] || 'text'), ...(cx.length ? { cx } : {}), ...o };
}
const kpi = (title, figs) => ({ text: '```chart\n' + [LX('tipo: cifras', 'type: kpi'), LX('título: ', 'title: ') + title, ...figs.map(([l, e, g]) => `${LX('cifra', 'figure')}: ${l} = ${e}${g ? ` ; ${LX('objetivo', 'target')} ${g}` : ''}`)].join('\n') + '\n```' });
const gr = (type, t, col, title, x = []) => ({ text: '```chart\n' + [LX('tipo: ', 'type: ') + type, LX('enlace: ', 'link: ') + t, LX('columna: ', 'column: ') + col, LX('título: ', 'title: ') + title, ...x].join('\n') + '\n```' });
const tg = (title, kids) => ({ text: '## ' + title, toggle: true, collapsed: true, kids });
const q = (text, ph, o) => ({ text, ph, ...o });
const how = (...L) => tg(LX('Cómo funciona', 'How it works'), L.map((x, i) => `${i + 1}. ${x}`));

function tplBuild(t, a, ex) {
  const out = [], put = (x, ind) => {
    if (x == null || x === false) return;
    if (Array.isArray(x)) return x.forEach(y => put(y, ind));
    if (typeof x === 'string') return void out.push({ text: x, indent: ind });
    const { kids, ...b } = x;
    out.push({ ...b, indent: ind });
    if (kids) kids.forEach(y => put(y, ind + 1));
  };
  put(t.make(a, ex), 0);
  // «@gastos» pasa a ser «tabla 2», que es como se citan las tablas dentro de una nota
  const T = out.filter(b => b.key).map(b => b.key), num = m => `${LX('tabla', 'table')} ${T.indexOf(m.slice(1)) + 1}`;
  return out.map(({ key, ...b }) => {
    if (b.text.startsWith('```')) b.text = b.text.replace(/@\w+/g, num);
    if (b.cx) b.cx = b.cx.map(x => (x?.cf?.t ? { ...x, cf: { ...x.cf, t: [].concat(x.cf.t).map(num) } } : x));
    return b;
  });
}

const ST3 = () => LX(['Pendiente', 'En curso', 'Hecho'], ['To do', 'In progress', 'Done']);
const weekStart = at => { const x = tDay(0, at), ws = S.settings.week === 0 ? 0 : 1; x.setDate(x.getDate() - ((x.getDay() - ws + 7) % 7)); return x; };
const monthStart = at => { const x = tDay(0, at); x.setDate(1); return x; };
const dayLetters = () => [...Array(7)].map((_, i) => { const x = tDay(i, weekStart()); return LX(['D', 'L', 'M', 'X', 'J', 'V', 'S'], ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'])[x.getDay()]; });
const schoolYear = () => { const d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String(y + 1).slice(2)}`; };

/* plan de estudio: reparte los temas entre hoy y el examen, con un repaso días después y un simulacro al final */
function studyPlan(topics, date) {
  const days = Math.max(1, Math.round((+tDay(0, date) - +tDay(0)) / DAY)), last = Math.max(0, days - 3), L = [];
  topics.slice(0, 20).forEach((t, i) => {
    const d = topics.length > 1 ? Math.round((i * last) / Math.max(1, Math.min(topics.length, 20) - 1)) : 0;
    L.push([d, `${LX('Estudiar', 'Study')} ${t}`]);
    if (d + 3 < days - 1) L.push([d + 3, `${LX('Repasar', 'Review')} ${t}`]);
  });
  if (days >= 5) L.push([days - 2, LX('Simulacro con tiempo', 'Timed practice test')]);
  L.push([Math.max(0, days - 1), LX('Repaso general con las tarjetas', 'Full review with the cards')]);
  return L.sort((a, b) => a[0] - b[0]).map(([d, x]) => `- [ ] ${x} · ${dStr(d)}`);
}

const BUDGET = () => LX([['Vivienda', 30], ['Supermercado', 15], ['Transporte', 8], ['Ocio', 8], ['Suscripciones', 2], ['Salud', 4], ['Otros', 8]], [['Housing', 30], ['Groceries', 15], ['Transport', 8], ['Fun', 8], ['Subscriptions', 2], ['Health', 4], ['Other', 8]]);
const round5 = v => Math.round(v / 5) * 5;

const TPLS = [
  {
    id: 'finanzas', c: 'personal', em: 'i:wallet', ic: 'tpl',
    name: T2('Finanzas del mes', 'Monthly finances'),
    d: T2('Apunta un gasto y el presupuesto, lo que te queda y los gráficos se actualizan solos', 'Log an expense and the budget, what is left and the charts update by themselves'),
    ask: () => [
      { k: 'inc', t: 'money', l: LX('¿Cuánto ingresas al mes?', 'How much do you earn a month?'), ph: '2000' },
      { k: 'cats', t: 'pairs', money: 1, l: LX('Tu presupuesto', 'Your budget'), hint: LX('Al poner tus ingresos te propongo un reparto. Cámbialo a tu gusto.', 'Enter your income and I suggest a split. Change it as you like.'), def: BUDGET().map(([l]) => ({ l, v: '' })), auto: ['inc', v => BUDGET().map(([l, p]) => ({ l, v: round5((v * p) / 100) }))] },
    ],
    sample: () => ({ inc: 2100, cats: BUDGET().map(([l], i) => ({ l, v: [750, 320, 90, 120, 40, 60, 80][i] })) }),
    per: 'month',
    make: (a, ex) => {
      const C = a.cats.map(c => c.l), n = i => C[i] || C[0];
      const [fe, co, ca, im, pr, ga, qu] = LX(['Fecha', 'Concepto', 'Categoría', 'Importe', 'Presupuesto', 'Gastado', 'Queda'], ['Date', 'Item', 'Category', 'Amount', 'Budget', 'Spent', 'Left']);
      const inc = LX('Ingresos', 'Income'), left = LX('Disponible', 'Available'), m1 = monthStart();
      return [
        { text: LX('Finanzas · %mes%', 'Finances · %mes%') }, LX('#finanzas', '#finances'),
        kpi(LX('Este mes', 'This month'), [[inc, `suma «${im}» de @ing`], [ga, `suma «${im}» de @gas & @fij`, `suma «${pr}» de @pre`], [left, `«${inc}» - «${ga}»`]]),
        LX('## Gastos', '## Expenses'),
        tb('gas', [[fe, 'date', { def: 'hoy' }], [co, 'text'], [ca, 'select'], [im, 'money']], ex ? [[dStr(-9), LX('Compra semanal', 'Weekly shop'), n(1), 86], [dStr(-6), LX('Abono de transporte', 'Travel pass'), n(2), 40], [dStr(-4), LX('Cena con amigos', 'Dinner with friends'), n(3), 45], [dStr(-2), LX('Farmacia', 'Pharmacy'), n(5), 18.5], [dStr(0), LX('Compra semanal', 'Weekly shop'), n(1), 92.3]] : [], { np: 'clear', ag: 0, add: LX('Apuntar un gasto', 'Log an expense') }),
        LX('## Presupuesto', '## Budget'),
        tb('pre', [[ca, 'text'], [pr, 'money'], [ga, 'calc', { cf: { op: 'sum', t: ['@gas', '@fij'], v: im, k: ca } }], [qu, 'calc', { cf: { op: 'sub', a: pr, b: ga } }], [LX('Usado', 'Used'), 'calc', { cf: { op: 'pct', a: ga, b: pr, lim: 1 } }]], a.cats.map(c => [c.l, +c.v ? +c.v : ''])),
        gr(LX('anillo', 'donut'), '@pre', ga, LX('En qué se va el dinero', 'Where the money goes')),
        tg(inc, [tb('ing', [[co, 'text'], [im, 'money']], [[LX('Nómina', 'Salary'), a.inc || '']], { add: LX('Añadir un ingreso', 'Add income') })]),
        tg(LX('Gastos fijos y suscripciones', 'Bills and subscriptions'), [
          tb('fij', [[co, 'text'], [ca, 'select'], [im, 'money'], [LX('Se cobra', 'Due'), 'date'], [LX('Pagado', 'Paid'), 'check']], ex ? [[LX('Alquiler', 'Rent'), n(0), 750, dStr(0, m1), true], [LX('Internet y móvil', 'Internet and phone'), n(6), 45, dStr(4, m1), true], [LX('Música', 'Music'), n(4), 10.99, dStr(17, m1), true], [LX('Gimnasio', 'Gym'), n(5), 35, dStr(27, m1), false]] : [], { ag: 1, add: LX('Añadir un gasto fijo', 'Add a bill') }),
        ]),
        tg(LX('Objetivos de ahorro', 'Savings goals'), [
          tb('aho', [[LX('Objetivo', 'Goal'), 'text'], [LX('Ahorrado', 'Saved'), 'money'], [LX('Meta', 'Target'), 'money'], [LX('Avance', 'Progress'), 'calc', { cf: { op: 'pct', a: LX('Ahorrado', 'Saved'), b: LX('Meta', 'Target') } }]], ex ? [[LX('Colchón de 3 meses', '3-month cushion'), 2600, 4500], [LX('Vacaciones', 'Holidays'), 480, 900]] : [], { add: LX('Añadir un objetivo', 'Add a goal') }),
        ]),
        tg(LX('Meses anteriores', 'Previous months'), [
          gr(LX('columnas', 'columns'), '@his', left, LX('Lo que me quedó cada mes', 'What was left each month')),
          tb('his', [[LX('Mes', 'Month'), 'text'], [inc, 'money'], [ga, 'money'], [left, 'money']], ex ? [-3, -2, -1].map((k, i) => { const x = monthStart(); x.setMonth(x.getMonth() + k); return [x.toLocaleDateString(LOC(), { month: 'long' }).replace(/^./, c => c.toUpperCase()), 2100, [1650, 1580, 1490][i], [450, 520, 610][i]]; }) : [], { np: 'hist' }),
        ]),
        how(LX('Apunta cada gasto con su categoría: el resto se calcula.', 'Log each expense with its category: the rest is calculated.'), LX('Pon tus recibos en «Gastos fijos» con su fecha y te avisaré en «Hoy».', 'Add your bills with their date and I will remind you in Today.'), LX('Al acabar el mes, pulsa «Empezar el mes siguiente»: se guarda el resumen y los gastos empiezan de cero.', 'When the month ends, press “Start next month”: the summary is saved and expenses start from zero.')),
      ];
    },
  },
  {
    id: 'proyecto', c: 'trabajo', em: 'i:rocket', ic: 'tpl',
    name: T2('Proyecto', 'Project'),
    d: T2('Tareas con responsable y fecha, avance de cada persona, decisiones, riesgos y reuniones', 'Tasks with owner and date, progress per person, decisions, risks and meetings'),
    ask: () => [
      { k: 'name', t: 'text', l: LX('¿Cómo se llama el proyecto?', 'What is the project called?'), ph: LX('Rediseño de la web', 'Website redesign') },
      { k: 'end', t: 'date', l: LX('¿Cuándo hay que entregarlo?', 'When is it due?'), def: isoOf(tDay(30)) },
      { k: 'team', t: 'list', l: LX('¿Quién participa?', 'Who is taking part?'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [LX('Yo', 'Me')] },
    ],
    sample: () => ({ name: LX('Rediseño de la web', 'Website redesign'), end: isoOf(tDay(24)), team: ['Ana', 'Luis', 'Marta'] }),
    make: (a, ex) => {
      const end = fromIso(a.end) || tDay(30), D = Math.max(4, Math.round((+end - +tDay(0)) / DAY)), at = f => dStr(Math.round(D * f)), P = i => a.team[i % a.team.length];
      const [ta, re, es, pr, fe] = LX(['Tarea', 'Responsable', 'Estado', 'Prioridad', 'Fecha'], ['Task', 'Owner', 'Status', 'Priority', 'Date']);
      const ST = LX(['Pendiente', 'En curso', 'Bloqueado', 'Hecho'], ['To do', 'In progress', 'Blocked', 'Done']), PR = LX(['Alta', 'Media', 'Baja'], ['High', 'Medium', 'Low']);
      const rows = ex
        ? [[LX('Definir la estructura de páginas', 'Define the page structure'), P(0), ST[3], PR[0], dStr(-6)], [LX('Diseño de la portada', 'Home page design'), P(1), ST[3], PR[0], dStr(-1)], [LX('Textos de los servicios', 'Service copy'), P(2), ST[1], PR[0], at(0.15)], [LX('Formulario de contacto', 'Contact form'), P(1), ST[2], PR[1], at(0.4)], [LX('Pruebas con usuarios', 'User testing'), P(0), ST[0], PR[0], at(0.75)], [LX('Publicación', 'Launch'), P(0), ST[0], PR[0], at(1)]]
        : [[LX('Acordar qué entra y qué no', 'Agree what is in and what is out'), P(0), ST[0], PR[0], at(0.1)], [LX('Primera versión', 'First version'), P(1), ST[0], PR[0], at(0.55)], [LX('Revisión y cambios', 'Review and changes'), P(2), ST[0], PR[1], at(0.8)], [LX('Entrega', 'Delivery'), P(0), ST[0], PR[0], at(1)]];
      return [
        a.name || LX('Proyecto nuevo', 'New project'), LX('#proyecto', '#project'),
        ex ? LX('La web nueva tiene que traer un 20 % más de contactos y poder actualizarse sin ayuda técnica.', 'The new site has to bring 20% more leads and be easy to update without technical help.') : q('', LX('En una frase: qué hay que conseguir y cómo sabrás que ha salido bien', 'In one sentence: what has to be achieved and how you will know it went well')),
        kpi(LX('Cómo va', 'How it is going'), [[LX('Días para la entrega', 'Days to delivery'), `días hasta ${isoOf(end)}`], [LX('Tareas hechas', 'Tasks done'), `filas de @tar donde «${es}» = ${ST[3]}`, 'filas de @tar'], [LX('Bloqueadas', 'Blocked'), `filas de @tar donde «${es}» = ${ST[2]}`]]),
        LX('## Tareas', '## Tasks'),
        tb('tar', [[ta, 'text'], [re, 'select', { def: a.team[0] }], [es, 'status', { op: ST, def: ST[0] }], [pr, 'select', { op: PR, def: PR[1] }], [fe, 'date']], rows, { ag: 1, rn: 'tarea', add: LX('Añadir una tarea', 'Add a task') }),
        LX('## Equipo', '## Team'),
        tb('eq', [[LX('Persona', 'Person'), 'text'], [LX('Tareas', 'Tasks'), 'calc', { cf: { op: 'count', t: '@tar', k: re } }], [LX('Hechas', 'Done'), 'calc', { cf: { op: 'done', t: '@tar', k: re } }], [LX('Avance', 'Progress'), 'calc', { cf: { op: 'pct', a: LX('Hechas', 'Done'), b: LX('Tareas', 'Tasks') } }]], a.team.map(x => [x]), { add: LX('Añadir a alguien', 'Add someone') }),
        tg(LX('Reuniones', 'Meetings'), [tb('reu', [[LX('Reunión', 'Meeting'), 'text'], [fe, 'date'], [LX('Hora', 'Time'), 'text']], ex ? [[LX('Seguimiento semanal', 'Weekly check-in'), dStr(3), '10:00']] : [], { ag: 1, rn: 'reunion', add: LX('Añadir una reunión', 'Add a meeting') })]),
        tg(LX('Decisiones', 'Decisions'), [tb('dec', [[LX('Decisión', 'Decision'), 'text'], [LX('Por qué', 'Why'), 'text'], [fe, 'date', { def: 'hoy' }]], ex ? [[LX('Empezar solo con la versión en español', 'Launch in one language first'), LX('Llegamos antes a la fecha', 'We make the date'), dStr(-5)]] : [], { ag: 0, add: LX('Apuntar una decisión', 'Log a decision') })]),
        tg(LX('Riesgos', 'Risks'), [tb('rie', [[LX('Qué puede salir mal', 'What could go wrong'), 'text'], [LX('Qué haremos', 'What we will do'), 'text'], [pr, 'select', { op: PR }]], ex ? [[LX('Los textos llegan tarde', 'Copy arrives late'), LX('Publicar con textos provisionales', 'Launch with draft copy'), PR[1]]] : [], { add: LX('Añadir un riesgo', 'Add a risk') })]),
        how(LX('Cambia el estado con un clic: el avance y el equipo se actualizan.', 'Change the status with a click: progress and team update.'), LX('Pulsa «Abrir» en una tarea o reunión para escribir sus detalles en una nota propia.', 'Press “Open” on a task or meeting to write its details in its own note.'), LX('Las fechas salen en «Hoy» y en el calendario.', 'Dates show in Today and in the calendar.')),
      ];
    },
  },
  {
    id: 'curso', c: 'estudio', em: 'i:cap', ic: 'tpl',
    name: T2('Curso', 'School year'),
    d: T2('Entregas y exámenes con aviso, media ponderada y la nota que necesitas en lo que queda', 'Assignments and exams with reminders, weighted average and the grade you need in what is left'),
    ask: () => [
      { k: 'subs', t: 'list', l: LX('¿Qué asignaturas tienes?', 'Which subjects do you have?'), ph: LX('Escribe una y pulsa Intro', 'Type one and press Enter'), def: [] },
      { k: 'max', t: 'choice', l: LX('¿Sobre cuánto se puntúa?', 'What is the top grade?'), op: ['10', '20', '100'], def: LX('10', '100') },
      { k: 'goal', t: 'num', l: LX('¿Qué nota quieres sacar?', 'What grade are you aiming for?'), ph: LX('7', '80') },
    ],
    sample: () => ({ subs: LX(['Matemáticas', 'Biología', 'Historia', 'Inglés'], ['Maths', 'Biology', 'History', 'English']), max: LX('10', '100'), goal: LX('7', '75') }),
    make: (a, ex) => {
      const M = +a.max || 10, G = Math.min(M, chNum(a.goal) || M * 0.7), S4 = a.subs.length ? a.subs : LX(['Asignatura 1', 'Asignatura 2', 'Asignatura 3'], ['Subject 1', 'Subject 2', 'Subject 3']), k = M / 10, g = v => fmtN(v * k, 1), st = ST3();
      const [as, no, pe, es] = LX(['Asignatura', 'Nota', 'Peso', 'Estado'], ['Subject', 'Grade', 'Weight', 'Status']), TY = LX(['Entrega', 'Examen', 'Trabajo'], ['Assignment', 'Exam', 'Project']), med = LX('Media', 'Average');
      return [
        LX('Curso ', 'School year ') + schoolYear(), LX('#estudios', '#studies'),
        kpi(LX('Cómo voy', 'How I am doing'), [[med, `media «${med}» de @asi`, fmtN(G)], [LX('Por entregar', 'To hand in'), `filas de @ent donde «${es}» ≠ ${st[2]}`], [LX('Hechas', 'Done'), `filas de @ent donde «${es}» = ${st[2]}`, 'filas de @ent']]),
        LX('## Entregas y exámenes', '## Assignments and exams'),
        tb('ent', [[LX('Qué', 'What'), 'text'], [as, 'select'], [LX('Tipo', 'Type'), 'select', { op: TY, def: TY[0] }], [LX('Fecha', 'Date'), 'date'], [es, 'status', { op: st, def: st[0] }]], ex ? [[LX('Problemas del tema 4', 'Problem set 4'), S4[0], TY[0], dStr(2), st[1]], [LX('Informe de laboratorio', 'Lab report'), S4[1], TY[0], dStr(5), st[0]], [LX('Temas 3 y 4', 'Units 3 and 4'), S4[0], TY[1], dStr(9), st[0]], [LX('Siglo XIX', '19th century'), S4[2], TY[1], dStr(16), st[0]], [LX('Redacción', 'Essay'), S4[3], TY[0], dStr(-3), st[2]]] : [], { ag: 1, add: LX('Añadir una entrega o un examen', 'Add an assignment or exam') }),
        LX('## Asignaturas', '## Subjects'),
        tb('asi', [[as, 'text'], [med, 'calc', { cf: { op: 'wavg', t: '@not', v: no, w: pe, k: as } }], [LX('Evaluado', 'Graded'), 'calc', { cf: { op: 'sum', t: '@not', v: pe, k: as, f: 'pct' } }], [LX(`Necesito para un ${fmtN(G)}`, `Needed for ${fmtN(G)}`), 'calc', { cf: { op: 'need', t: '@not', v: no, w: pe, k: as, g: G, m: M } }]], S4.map(x => [x]), { rn: 'asignatura', add: LX('Añadir una asignatura', 'Add a subject') }),
        LX('## Notas', '## Grades'),
        tb('not', [[LX('Prueba', 'Test'), 'text'], [as, 'select'], [pe, 'number'], [no, 'number']], ex ? [[LX('Parcial 1', 'Midterm 1'), S4[0], '30 %', g(6.5)], [LX('Trabajo', 'Project'), S4[0], '20 %', g(8)], [LX('Práctica', 'Lab work'), S4[1], '40 %', g(7.2)], [LX('Parcial 1', 'Midterm 1'), S4[2], '50 %', g(5.1)], [LX('Oral', 'Speaking'), S4[3], '25 %', g(8.5)]] : [], { add: LX('Apuntar una nota', 'Log a grade') }),
        tg(LX('Horario', 'Timetable'), [tb('hor', [[LX('Hora', 'Time'), 'text'], ...LX(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'], ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']).map(x => [x, 'text'])], ['08:30', '09:30', '10:30', '11:30', '12:30'].map((h, i) => (ex ? [h, ...[0, 1, 2, 3, 4].map(j => S4[(i + j) % S4.length])] : [h])))]),
        how(LX('Apunta cada entrega o examen con su fecha y te avisaré en «Hoy».', 'Add each assignment or exam with its date and I will remind you in Today.'), LX('Pon cada nota con su peso: la media y la nota que necesitas se calculan solas.', 'Log each grade with its weight: the average and the grade you need are calculated.'), LX('Pulsa «Abrir» en una asignatura para guardar ahí sus apuntes.', 'Press “Open” on a subject to keep its notes there.')),
      ];
    },
  },
  {
    id: 'habitos', c: 'personal', em: 'i:leaf', ic: 'tpl',
    name: T2('Hábitos', 'Habits'),
    d: T2('Marca cada día con un clic; el avance se cuenta solo y cada semana se guarda en el historial', 'Tick each day with a click; progress counts itself and every week is saved in the history'),
    ask: () => [{ k: 'habs', t: 'pairs', l: LX('¿Qué hábitos quieres seguir?', 'Which habits do you want to track?'), hint: LX('Mejor pocos. Al lado, cuántos días por semana.', 'Fewer is better. Next to each, how many days a week.'), num: [1, 7], def: LX([{ l: 'Leer 20 minutos', v: 5 }, { l: 'Moverme 30 minutos', v: 3 }, { l: 'Dormir 8 horas', v: 6 }], [{ l: 'Read for 20 minutes', v: 5 }, { l: 'Move for 30 minutes', v: 3 }, { l: 'Sleep 8 hours', v: 6 }]) }],
    sample: () => ({ habs: LX([{ l: 'Leer 20 minutos', v: 5 }, { l: 'Moverme 30 minutos', v: 3 }, { l: 'Dormir 8 horas', v: 6 }, { l: 'Sin móvil al despertar', v: 5 }], [{ l: 'Read for 20 minutes', v: 5 }, { l: 'Move for 30 minutes', v: 3 }, { l: 'Sleep 8 hours', v: 6 }, { l: 'No phone on waking', v: 5 }]) }),
    per: 'week',
    make: (a, ex) => {
      const [ha, me] = LX(['Hábito', 'Meta'], ['Habit', 'Goal']), done = LX('Cumplimiento', 'Completion'), X = ['1101100', '1010010', '1110110', '0111000'];
      return [
        LX('Hábitos · semana del %corta%', 'Habits · week of %corta%'), LX('#hábitos', '#habits'),
        kpi(LX('Esta semana', 'This week'), [[done, `marcas de @hab % suma «${me}» de @hab`], [LX('Días cumplidos', 'Days done'), 'marcas de @hab'], [LX('Mi meta', 'My goal'), `suma «${me}» de @hab`]]),
        tb('hab', [[ha, 'text'], ...dayLetters().map(x => [x, 'check']), [me, 'number', { def: 5 }], [LX('Avance', 'Progress'), 'calc', { cf: { op: 'tickp', b: me } }]], a.habs.map((h, i) => [h.l, ...[0, 1, 2, 3, 4, 5, 6].map(j => ex && X[i % 4][j] === '1'), h.v || 5]), { add: LX('Añadir un hábito', 'Add a habit') }),
        LX('## Revisión de la semana', '## Weekly review'),
        q('', LX('¿Qué me ha ayudado a cumplir?', 'What helped me keep going?')), q('', LX('¿Qué cambio para la semana que viene?', 'What will I change next week?')),
        tg(LX('Semanas anteriores', 'Previous weeks'), [
          gr(LX('línea', 'line'), '@his', done, LX('Mi cumplimiento', 'My completion')),
          tb('his', [[LX('Semana', 'Week'), 'text'], [done, 'progress']], ex ? [[-28, 52], [-21, 61], [-14, 68], [-7, 74]].map(([d, v]) => [tDay(d, weekStart()).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }), v]) : [], { np: 'hist' }),
        ]),
        how(LX('Haz clic en la casilla del día cuando lo cumplas.', 'Click the day’s box when you do it.'), LX('Si un día no puedes, haz la versión mínima: cinco minutos también cuentan.', 'If you cannot one day, do the minimum: five minutes also count.'), LX('Al acabar la semana, pulsa «Empezar la semana siguiente»: el resultado pasa al historial.', 'When the week ends, press “Start next week”: the result goes to the history.')),
      ];
    },
  },
  {
    id: 'semana', c: 'trabajo', em: 'i:cal', ic: 'tpl',
    name: T2('Semana', 'Week'),
    d: T2('Tres prioridades y tareas por día que salen en «Hoy»; lo que no acabes pasa a la semana siguiente', 'Three priorities and tasks per day that show in Today; what you do not finish moves to next week'),
    ask: () => [
      { k: 'goal', t: 'text', l: LX('Si solo pudieras acabar una cosa esta semana, ¿cuál sería?', 'If you could finish just one thing this week, what would it be?'), ph: LX('Cerrar la propuesta del cliente', 'Close the client proposal') },
      { k: 'pri', t: 'list', max: 3, l: LX('Tus tres prioridades', 'Your three priorities'), ph: LX('Escribe una y pulsa Intro', 'Type one and press Enter'), def: [] },
    ],
    sample: () => ({ goal: LX('Cerrar la propuesta del cliente', 'Close the client proposal'), pri: LX(['Enviar la propuesta', 'Preparar la presentación', 'Ir al gimnasio tres veces'], ['Send the proposal', 'Prepare the presentation', 'Go to the gym three times']) }),
    per: 'week',
    make: (a, ex) => {
      const E = LX([['x Planificar la semana', ' Revisar los correos pendientes'], ['x Primera versión de la propuesta'], [' Enviar la propuesta', ' Llamar a Marta 17:00'], [' Ensayar la presentación'], [' Presentación 12:00', ' Revisar la semana'], [' Compra'], []], [['x Plan the week', ' Go through pending email'], ['x First draft of the proposal'], [' Send the proposal', ' Call Marta 17:00'], [' Rehearse the presentation'], [' Presentation 12:00', ' Review the week'], [' Groceries'], []]);
      const day = i => [{ text: `### %dia+${i}%`, pt: `### %dia+${i}%` }, ...(ex && E[i].length ? E[i].map(x => `- [${x[0]}] ${x.slice(1).trim()}`) : [q('- [ ] ', LX('Una tarea para este día', 'A task for this day'))])];
      return [
        LX('Semana del %corta%', 'Week of %corta%'), LX('#semana', '#week'),
        { text: '```chart\n' + LX('tipo: progreso\ntítulo: Mi semana\nfuente: nota', 'type: progress\ntitle: My week\nsource: note') + '\n```' },
        LX('## Lo importante', '## What matters'),
        a.goal ? { text: '> ' + a.goal, ph: LX('Lo único que no puede quedar sin hacer', 'The one thing that must get done') } : q('> ', LX('Lo único que no puede quedar sin hacer', 'The one thing that must get done')),
        ...(a.pri.length ? a.pri.slice(0, 3).map(x => '- [ ] ' + x) : [0, 1, 2].map(i => q('- [ ] ', LX(`Prioridad ${i + 1}`, `Priority ${i + 1}`)))),
        LX('## Día a día', '## Day by day'), [0, 1, 2, 3, 4, 5, 6].map(day),
        LX('## Citas', '## Appointments'),
        tb('cit', [[LX('Qué', 'What'), 'text'], [LX('Día', 'Day'), 'date'], [LX('Hora', 'Time'), 'text'], [LX('Dónde', 'Where'), 'text']], ex ? [[LX('Reunión de equipo', 'Team meeting'), dStr(1), '10:00', LX('Sala 2', 'Room 2')], [LX('Dentista', 'Dentist'), dStr(3), '18:30', '']] : [], { ag: 1, np: 'clear', add: LX('Añadir una cita', 'Add an appointment') }),
        tg(LX('Revisión del viernes', 'Friday review'), [q('', LX('¿Qué he conseguido?', 'What did I achieve?')), q('', LX('¿Qué se ha quedado sin hacer y por qué?', 'What was left undone, and why?')), q('', LX('¿Qué es lo más importante de la próxima semana?', 'What matters most next week?'))]),
        how(LX('Reparte pocas tareas por día: saldrán en «Hoy» cuando toque.', 'Spread a few tasks per day: they show in Today when it is time.'), LX('Pon una hora («17:00») y se ordenan solas.', 'Add a time (“17:00”) and they sort themselves.'), LX('Al pulsar «Empezar la semana siguiente», lo que falte se mueve a la nueva.', 'When you press “Start next week”, what is left moves to the new one.')),
      ];
    },
  },
  {
    id: 'examen', c: 'estudio', em: 'i:target', ic: 'tpl',
    name: T2('Preparar un examen', 'Exam prep'),
    d: T2('Reparte los temas en un plan con fechas hasta el examen, con repasos, simulacros y tarjetas', 'Spreads the topics over a dated plan up to the exam, with reviews, practice tests and cards'),
    ask: () => [
      { k: 'sub', t: 'text', l: LX('¿De qué es el examen?', 'What is the exam on?'), ph: LX('Biología', 'Biology') },
      { k: 'date', t: 'date', l: LX('¿Qué día es?', 'What day is it?'), def: isoOf(tDay(14)) },
      { k: 'top', t: 'list', l: LX('¿Qué temas entran?', 'Which topics are included?'), hint: LX('Con ellos te hago el plan de estudio, día a día.', 'I use them to build your day-by-day study plan.'), ph: LX('Escribe un tema y pulsa Intro', 'Type a topic and press Enter'), def: [] },
    ],
    sample: () => ({ sub: LX('Biología', 'Biology'), date: isoOf(tDay(12)), top: LX(['La célula', 'Membrana y transporte', 'Metabolismo', 'Genética'], ['The cell', 'Membrane and transport', 'Metabolism', 'Genetics']) }),
    make: (a, ex) => {
      const d = fromIso(a.date) || tDay(14), D = Math.round((+d - +tDay(0)) / DAY), T = a.top.length ? a.top : LX(['Tema 1', 'Tema 2', 'Tema 3'], ['Topic 1', 'Topic 2', 'Topic 3']), av = LX('Avance', 'Progress'), no = LX('Nota', 'Score'), X = ['111', '110', '100', '000'];
      return [
        a.sub ? `${LX('Examen de', 'Exam:')} ${a.sub}` : LX('Examen', 'Exam'), LX('#examen', '#exam'),
        kpi(LX('Cómo voy', 'How I am doing'), [[LX('Días que faltan', 'Days left'), `días hasta ${isoOf(d)}`], [LX('Temario', 'Syllabus'), `media «${av}» de @tem`], [LX('Mejor simulacro', 'Best practice test'), `max «${no}» de @sim`]]),
        LX('## Temas', '## Topics'),
        tb('tem', [[LX('Tema', 'Topic'), 'text'], ...LX(['Estudiado', 'Practicado', 'Repasado'], ['Studied', 'Practised', 'Reviewed']).map(x => [x, 'check']), [av, 'calc', { cf: { op: 'tickp' } }]], T.map((x, i) => [x, ...[0, 1, 2].map(j => ex && X[i % 4][j] === '1')]), { rn: 'asignatura', add: LX('Añadir un tema', 'Add a topic') }),
        LX('## Plan de estudio', '## Study plan'), studyPlan(T, d),
        LX('## Tarjetas', '## Cards'),
        ex ? LX(['¿Qué orgánulo produce la mayor parte del ATP? :: La mitocondria', '¿En qué fase de la mitosis se separan las cromátidas? :: En la anafase'], ['Which organelle makes most of the ATP? :: The mitochondrion', 'In which phase of mitosis do the chromatids separate? :: Anaphase']) : [q('', LX('Pregunta :: Respuesta', 'Question :: Answer')), q('', LX('Pregunta :: Respuesta', 'Question :: Answer'))],
        tg(LX('Simulacros', 'Practice tests'), [tb('sim', [[LX('Simulacro', 'Test'), 'text'], [LX('Fecha', 'Date'), 'date', { def: 'hoy' }], [no, 'number']], ex ? [[LX('Simulacro 1', 'Test 1'), dStr(-6), '5,5'.replace(',', LX(',', '.'))], [LX('Simulacro 2', 'Test 2'), dStr(-2), '6,8'.replace(',', LX(',', '.'))]] : [], { ag: 0, add: LX('Apuntar un simulacro', 'Log a practice test') }), gr(LX('línea', 'line'), '@sim', no, LX('Mi evolución', 'My progress'))]),
        tg(LX('Errores que no quiero repetir', 'Mistakes I do not want to repeat'), [q('- ', LX('Qué fallé y cuál era la respuesta', 'What I got wrong and the right answer'))]),
        tg(LX('El día antes', 'The day before'), LX(['Preparar lo que tengo que llevar', 'Mirar la hora y el aula', 'Repaso ligero: tarjetas y errores', 'Dormir ocho horas'], ['Pack what I need to bring', 'Check the time and the room', 'Light review: cards and mistakes', 'Sleep eight hours']).map(x => `- [ ] ${x} · ${dStr(Math.max(0, D - 1))}`)),
        how(LX('El plan reparte los temas hasta el día del examen. Cambia lo que no te encaje.', 'The plan spreads the topics up to exam day. Change what does not fit.'), LX('Cada tarea sale en «Hoy» el día que toca.', 'Each task shows in Today on its day.'), LX('Escribe tarjetas con `Pregunta :: Respuesta` y practícalas en Repaso.', 'Write cards as `Question :: Answer` and practise them in Review.')),
      ];
    },
  },
  {
    id: 'clase', c: 'ensenar', em: 'i:board', ic: 'tpl',
    name: T2('Plan de clase', 'Lesson plan'),
    d: T2('Reparte los minutos de la sesión y sigue lo que consigue cada alumno', 'Splits the minutes of the session and tracks what each student achieves'),
    ask: () => [
      { k: 'topic', t: 'text', l: LX('¿Qué vas a enseñar?', 'What are you going to teach?'), ph: LX('Fracciones equivalentes', 'Equivalent fractions') },
      { k: 'group', t: 'text', l: LX('¿A qué grupo?', 'Which group?'), ph: LX('5.º B', 'Year 5') },
      { k: 'min', t: 'num', l: LX('¿Cuántos minutos dura?', 'How many minutes?'), ph: '50' },
      { k: 'stu', t: 'list', l: LX('Alumnado (opcional)', 'Students (optional)'), ph: LX('Pega la lista o escribe un nombre', 'Paste the list or type a name'), def: [] },
    ],
    sample: () => ({ topic: LX('Fracciones equivalentes', 'Equivalent fractions'), group: LX('5.º B', 'Year 5'), min: 50, stu: ['Lucía', 'Marcos', 'Nora'] }),
    make: (a, ex) => {
      const M = chNum(a.min) || 50, sp = [0.15, 0.25, 0.3, 0.2].map(p => Math.max(1, M >= 30 ? Math.floor((M * p) / 5) * 5 : Math.floor(M * p)));
      let rest = M - sp.reduce((x, y) => x + y, 0);
      const cap = Math.max(5, M * 0.15) + 4;
      while (rest > cap) { const k = M >= 30 ? 5 : 1; sp[2] += k; rest -= k; }
      sp.push(Math.max(1, rest));
      const F = LX(['Inicio', 'Explicación', 'Práctica guiada', 'Trabajo autónomo', 'Cierre'], ['Warm-up', 'Explanation', 'Guided practice', 'Independent work', 'Wrap-up']), mi = LX('Minutos', 'Minutes');
      const W = LX(['Pregunta reto con una pizza partida', 'Tiras de fracciones en la pizarra', 'En parejas, con tiras de papel', 'Ficha de seis ejercicios', 'Ticket de salida'], ['Challenge question with a cut pizza', 'Fraction strips on the board', 'In pairs, with paper strips', 'Six-exercise worksheet', 'Exit ticket']);
      const L = LX(['Conseguido', 'En proceso', 'Necesita apoyo'], ['Achieved', 'In progress', 'Needs support']);
      return [
        a.topic || LX('Plan de clase', 'Lesson plan'), LX('#docencia', '#teaching'),
        tb('fic', [[LX('Grupo', 'Group'), 'text'], [LX('Fecha', 'Date'), 'date'], [LX('Área', 'Subject'), 'text']], [[a.group || '', dStr(ex ? 2 : 1), ex ? LX('Matemáticas', 'Maths') : '']], { ag: 1 }),
        LX('## Al terminar, sabrán…', '## By the end they will be able to…'),
        ex ? LX(['- Reconocer cuándo dos fracciones son iguales', '- Obtener fracciones equivalentes multiplicando o dividiendo'], ['- Tell when two fractions are equal', '- Find equivalent fractions by multiplying or dividing']) : [q('- ', LX('Empieza por un verbo que se pueda ver: reconocer, calcular, explicar…', 'Start with a verb you can observe: recognise, calculate, explain…')), q('- ', LX('Otro objetivo', 'Another goal'))],
        LX('## La sesión', '## The session'),
        kpi(LX('Tiempo', 'Time'), [[LX('Minutos repartidos', 'Minutes planned'), `suma «${mi}» de @ses`, String(M)], [LX('Práctica', 'Practice'), `suma «${mi}» de @ses donde «${LX('Fase', 'Phase')}» = ${F[2]}|${F[3]} % ${M}`]]),
        tb('ses', [[LX('Fase', 'Phase'), 'text'], [mi, 'number'], [LX('Qué hacemos', 'What we do'), 'text'], [LX('Recursos', 'Resources'), 'text']], F.map((x, i) => [x, sp[i], ex ? W[i] : '', ex ? LX(['Presentación', 'Pizarra', 'Tiras de papel', 'Ficha', 'Tickets'], ['Slides', 'Board', 'Paper strips', 'Worksheet', 'Tickets'])[i] : '']), { add: LX('Añadir una fase', 'Add a phase') }),
        LX('## Que no se me olvide', '## Do not forget'),
        ex ? LX(['- [x] Imprimir la ficha', '- [ ] Recortar las tiras de papel'], ['- [x] Print the worksheet', '- [ ] Cut the paper strips']) : [q('- [ ] ', LX('Material que hay que preparar', 'Material to prepare'))],
        LX('## Seguimiento', '## Tracking'),
        tb('alu', [[LX('Alumno', 'Student'), 'text'], [LX('Asiste', 'Present'), 'check'], [LX('Logro', 'Outcome'), 'status', { op: L }], [LX('Observaciones', 'Notes'), 'text']], a.stu.map((x, i) => [x, ex, ex ? L[i % 3] : '', '']), { ag: 0, add: LX('Añadir un alumno', 'Add a student') }),
        tg(LX('Adaptaciones', 'Adaptations'), [q('- ', LX('Para quien necesita más apoyo', 'For those who need more support')), q('- ', LX('Para quien termina antes', 'For those who finish early'))]),
        tg(LX('Después de clase', 'After class'), [q('', LX('¿Qué ha funcionado?', 'What worked?')), q('', LX('¿Qué cambio la próxima vez?', 'What will I change next time?'))]),
        how(LX('Los minutos se reparten según lo que dura la clase. Ajústalos y verás si te pasas.', 'Minutes are split by the length of the lesson. Adjust them and you will see if you go over.'), LX('Después, marca cómo le ha ido a cada alumno con un clic.', 'Afterwards, mark how each student did with a click.'), LX('Para repetirla con otro grupo, duplica la nota.', 'To repeat it with another group, duplicate the note.')),
      ];
    },
  },
  {
    id: 'objetivos', c: 'personal', em: 'i:star', ic: 'tpl',
    name: T2('Objetivos del año', 'Yearly goals'),
    d: T2('Objetivos con número, avance que se calcula y una nota para los pasos de cada uno', 'Goals with a number, progress that calculates itself and a note for the steps of each one'),
    ask: () => [{ k: 'goals', t: 'list', max: 6, l: LX('¿Qué quieres conseguir este año?', 'What do you want to achieve this year?'), hint: LX('De tres a cinco. Después les pones un número para medirlos.', 'Three to five. You will give each one a number to measure it.'), ph: LX('Escribe uno y pulsa Intro', 'Type one and press Enter'), def: [] }],
    sample: () => ({ goals: LX(['Correr 500 km', 'Ahorrar 4.000 €', 'Leer 20 libros'], ['Run 500 km', 'Save 4,000 €', 'Read 20 books']) }),
    per: 'year',
    make: (a, ex) => {
      const [ob, ar, ah, me, av] = LX(['Objetivo', 'Área', 'Ahora', 'Meta', 'Avance'], ['Goal', 'Area', 'Now', 'Target', 'Progress']), y = new Date().getFullYear(), end = fmtDateStr(new Date(y, 11, 31)), A = LX(['Salud', 'Dinero', 'Trabajo', 'Aprendizaje', 'Relaciones', 'Personal'], ['Health', 'Money', 'Work', 'Learning', 'Relationships', 'Personal']);
      const X = [[A[0], 320, 500], [A[1], 1800, 4000], [A[3], 11, 20]], G = a.goals.length ? a.goals : [];
      return [
        LX('Objetivos %año%', 'Goals %año%'), LX('#objetivos', '#goals'),
        ex ? LX('> Un año con más energía y menos prisas.', '> A year with more energy and less rush.') : q('> ', LX('Si solo consiguieras una cosa este año, ¿cuál sería?', 'If you achieved just one thing this year, what would it be?')),
        kpi(LX('El año, de un vistazo', 'The year at a glance'), [[LX('Avance medio', 'Average progress'), `media «${av}» de @obj`], [LX('Días que quedan', 'Days left'), `días hasta ${y}-12-31`]]),
        LX('## Mis objetivos', '## My goals'),
        tb('obj', [[ob, 'text'], [ar, 'select', { op: A }], [ah, 'number'], [me, 'number'], [av, 'calc', { cf: { op: 'pct', a: ah, b: me } }], [LX('Fecha límite', 'Deadline'), 'date', { def: end }]], G.map((g, i) => (ex ? [g, X[i][0], X[i][1], X[i][2], '', end] : [g, '', 0, '', '', end])), { ag: 1, rn: 'objetivo', add: LX('Añadir un objetivo', 'Add a goal') }),
        LX('## Este mes', '## This month'),
        ex ? LX(['- [x] Elegir plan de entrenamiento', '- [ ] Poner la transferencia automática'], ['- [x] Choose a training plan', '- [ ] Set up the automatic transfer']) : [0, 1, 2].map(() => q('- [ ] ', LX('Un paso pequeño para acercarte', 'A small step to get closer'))),
        tg(LX('Revisión de cada mes', 'Monthly review'), [tb('rev', [[LX('Mes', 'Month'), 'text'], [LX('Lo mejor', 'Best of the month'), 'text'], [LX('Lo que cambio', 'What I change'), 'text']], [...Array(12)].map((_, i) => [new Date(y, i, 1).toLocaleDateString(LOC(), { month: 'long' }).replace(/^./, c => c.toUpperCase())]), { np: 'clean' })]),
        how(LX('Pon en «Meta» el número que quieres alcanzar y en «Ahora» por dónde vas.', 'Put the number you want to reach in “Target” and where you are in “Now”.'), LX('Pulsa «Abrir» en un objetivo para escribir por qué te importa y tus próximos pasos.', 'Press “Open” on a goal to write why it matters and your next steps.'), LX('Una vez al mes, actualiza los números y rellena la revisión.', 'Once a month, update the numbers and fill in the review.')),
      ];
    },
  },
  {
    id: 'lecturas', c: 'estudio', em: 'i:book', ic: 'tpl',
    name: T2('Lecturas', 'Reading'),
    d: T2('Tu biblioteca con estado y valoración, el reto del año y una nota para cada libro', 'Your library with status and rating, the yearly challenge and a note for each book'),
    ask: () => [
      { k: 'n', t: 'num', l: LX('¿Cuántos libros quieres leer este año?', 'How many books do you want to read this year?'), ph: '12' },
      { k: 'now', t: 'list', l: LX('¿Qué estás leyendo ahora?', 'What are you reading now?'), ph: LX('Escribe un título y pulsa Intro', 'Type a title and press Enter'), def: [] },
    ],
    sample: () => ({ n: 12, now: LX(['El infinito en un junco'], ['Papyrus']) }),
    per: 'year',
    make: (a, ex) => {
      const st = LX(['Pendiente', 'Leyendo', 'Leído'], ['To read', 'Reading', 'Read']), [li, au, es, pa, va, te] = LX(['Libro', 'Autor', 'Estado', 'Páginas', 'Valoración', 'Terminado'], ['Book', 'Author', 'Status', 'Pages', 'Rating', 'Finished']);
      const rows = ex ? [[LX('Hábitos atómicos', 'Atomic Habits'), 'James Clear', st[2], 328, 4, dStr(-70)], [LX('Cien años de soledad', 'One Hundred Years of Solitude'), 'Gabriel García Márquez', st[2], 471, 5, dStr(-38)], [LX('El principito', 'The Little Prince'), 'Antoine de Saint-Exupéry', st[2], 96, 5, dStr(-31)], [a.now[0], 'Irene Vallejo', st[1], 452, '', ''], ['Sapiens', 'Yuval Noah Harari', st[0], 496, '', '']] : a.now.map(x => [x, '', st[1]]);
      return [
        LX('Lecturas %año%', 'Reading %año%'), LX('#lecturas', '#reading'),
        kpi(LX('Mi reto', 'My challenge'), [[LX('Leídos', 'Read'), `filas de @lib donde «${es}» = ${st[2]}`, String(chNum(a.n) || 12)], [LX('Páginas leídas', 'Pages read'), `suma «${pa}» de @lib donde «${es}» = ${st[2]}`], [LX('Valoración media', 'Average rating'), `media «${va}» de @lib`]]),
        LX('## Mi biblioteca', '## My library'),
        tb('lib', [[li, 'text'], [au, 'text'], [es, 'status', { op: st, def: st[0] }], [pa, 'number'], [va, 'stars'], [te, 'date']], rows, { ag: 0, rn: 'libro', np: 'open', add: LX('Añadir un libro', 'Add a book') }),
        gr(LX('columnas', 'columns'), '@lib', te, LX('Libros terminados por mes', 'Books finished per month')),
        how(LX('Añade los libros que quieres leer y cambia su estado con un clic.', 'Add the books you want to read and change their status with a click.'), LX('Pulsa «Abrir» en un libro para guardar tus ideas y citas.', 'Press “Open” on a book to keep your ideas and quotes.'), LX('Al terminarlo, pon la fecha y las estrellas: el reto se cuenta solo.', 'When you finish, add the date and the stars: the challenge counts itself.')),
      ];
    },
  },
  {
    id: 'viaje', c: 'personal', em: 'i:plane', ic: 'tpl',
    name: T2('Viaje', 'Trip'),
    d: T2('Itinerario por días, reservas, gastos compartidos que se reparten solos y maleta', 'Day-by-day itinerary, bookings, shared costs that split themselves and packing'),
    ask: () => [
      { k: 'to', t: 'text', l: LX('¿A dónde vas?', 'Where are you going?'), ph: 'Lisboa' },
      { k: 'from', t: 'date', half: 1, l: LX('Ida', 'Leaving'), def: isoOf(tDay(30)) },
      { k: 'back', t: 'date', half: 1, l: LX('Vuelta', 'Coming back'), def: isoOf(tDay(34)) },
      { k: 'who', t: 'list', l: LX('¿Quién viaja?', 'Who is travelling?'), ph: LX('Escribe un nombre y pulsa Intro', 'Type a name and press Enter'), def: [LX('Yo', 'Me')] },
      { k: 'max', t: 'money', l: LX('Presupuesto total', 'Total budget'), ph: '800' },
    ],
    sample: () => ({ to: LX('Lisboa', 'Lisbon'), from: isoOf(tDay(18)), back: isoOf(tDay(21)), who: ['Ana', 'Luis', 'Marta'], max: 1200 }),
    make: (a, ex) => {
      const f = fromIso(a.from) || tDay(30), b0 = fromIso(a.back) || tDay(4, f), b = +b0 < +f ? f : b0, D0 = Math.round((+f - +tDay(0)) / DAY), N = Math.min(21, Math.round((+b - +f) / DAY) + 1), W = a.who.length ? a.who : [LX('Yo', 'Me')];
      const st = LX(['Pendiente', 'Confirmada'], ['Pending', 'Confirmed']), [im, pr, pa, hp, lt] = LX(['Importe', 'Precio', 'Pagó', 'Ha pagado', 'Le toca'], ['Amount', 'Price', 'Paid by', 'Has paid', 'Their share']), ga = LX('Gastado', 'Spent');
      const I = LX([['Llegada y alojamiento', 'Baixa y plaza del Comercio', 'Cena en el Bairro Alto'], ['Monasterio de los Jerónimos', 'Torre de Belém', 'Fado en Alfama'], ['Tren a Sintra', 'Palacio da Pena', 'Vuelta a Lisboa'], ['Compras', 'Aeropuerto', '']], [['Arrival and check-in', 'Baixa and Commerce Square', 'Dinner in Bairro Alto'], ['Jerónimos Monastery', 'Belém Tower', 'Fado in Alfama'], ['Train to Sintra', 'Pena Palace', 'Back to Lisbon'], ['Shopping', 'Airport', '']]);
      const before = [[21, LX('Revisar que el DNI o el pasaporte no estén caducados', 'Check that ID or passport are in date')], [14, LX('Reservar lo que se agota: entradas y restaurantes', 'Book what sells out: tickets and restaurants')], [3, LX('Descargar mapas y billetes sin conexión', 'Download maps and tickets for offline use')], [1, LX('Hacer el check-in', 'Check in online')]].filter(([d]) => D0 - d >= 0);
      const pack = LX([['Documentos', ['DNI o pasaporte', 'Tarjetas y algo de efectivo', 'Tarjeta sanitaria o seguro']], ['Ropa', [`Ropa interior y calcetines para ${N} ${N === 1 ? 'día' : 'días'}`, 'Calzado cómodo', 'Una capa de abrigo']], ['Para el camino', ['Cargadores y adaptador', 'Neceser', 'Medicación']]], [['Documents', ['ID or passport', 'Cards and some cash', 'Health card or insurance']], ['Clothes', [`Underwear and socks for ${N} ${N === 1 ? 'day' : 'days'}`, 'Comfortable shoes', 'A warm layer']], ['For the way', ['Chargers and adapter', 'Toiletries', 'Medication']]]);
      return [
        a.to ? `${LX('Viaje a', 'Trip to')} ${a.to}` : LX('Viaje', 'Trip'), LX('#viaje', '#trip'),
        kpi(LX('El viaje', 'The trip'), [[LX('Días que faltan', 'Days to go'), `días hasta ${isoOf(f)}`], [ga, `suma «${pr}» de @res + suma «${im}» de @gas`, chNum(a.max) ? fmtMoney(chNum(a.max)) : ''], ...(W.length > 1 ? [[LX('Por persona', 'Per person'), `«${ga}» / ${W.length}`]] : [])]),
        LX('## Itinerario', '## Itinerary'),
        tb('iti', [[LX('Día', 'Day'), 'date'], ...LX(['Mañana', 'Tarde', 'Noche'], ['Morning', 'Afternoon', 'Evening']).map(x => [x, 'text'])], [...Array(N)].map((_, i) => [dStr(i, f), ...(ex ? I[i % 4] : [])]), { ag: 0, iti: 1 }),
        LX('## Reservas', '## Bookings'),
        tb('res', [[LX('Reserva', 'Booking'), 'text'], [LX('Fecha', 'Date'), 'date'], [pr, 'money'], [LX('Estado', 'Status'), 'status', { op: st, def: st[0] }], [LX('Localizador', 'Reference'), 'text']], [[LX('Transporte de ida', 'Outbound transport'), dStr(0, f), ex ? 248 : '', st[ex ? 1 : 0]], [LX('Alojamiento', 'Accommodation'), dStr(0, f), ex ? 420 : '', st[ex ? 1 : 0]], [LX('Transporte de vuelta', 'Return transport'), dStr(0, b), ex ? 236 : '', st[0]]], { ag: 1, add: LX('Añadir una reserva', 'Add a booking') }),
        LX('## Gastos', '## Expenses'),
        tb('gas', [[LX('Fecha', 'Date'), 'date', { def: 'hoy' }], [LX('Concepto', 'Item'), 'text'], [pa, 'select', { def: W[0] }], [im, 'money']], ex ? [[dStr(0), LX('Entradas de Sintra', 'Sintra tickets'), W[0], 60], [dStr(0), LX('Guía de la ciudad', 'City guide'), W[1], 18]] : [], { ag: 0, add: LX('Apuntar un gasto', 'Log an expense') }),
        W.length > 1 && [LX('## Quién debe a quién', '## Who owes whom'), tb('cue', [[LX('Persona', 'Person'), 'text'], [hp, 'calc', { cf: { op: 'sum', t: '@gas', v: im, k: pa } }], [lt, 'calc', { cf: { op: 'share', a: hp } }], [LX('Saldo', 'Balance'), 'calc', { cf: { op: 'sub', a: hp, b: lt } }]], W.map(x => [x]), { add: LX('Añadir a alguien', 'Add someone') })],
        tg(LX('Antes de salir', 'Before leaving'), before.length ? before.map(([d, x]) => `- [ ] ${x} · ${dStr(-d, f)}`) : [q('- [ ] ', LX('Algo que hay que dejar listo', 'Something to get ready'))]),
        tg(LX('Maleta', 'Packing'), pack.flatMap(([h, L]) => ['### ' + h, ...L.map(x => '- [ ] ' + x)])),
        how(LX('Rellena el itinerario cuando quieras: los días ya están puestos.', 'Fill in the itinerary whenever you like: the days are already there.'), W.length > 1 ? LX('Apunta quién paga cada gasto. En «Quién debe a quién», un saldo negativo es lo que le falta por poner.', 'Log who pays each expense. In “Who owes whom”, a negative balance is what they still have to put in.') : LX('Apunta los gastos sobre la marcha y verás cuánto te queda.', 'Log expenses as you go and see what is left.'), LX('Las reservas y los preparativos salen en «Hoy» con su fecha.', 'Bookings and preparations show in Today with their date.')),
      ];
    },
  },
  {
    id: 'diario', hidden: 1, cv: 'alba', em: 'i:sun', c: 'personal', ic: 'today',
    name: T2('Diario', 'Journal'), d: T2('Una nota por día: cómo estás, tareas, notas y gratitud', 'One note a day: mood, tasks, notes and gratitude'),
    ask: () => [], sample: () => ({}),
    make: () => ['%fechalarga%', LX('#diario', '#journal'), q('', LX('¿Cómo estoy hoy?', 'How do I feel today?')), LX('## Lo más importante de hoy', '## Most important today'), ...[0, 1, 2].map(() => q('- [ ] ', LX('Una cosa que quiero acabar', 'One thing I want to finish'))), LX('## Notas', '## Notes'), '', LX('## Hoy agradezco', '## Grateful for'), q('- ', LX('Algo pequeño también vale', 'Something small counts too'))],
  },
];

/* ---------- inicio guiado: dos o tres preguntas y la nota nace con lo tuyo ---------- */
function askTpl(t, go) {
  const F = t.ask ? t.ask() : [], A = {};
  F.forEach(f => (A[f.k] = f.t === 'list' ? [...(f.def || [])] : f.t === 'pairs' ? f.def.map(x => ({ ...x })) : f.def || ''));
  if (!F.length) return go(A);
  const fid = f => 'ta_' + f.k, cur$ = CUR();
  const field = f => {
    const lab = `<label class="ta-l" for="${fid(f)}">${esc(f.l)}</label>${f.hint ? `<p class="ta-h">${esc(f.hint)}</p>` : ''}`;
    if (f.t === 'list') return `<div class="ta-f" data-f="${f.k}">${lab}<div class="ta-chips"><input id="${fid(f)}" autocomplete="off" maxlength="80"></div></div>`;
    if (f.t === 'pairs') return `<div class="ta-f" data-f="${f.k}">${lab}<div class="ta-pairs"></div></div>`;
    if (f.t === 'choice') return `<div class="ta-f" data-f="${f.k}"><span class="ta-l">${esc(f.l)}</span><div class="chc-seg" role="radiogroup" aria-label="${esc(f.l)}">${f.op.map(o => `<button type="button" role="radio" data-ch="${o}" aria-checked="${o === f.def}" class="${o === f.def ? 'on' : ''}">${o}</button>`).join('')}</div></div>`;
    return `<div class="ta-f${f.half ? ' half' : ''}" data-f="${f.k}">${lab}<div class="ta-in"><input class="inp" id="${fid(f)}" ${f.t === 'date' ? 'type="date"' : f.t === 'text' ? 'maxlength="80"' : 'inputmode="decimal"'} value="${esc(A[f.k])}" placeholder="${esc(f.ph || '')}" autocomplete="off">${f.t === 'money' ? `<span>${cur$}</span>` : ''}</div></div>`;
  };
  const d = modal(`<form class="ta" id="taf"><header><span class="ta-em">${icoHTML(t.em || 'i:doc', 30)}</span><div><h2>${esc(tplName(t))}</h2><p>${LX('Unos datos y te la dejo lista. Después puedes cambiar todo.', 'A few details and it is ready. You can change everything later.')}</p></div></header><div class="ta-b">${F.map(field).join('')}</div><div class="act"><button type="button" class="btn" data-skip>${LX('Empezar en blanco', 'Start blank')}</button><button class="btn pri">${LX('Crear nota', 'Create note')}</button></div></form>`);
  d.classList.add('tam');
  const box = f => d.querySelector(`[data-f="${f.k}"]`);
  // listas: cada cosa es una etiqueta; Intro, coma o pegar varias líneas
  const drawList = f => {
    const w = box(f).querySelector('.ta-chips'), i = w.querySelector('input');
    w.querySelectorAll('.ta-c').forEach(x => x.remove());
    A[f.k].forEach((v, k) => i.insertAdjacentHTML('beforebegin', `<span class="ta-c">${esc(v)}<button type="button" data-rm="${k}" aria-label="${LX('Quitar', 'Remove')} ${esc(v)}">${IC.x}</button></span>`));
    i.placeholder = A[f.k].length ? '' : f.ph || '';
    i.hidden = !!f.max && A[f.k].length >= f.max;
  };
  const addList = (f, s) => { for (const v of String(s).split(/[\n;,\t]+/).map(x => x.trim()).filter(Boolean)) if (!(f.max && A[f.k].length >= f.max) && !A[f.k].some(x => nrm(x) === nrm(v))) A[f.k].push(v.slice(0, 80)); drawList(f); };
  // parejas: nombre y número
  const drawPairs = (f, foc) => {
    const w = box(f).querySelector('.ta-pairs');
    w.innerHTML = A[f.k].map((x, k) => `<div class="ta-p"><input class="inp" data-pl="${k}" value="${esc(x.l)}" maxlength="60" aria-label="${LX('Nombre', 'Name')} ${k + 1}" autocomplete="off"><div class="ta-in"><input class="inp" data-pv="${k}" value="${esc(x.v)}" inputmode="decimal" ${f.num ? `type="number" min="${f.num[0]}" max="${f.num[1]}"` : ''} aria-label="${esc(x.l || LX('Valor', 'Value'))}" placeholder="0" autocomplete="off">${f.money ? `<span>${cur$}</span>` : ''}</div><button type="button" class="chd-dr" data-pr="${k}" aria-label="${LX('Quitar', 'Remove')} ${esc(x.l)}">${IC.x}</button></div>`).join('') + `<div class="ta-pf"><button type="button" class="chd-addr" data-pa>+ ${LX('Añadir', 'Add')}</button>${f.money ? `<span class="ta-sum"></span>` : ''}</div>`;
    sum(f);
    if (foc != null) w.querySelector(`[data-pl="${foc}"]`)?.focus();
  };
  const sum = f => { const el = box(f).querySelector('.ta-sum'); if (!el) return; const s = A[f.k].reduce((a, x) => a + (chNum(x.v) || 0), 0), inc = f.auto && chNum(A[f.auto[0]]); el.textContent = s ? `${LX('Total', 'Total')} ${fmtMoney(s)}${inc ? ` · ${LX('quedan', 'left')} ${fmtMoney(inc - s)}` : ''}` : ''; el.classList.toggle('neg', !!inc && s > inc); };
  const P = F.filter(f => f.t === 'pairs');
  let own = false;
  F.forEach(f => { if (f.t === 'list') drawList(f); if (f.t === 'pairs') drawPairs(f); });
  const fOf = e => F.find(f => f.k === e.closest('[data-f]')?.dataset.f);
  d.addEventListener('input', e => {
    const f = fOf(e.target), i = e.target;
    if (!f) return;
    if (i.dataset.pl != null) A[f.k][+i.dataset.pl].l = i.value;
    else if (i.dataset.pv != null) { A[f.k][+i.dataset.pv].v = i.value; own = true; sum(f); }
    else if (f.t === 'list') { if (/[,;\n]/.test(i.value)) { addList(f, i.value); i.value = ''; } }
    else {
      A[f.k] = i.value;
      // el reparto propuesto se rehace mientras no lo toques
      for (const x of P) if (x.auto?.[0] === f.k) { const v = chNum(i.value); if (!own) A[x.k] = v ? x.auto[1](v) : x.def.map(y => ({ ...y })); drawPairs(x); }
    }
  });
  d.addEventListener('paste', e => { const f = fOf(e.target); if (f?.t !== 'list') return; const t = e.clipboardData?.getData('text') || ''; if (/[\n,;\t]/.test(t)) { e.preventDefault(); addList(f, t); } });
  d.addEventListener('keydown', e => {
    const f = fOf(e.target), i = e.target;
    if (e.key === 'Enter' && f?.t === 'list' && i.value.trim()) { e.preventDefault(); addList(f, i.value); i.value = ''; }
    else if (e.key === 'Enter' && i.dataset.pl != null) { e.preventDefault(); const k = +i.dataset.pl; if (k === A[f.k].length - 1 && i.value.trim()) { A[f.k].push({ l: '', v: f.num ? 5 : '' }); drawPairs(f, k + 1); } else box(f).querySelector(`[data-pl="${k + 1}"]`)?.focus(); }
    else if (e.key === 'Backspace' && f?.t === 'list' && !i.value && A[f.k].length) { A[f.k].pop(); drawList(f); }
  });
  d.addEventListener('focusout', e => { const f = fOf(e.target); if (f?.t === 'list' && e.target.value?.trim()) { addList(f, e.target.value); e.target.value = ''; } });
  d.addEventListener('click', e => {
    const f = fOf(e.target), x = e.target.closest('button');
    if (e.target.classList.contains('ta-chips')) return void e.target.querySelector('input').focus();
    if (!x) return;
    if (x.dataset.rm != null) { A[f.k].splice(+x.dataset.rm, 1); drawList(f); box(f).querySelector('input').focus(); }
    else if (x.dataset.pr != null) { A[f.k].splice(+x.dataset.pr, 1); drawPairs(f); }
    else if (x.dataset.pa != null) { A[f.k].push({ l: '', v: f.num ? 5 : '' }); drawPairs(f, A[f.k].length - 1); }
    else if (x.dataset.ch != null) { A[f.k] = x.dataset.ch; box(f).querySelectorAll('[data-ch]').forEach(y => { y.classList.toggle('on', y === x); y.setAttribute('aria-checked', String(y === x)); }); }
    else if (x.dataset.skip != null) { const B = {}; F.forEach(g => (B[g.k] = g.t === 'list' ? [...(g.def || [])] : g.t === 'pairs' ? g.def : g.def || '')); closeModal(); go(B); }
  });
  d.querySelector('#taf').addEventListener('submit', e => {
    e.preventDefault();
    F.forEach(f => { if (f.t === 'list') { const i = box(f).querySelector('input'); if (i.value.trim()) addList(f, i.value); } if (f.t === 'pairs') { A[f.k] = A[f.k].filter(x => x.l.trim()).map(x => ({ l: x.l.trim(), v: chNum(x.v) ?? '' })); if (!A[f.k].length) A[f.k] = f.def; } if (f.t === 'money' || f.t === 'num') A[f.k] = chNum(A[f.k]) ?? ''; });
    closeModal();
    go(A);
  });
}

/* ---------- notas que se repiten: mes, semana o año nuevo con un clic ---------- */
const PER = { week: { at: weekStart, next: d => tDay(7, d) }, month: { at: monthStart, next: d => { const x = new Date(d); x.setMonth(x.getMonth() + 1, 1); return x; } }, year: { at: d => new Date((d ? new Date(d) : new Date()).getFullYear(), 0, 1), next: d => new Date(new Date(d).getFullYear() + 1, 0, 1) } };
const perStart = n => fromIso(n.per.s) || PER[n.per.k].at();
const perLabel = (k, d) => (k === 'year' ? String(d.getFullYear()) : k === 'month' ? d.toLocaleDateString(LOC(), { month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) : LX('semana del ', 'week of ') + d.toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }));
const perNext = k => ({ week: LX('Empezar la semana siguiente', 'Start next week'), month: LX('Empezar el mes siguiente', 'Start next month'), year: LX('Empezar el año siguiente', 'Start next year') })[k];
function perHTML(n) {
  if (!PER[n.per.k]) return '';
  const s = perStart(n), nx = PER[n.per.k].next(s), due = +new Date() >= +nx, P = S.notes[n.per.prev], N = S.notes[n.per.next];
  const arrow = d => sv(d < 0 ? '<path d="M15 6l-6 6 6 6"/>' : '<path d="M9 6l6 6-6 6"/>', 15);
  return `<nav class="nper" aria-label="${LX('Periodos', 'Periods')}">${P ? `<button data-per="prev">${arrow(-1)}<span>${esc(perLabel(n.per.k, perStart(P.per ? P : n)))}</span></button>` : ''}${N ? `<button data-per="next"><span>${esc(perLabel(n.per.k, nx))}</span>${arrow(1)}</button>` : `<button data-per="new" class="${due ? 'due' : ''}"><span>${perNext(n.per.k)}</span>${arrow(1)}</button>`}</nav>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#ncov [data-per]'), n = b && S.notes[cur];
  if (!n?.per) return;
  e.preventDefault();
  if (b.dataset.per === 'new') newPeriod(n);
  else openNote(n.per[b.dataset.per]);
});
/* Qué pasa con cada bloque: b.np = clear (vaciar la tabla) · clean (vaciar todo menos la primera columna)
   · open (quitar lo hecho) · hist (añadir el resumen). Sin decir nada, se conserva con las casillas vacías y las fechas movidas. */
function newPeriod(n) {
  if (editing) commitEdit();
  const k = n.per.k, s = perStart(n), nx = PER[k].next(s), F = noteFigs(n), title = fillTpl(n.per.t || titleOf(n), nx);
  const shift = v => { const d = parseDateStr(v); if (!d) return v; if (k === 'week') d.setDate(d.getDate() + 7); else { const day = d.getDate(); d.setDate(1); if (k === 'month') d.setMonth(d.getMonth() + 1); else d.setFullYear(d.getFullYear() + 1); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } return fmtDateStr(d); };
  const ids = new Map(n.blocks.map(b => [b.id, uid()])), out = [], carry = [], carried = [];
  const week = k === 'week';
  n.blocks.forEach((b0, i) => {
    const b = copyB(b0);
    b.id = ids.get(b0.id);
    delete b.ref; delete b.mv;
    if (i === 0) b.text = title;
    else if (b.pt) b.text = fillTpl(b.pt, nx);
    else if (b.cr) return; // el apartado «viene de la semana pasada» se rehace cada vez
    else if (isTbl(b)) {
      const { rows, ct } = tblData(b0), H = rows[0];
      let R = rows.slice(1).map(r => r.slice());
      if (b.np === 'clear') R = [];
      else if (b.np === 'clean') R = R.map(r => r.map((x, c) => (c ? '' : x)));
      else if (b.np === 'hist') R.push(H.map((h, c) => { if (!c) return perLabel(k, s).replace(/^semana del |^week of /, '').replace(/^./, x => x.toUpperCase()); const f = F.get(ckey(h)); return f && f.v != null ? (ct[c] === 'progress' ? fmtPct(f.v) : ct[c] === 'money' ? fmtMoney(f.v, f.u || undefined) : figFmt(f)) : ''; }));
      else {
        if (b.np === 'open') R = R.filter((r, j) => !rowDone(rows, ct, j + 1));
        R = R.map(r => r.map((x, c) => (ct[c] === 'check' ? '' : ct[c] === 'date' && b.np !== 'open' ? shift(x) : x)));
      }
      b.text = tableToMd([H, ...R]);
      if (b.cx) b.cx = b.cx.map(x => (x?.cf?.t ? { ...x, cf: { ...x.cf, t: [].concat(x.cf.t).map(t => ids.get(t) || t) } } : x));
      delete b.fl;
    } else if (CHRE.test(b.text)) { for (const [a, z] of ids) if (b.text.includes(a)) b.text = b.text.split(a).join(z); }
    else {
      const f = blockInfo(b.text);
      if (f.type === 'task') {
        if (!f.content.trim() || (b.ph && !week)) b.text = '- [ ] ';
        // en una semana, lo pendiente se pasa a la nueva y lo hecho se queda en la antigua
        else if (week) { if (!f.checked && !b0.mv) { carry.push(b.text); carried.push(b0); } if (b.ph) b.text = '- [ ] '; else return; }
        else b.text = b.text.replace(/\[(x|X)\]/, '[ ]');
      } else if (b.ph) b.text = b.text.match(PREF)?.[0] || '';
    }
    out.push(b);
  });
  // cada apartado que tenía tareas conserva líneas para escribir
  if (week) {
    const head = b => /^#{1,3} /.test(b.text) || b.toggle, isT = b => blockInfo(b.text).type === 'task';
    n.blocks.forEach((b, i) => {
      if (!i || !head(b) || b.cr) return;
      let had = 0;
      for (let j = i + 1; j < n.blocks.length && !head(n.blocks[j]); j++) if (isT(n.blocks[j])) had++;
      const o = out.findIndex(x => x.id === ids.get(b.id));
      if (!had || o < 0) return;
      let j = o + 1, now = 0;
      for (; j < out.length && !head(out[j]); j++) if (isT(out[j])) now++;
      while (j > o + 1 && !out[j - 1].text.trim()) j--;
      if (!now) out.splice(j, 0, ...[...Array(b.pt ? 1 : Math.min(3, had))].map(() => ({ id: uid(), text: '- [ ] ', indent: (b.indent || 0) + (b.toggle ? 1 : 0), ph: LX('Escribe una tarea', 'Write a task') })));
    });
  }
  if (carry.length) {
    const at = Math.max(1, out.findIndex((b, i) => i && /^#{1,3} /.test(b.text)));
    out.splice(at, 0, { id: uid(), text: LX('## Viene de la semana pasada', '## Carried over from last week'), indent: 0, cr: 1 }, ...carry.map(text => ({ id: uid(), text, indent: 0, cr: 1 })));
    carried.forEach(b => (b.mv = 1));
  }
  const m = mkNote(out, { folder: n.folder, pinned: n.pinned });
  m.icon = n.icon; m.cover = n.cover;
  m.per = { ...n.per, s: isoOf(nx), prev: n.id, next: undefined };
  n.per.next = m.id;
  if (n.pinned) n.pinned = false;
  DET?.delete?.(n.id);
  syncCalcs(m); syncLinks(m);
  const wasPin = m.pinned;
  openNote(m.id); save(); renderSidebar();
  if (document.body.classList.contains('lp-open')) renderList();
  toast(carry.length ? LX(`${carry.length} ${carry.length === 1 ? 'tarea pasada' : 'tareas pasadas'} a la nueva semana`, `${carry.length} ${carry.length === 1 ? 'task' : 'tasks'} moved to the new week`) : LX('Listo: periodo nuevo creado', 'Done: new period created'), { label: tr('Deshacer'), fn: () => { delete S.notes[m.id]; delete n.per.next; n.pinned = wasPin; carried.forEach(b => delete b.mv); DET?.delete?.(n.id); cur = null; openNote(n.id); save(); renderSidebar(); } });
}
/* cualquier nota puede repetirse */
function repeatDialog(id) {
  const n = S.notes[id];
  if (!n) return;
  if (n.per) { delete n.per; save(); if (id === cur) paintCover(); return toast(LX('Esta nota ya no se repite', 'This note no longer repeats')); }
  const d = modal(`<h2>${LX('Repetir esta nota', 'Repeat this note')}</h2><p>${LX('Al acabar el periodo creas la siguiente con un clic: se conserva la estructura y las tareas vuelven a empezar.', 'When the period ends you create the next one with a click: the structure stays and tasks start again.')}</p><div class="act">${[['week', LX('Cada semana', 'Every week')], ['month', LX('Cada mes', 'Every month')], ['year', LX('Cada año', 'Every year')]].map(([k, l]) => `<button class="btn" data-k="${k}">${l}</button>`).join('')}</div>`);
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k, s = PER[k].at(), base = titleOf(n).replace(/\s*·\s*[^·]*$/, '');
    n.per = { k, s: isoOf(s), t: base + ' · ' + { week: LX('semana del %corta%', 'week of %corta%'), month: '%mes%', year: '%año%' }[k] };
    n.blocks[0].text = fillTpl(n.per.t, s);
    n.updated = Date.now();
    save(); closeModal();
    if (id === cur) { DET?.delete?.(id); renderNote(); }
    renderSidebar();
    toast(LX('Arriba tienes el botón para empezar el siguiente', 'The button to start the next one is at the top'));
  });
}
