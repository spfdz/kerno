// Takes the README pictures from the built web app: npm run build && npm run screenshots
// The demo GIF also needs ffmpeg.
import { chromium } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const app = pathToFileURL(resolve('dist/index.html')).href;
const only = process.argv[2] || 'all';
const T = {
  en: {
    folders: ['Personal', 'Work', 'University'], note: 'Product launch', slash: 'Weekly review',
    text: 'We open the beta to the first hundred people this quarter. The date is fixed, so the scope moves: everyday things first, the rest later.',
    table: '| Task | Owner | Status | Date | Done |\n| --- | --- | --- | --- | --- |\n| Design the cover | Ana | Done | 08/01/2027 | ✓ |\n| Test on Windows 11 | Marcos | In progress | 18/01/2027 |  |\n| Translate the guide | Lucía | To do | 22/01/2027 |  |',
    chart: '```chart\ntype: column\ntitle: Sign-ups per week\n| Week | People |\n| --- | --- |\n| W1 | 18 |\n| W2 | 34 |\n| W3 | 52 |\n| W4 | 71 |\n| W5 | 96 |\n```', tags: '#work #launch', search: 'product launch', quick: 'Call Ana on Friday at 10', tpls: ['Monthly finances', 'Project'],
    charts: ['Sales 2027', '```chart\ntype: columns\ntitle: Sales by month\nreference: 40 k€\n| Month | Sales |\n| --- | --- |\n| Jan | 28 k€ |\n| Feb | 31 k€ |\n| Mar | 36 k€ |\n| Apr | 34 k€ |\n| May | 43 k€ |\n| Jun | 47 k€ |\n```', '```chart\ntype: donut\ntitle: Where they come from\n| Channel | Sales |\n| --- | --- |\n| Website | 96 |\n| Shops | 74 |\n| Partners | 49 |\n```'],
    study: ['Biology · Unit 3', 'What do mitochondria produce? :: ATP, the energy of the cell', 'Where is RNA made? :: In the nucleus', 'The membrane is a bilayer of {{phospholipids}}'],
    home: (d) => [['Website', `- [ ] Send the proposal ${d(-1)}`, `Team meeting ${d(0)} at 10:00`, `- [ ] Check the home page texts ${d(0)}`, `- [ ] Publish the final version ${d(3)}`, '- [ ] Ask the studio for the photos', 'Idea: tell the story of the company in three screens'], ['Home', `- [ ] Pay the rent 650 € ${d(1)}`, `Dinner with Marta ${d(1)} at 21:00`, '- [ ] Buy coffee', `Dentist ${d(6)} at 18:30`]],
  },
  es: {
    folders: ['Personal', 'Trabajo', 'Universidad'], note: 'Plan de lanzamiento', slash: 'Repaso semanal',
    text: 'Este trimestre abrimos la beta a las primeras cien personas. La fecha es fija, así que se mueve el alcance: primero lo de todos los días, después lo demás.',
    table: '| Tarea | Responsable | Estado | Fecha | Hecho |\n| --- | --- | --- | --- | --- |\n| Diseñar la portada | Ana | Hecho | 08/01/2027 | ✓ |\n| Probar en Windows 11 | Marcos | En curso | 18/01/2027 |  |\n| Traducir la guía | Lucía | Pendiente | 22/01/2027 |  |',
    chart: '```chart\ntipo: columnas\ntítulo: Altas por semana\n| Semana | Personas |\n| --- | --- |\n| S1 | 18 |\n| S2 | 34 |\n| S3 | 52 |\n| S4 | 71 |\n| S5 | 96 |\n```', tags: '#trabajo #lanzamiento', search: 'plan de lanzamiento', quick: 'Llamar a Ana el viernes a las 10', tpls: ['Finanzas del mes', 'Proyecto'],
    charts: ['Ventas 2027', '```chart\ntipo: columnas\ntítulo: Ventas por mes\nreferencia: 40 k€\n| Mes | Ventas |\n| --- | --- |\n| ene | 28 k€ |\n| feb | 31 k€ |\n| mar | 36 k€ |\n| abr | 34 k€ |\n| may | 43 k€ |\n| jun | 47 k€ |\n```', '```chart\ntipo: anillo\ntítulo: De dónde vienen\n| Canal | Ventas |\n| --- | --- |\n| Web | 96 |\n| Tiendas | 74 |\n| Socios | 49 |\n```'],
    study: ['Biología · Tema 3', '¿Qué producen las mitocondrias? :: ATP, la energía de la célula', '¿Dónde se fabrica el ARN? :: En el núcleo', 'La membrana es una bicapa de {{fosfolípidos}}'],
    home: (d) => [['Página web', `- [ ] Enviar la propuesta ${d(-1)}`, `Reunión de equipo ${d(0)} a las 10:00`, `- [ ] Revisar los textos de la portada ${d(0)}`, `- [ ] Publicar la versión final ${d(3)}`, '- [ ] Pedir las fotos al estudio', 'Idea: contar la historia de la empresa en tres pantallas'], ['Casa', `- [ ] Pagar el alquiler 650 € ${d(1)}`, `Cena con Marta ${d(1)} a las 21:00`, '- [ ] Comprar café', `Dentista ${d(6)} a las 18:30`]],
  },
};

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
async function start(lang, { dark = false, width = 1280, height = 800, scale = 1.25 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: lang === 'en' ? 'en-GB' : 'es-ES', colorScheme: dark ? 'dark' : 'light' });
  const page = await context.newPage();
  await page.goto(app);
  await page.click('[data-ob=skip]');
  await page.addStyleTag({ content: '.tipb{display:none!important}' });
  await page.waitForTimeout(500);
  return page;
}
async function launchNote(page, t) {
  await page.setInputFiles('#mdIn', { name: 'n.md', mimeType: 'text/markdown', buffer: Buffer.from(`# ${t.note}\n\n${t.tags}\n\n${t.text}\n\n${t.table}\n\n${t.chart}\n`) });
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+k');
  await page.keyboard.type(t.search);
  await page.waitForTimeout(350);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
}
const day = (k) => { const d = new Date(Date.now() + k * 864e5); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
const add = async (page, notes) => { await page.setInputFiles('#mdIn', notes.map((n) => ({ name: `${n[0]}.md`, mimeType: 'text/markdown', buffer: Buffer.from(`# ${n[0]}\n\n${n.slice(1).join('\n')}\n`) }))); await page.waitForTimeout(600); };
const calm = async (page) => { await page.evaluate(() => { document.activeElement.blur(); document.querySelector('#toast')?.classList.remove('on'); document.querySelector('#tipB')?.remove(); }); const { width, height } = page.viewportSize(); await page.mouse.move(width - 4, height - 4); await page.waitForTimeout(700); };

/* a tablet and two phones, side by side. The pictures inside the notes are drawings made for Kerno */
async function devices() {
  const { DESK, engine } = await import('../tests/helper.mjs');
  const { readFileSync } = await import('node:fs');
  const pic = (f, w, h) => ({ d: `data:image/jpeg;base64,${readFileSync(`scripts/photos/${f}.jpg`).toString('base64')}`, w, h });
  const photos = { sea: pic('sea', 820, 547), street: pic('street', 586, 820), hills: pic('hills', 820, 513), pastries: pic('pastries', 820, 820) };
  const gal = '![](img:sea){ly=mos} ![](img:street) ![](img:hills)', side = '![](img:pastries){w=38 p=r f=1}';
  const N = {
    en: { folders: ['Personal', 'Work'], trip: ['Trip to Lisbon', '- [x] Book the hotel', '- [ ] Train to Sintra on Saturday', '## Photos', gal, '## Where to eat', side, 'At the shop next to the monastery. Better go early, at eight there is no queue, and ask for cinnamon on top.'], tpl: 'Finances', tplName: 'Monthly finances', home: (d) => ['Today', `Dentist ${d(0)} at 17:00`, `- [ ] Call Ana ${d(0)}`, `- [ ] Buy bread ${d(0)}`, `- [ ] Send the proposal ${d(1)}`, `Team meeting ${d(1)} at 10:00`, `- [ ] Return the books ${d(3)}`] },
    es: { folders: ['Personal', 'Trabajo'], trip: ['Viaje a Lisboa', '- [x] Reservar el hotel', '- [ ] Tren a Sintra el sábado', '## Fotos', gal, '## Dónde comer', side, 'En la tienda que hay junto al monasterio. Mejor ir pronto, a las ocho no hay cola, y pedirlos con canela por encima.'], tpl: 'Finanzas', tplName: 'Finanzas del mes', home: (d) => ['Hoy', `Dentista ${d(0)} a las 17:00`, `- [ ] Llamar a Ana ${d(0)}`, `- [ ] Comprar pan ${d(0)}`, `- [ ] Enviar la propuesta ${d(1)}`, `Reunión de equipo ${d(1)} a las 10:00`, `- [ ] Devolver los libros ${d(3)}`] },
  };
  for (const lang of ['en', 'es']) {
    const shots = [];
    for (const [w, h, scale, show] of [[1080, 760, 1.5, 'tpl'], [360, 740, 2, 'trip'], [360, 740, 2, 'home']]) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: lang === 'en' ? 'en-GB' : 'es-ES' });
      const page = await context.newPage();
      await page.addInitScript(engine);
      await page.goto(DESK);
      await page.tap('[data-ob=skip]');
      await page.addStyleTag({ content: '.tipb,#toast{display:none!important}' });
      await page.evaluate(([n, home, photos]) => {
        const S = __kerno.S(); S.folders.push(...n.folders); Object.assign(S.assets, photos); S.settings.tips = { list: 1, review: 1 };
        const T = __kerno.tpls(), put = (i, folder, icon) => { const x = __kerno.mkNote(['x'], { folder }); x.blocks = T[i].blocks.map((b, k) => ({ ...b, id: x.id + k })); x.icon = icon; return x; };
        put(8, n.folders[0], 'i:book'); put(1, n.folders[1], 'i:rocket'); put(3, n.folders[0], 'i:leaf');
        __kerno.mkNote(home, { folder: n.folders[0] }).icon = 'i:todo';
        __kerno.mkNote(n.trip, { folder: n.folders[0] }).icon = 'i:plane';
        window.__fin = put(0, n.folders[0], 'i:wallet').id;
        __kerno.save();
      }, [{ folders: N[lang].folders, trip: N[lang].trip }, N[lang].home(day), photos]);
      const open = (t) => page.evaluate((t) => __kerno.openNote(Object.values(__kerno.S().notes).filter((n) => n.blocks[0].text.startsWith(t)).at(-1).id), t);
      if (show === 'home') await page.evaluate(() => history.back());
      else await open(show === 'trip' ? N[lang].trip[0] : N[lang].tpl);
      if (show === 'home') { await page.waitForTimeout(500); if (await page.locator('#pb [data-pb=home]').isVisible()) await page.tap('#pb [data-pb=home]'); }
      await page.waitForTimeout(1200);
      shots.push((await page.screenshot()).toString('base64'));
      await context.close();
    }
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    const dev = (i, x, y, w, r) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;padding:12px;background:#1b1b1e;border-radius:${r + 11}px;box-shadow:0 30px 60px -18px rgba(20,24,40,.38),0 0 0 1px rgba(0,0,0,.2)"><img src="data:image/png;base64,${shots[i]}" style="display:block;width:100%;border-radius:${r}px"></div>`;
    await page.setContent(`<body style="margin:0;background:#eef0f4;height:900px;overflow:hidden;position:relative">${dev(0, 70, 74, 1000, 18)}${dev(1, 830, 180, 296, 30)}${dev(2, 1210, 110, 296, 30)}</body>`);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `assets/devices-${lang}.png` });
    await page.close();
  }
}

if (only === 'all' || only === 'stills') {
  for (const lang of ['en', 'es']) {
    for (const dark of [false, true]) {
      const page = await start(lang, { dark, height: 860 });
      await launchNote(page, T[lang]);
      await calm(page);
      await page.keyboard.press('Control+.');
      await page.waitForTimeout(400);
      await calm(page);
      await page.screenshot({ path: `assets/hero-${lang}-${dark ? 'dark' : 'light'}.png` });
      await page.context().close();
    }
    let page = await start(lang);
    await page.keyboard.type(T[lang].slash);
    await page.keyboard.press('Enter');
    await page.keyboard.type('/');
    await page.waitForTimeout(500);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `assets/slash-${lang}.png` });
    await page.context().close();
    page = await start(lang);
    await add(page, T[lang].home(day));
    await add(page, [T[lang].study]);
    await page.keyboard.press('Control+.');
    await page.waitForTimeout(400);
    await page.click('#sb [data-nav=today]');
    await calm(page);
    await page.click('.qa-f');
    await page.keyboard.type(T[lang].quick);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `assets/home-${lang}.png` });
    await page.context().close();
    page = await start(lang);
    await add(page, [T[lang].study]);
    await calm(page);
    await page.keyboard.press('Alt+r');
    await page.waitForTimeout(500);
    await page.click('#rv [data-a=start]');
    await page.waitForTimeout(400);
    await page.keyboard.press('Space');
    await calm(page);
    await page.screenshot({ path: `assets/review-${lang}.png` });
    await page.context().close();
    // the template store
    page = await start(lang);
    await page.keyboard.press('Control+.');
    await page.waitForTimeout(400);
    await page.click('#sb [data-nav=tpl]');
    await calm(page);
    await page.screenshot({ path: `assets/templates-${lang}.png` });
    await page.context().close();
    // charts: one that is being changed, and another
    page = await start(lang, { width: 1000, height: 700 });
    await page.setInputFiles('#mdIn', { name: 'n.md', mimeType: 'text/markdown', buffer: Buffer.from(`# ${T[lang].charts[0]}\n\n${T[lang].charts[1]}\n\n${T[lang].charts[2]}\n`) });
    await page.waitForTimeout(700);
    await page.keyboard.press('Control+k');
    await page.keyboard.type(T[lang].charts[0]);
    await page.waitForTimeout(350);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.hover('.chart');
    await page.locator('.ch-c').nth(4).click({ position: { x: 20, y: 60 } });
    await page.evaluate(() => { document.querySelector('#main').scrollTop = 0; });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `assets/charts-${lang}.png` });
    await page.context().close();
    // templates: the preview, with its sample data
    for (const [file, name] of [['finances', T[lang].tpls[0]], ['project', T[lang].tpls[1]]]) {
      page = await start(lang);
      await page.keyboard.press('Control+.');
      await page.waitForTimeout(400);
      await page.click('#sb [data-nav=tpl]');
      await page.click(`.tpl[aria-label="${name}"]`);
      await calm(page);
      await page.screenshot({ path: `assets/template-${file}-${lang}.png` });
      await page.context().close();
    }
  }
  // the desktop app, with a stand-in for the engine: what somebody says and asks
  const D = {
    en: { note: ['Kitchen renovation', '#home', 'Meeting with the builder on Monday morning.'], say: 'They start on the 12th and finish in three weeks. The tiles are in stock, and we still have to choose the worktop.', next: 'Water and power will be off for two days, so we will eat at my sister’s', q: 'How much have I spent on materials?',
      table: ['Renovation costs', '#home', '| Date | Item | Kind | Amount |\n| --- | --- | --- | --- |\n| 2026-11-03 | Tiles | Materials | €640.00 |\n| 2026-11-09 | Plumber | Labour | €380.00 |\n| 2026-11-16 | Paint | Materials | €92.50 |\n| 2026-11-24 | Worktop | Materials | €1,150.00 |\n| 2026-12-02 | Electrician | Labour | €420.00 |', 'The builder gives a two-year guarantee.'], plan: { column: 'Amount', where: [{ column: 'Kind', value: 'Materials' }] } },
    es: { note: ['Reforma de la cocina', '#casa', 'Reunión con el albañil el lunes por la mañana.'], say: 'Empiezan el día 12 y terminan en tres semanas. Los azulejos están en el almacén, y falta elegir la encimera.', next: 'Estaremos dos días sin agua ni luz, así que comeremos en casa de mi hermana', q: '¿Cuánto llevo gastado en materiales?',
      table: ['Gastos de la reforma', '#casa', '| Fecha | Concepto | Tipo | Importe |\n| --- | --- | --- | --- |\n| 03/11/2026 | Azulejos | Materiales | 640,00 € |\n| 09/11/2026 | Fontanero | Mano de obra | 380,00 € |\n| 16/11/2026 | Pintura | Materiales | 92,50 € |\n| 24/11/2026 | Encimera | Materiales | 1.150,00 € |\n| 02/12/2026 | Electricista | Mano de obra | 420,00 € |', 'El albañil da dos años de garantía.'], plan: { column: 'Importe', where: [{ column: 'Tipo', value: 'Materiales' }] } },
  };
  const { DESK, engine, withVoice } = await import('../tests/helper.mjs');
  for (const lang of ['en', 'es']) {
    const context = await browser.newContext({ viewport: { width: 1000, height: 640 }, deviceScaleFactor: 1.25, locale: lang === 'en' ? 'en-GB' : 'es-ES', colorScheme: 'light' });
    const page = await context.newPage();
    await page.addInitScript(engine);
    await page.goto(DESK);
    await page.click('[data-ob=skip]');
    await withVoice(page);
    await page.addStyleTag({ content: '.tipb{display:none!important}' });
    const open = (blocks) => page.evaluate((b) => __kerno.openNote(__kerno.mkNote(b).id), blocks);
    await open([...D[lang].note, '']);
    await page.waitForTimeout(400);
    await page.locator('#blocks > .blk').last().click();
    await page.keyboard.press('Control+d');
    await page.waitForTimeout(2600);
    await page.evaluate(([a, b, l]) => { window.__say(0, a, { final: true, lang: l }); window.__say(1, b, { line: true, lang: l }); }, [D[lang].say, D[lang].next, lang]);
    await page.waitForTimeout(900);
    await page.mouse.move(980, 620);
    await page.screenshot({ path: `assets/dictate-${lang}.png` });
    await page.click('#dic .dc-ok');
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.querySelector('#toast').style.display = 'none'; });
    await open(D[lang].table);
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.click('#aiBtn');
    await page.fill('#kaiq', D[lang].q);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__ai);
    await page.evaluate((p) => window.__ai.ok(JSON.stringify({ table: 1, op: 'sum', from: '', to: '', ...p })), D[lang].plan);
    await page.waitForTimeout(600);
    await page.mouse.move(980, 620);
    await page.screenshot({ path: `assets/ask-${lang}.png` });
    await context.close();
  }
  await devices();
  // social preview: the name, one line and the app behind
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  const { readFileSync } = await import('node:fs');
  const hero = readFileSync('assets/hero-en-light.png').toString('base64'), font = readFileSync('src/fonts/inter-latin.woff2').toString('base64'), logo = readFileSync('assets/logo-light.svg').toString('base64');
  await page.setContent(`<style>@font-face{font-family:I;font-weight:100 900;src:url(data:font/woff2;base64,${font})}body{margin:0;height:640px;overflow:hidden;background:#f6f6f8;font-family:I;color:#1d1d1f;position:relative}div{position:absolute;left:88px;top:196px;width:460px}h1{display:flex;align-items:center;gap:16px;margin:0;font-size:64px;font-weight:600;letter-spacing:-.03em}h1 img{width:60px}p{margin:22px 0 0;font-size:30px;font-weight:500;letter-spacing:-.015em}small{display:block;margin-top:14px;font-size:20px;color:#5c5c61}.s{position:absolute;left:600px;top:76px;width:1000px;border-radius:16px;box-shadow:0 0 0 1px #e2e2e6,0 24px 70px rgba(0,0,0,.14)}</style><div><h1><img src="data:image/svg+xml;base64,${logo}">Kerno</h1><p>You write. Kerno sorts it out.</p><small>Free. No account. No internet.</small></div><img class="s" src="data:image/png;base64,${hero}">`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'assets/social-preview.png' });
  await page.close();
}

if (only === 'devices') await devices();
if (only === 'all' || only === 'gif') {
  const dir = mkdtempSync(join(tmpdir(), 'kerno-gif-'));
  const page = await start('en', { width: 1100, height: 640, scale: 1 });
  let n = 0;
  const frame = async (times = 1) => { const b = join(dir, `${String(n).padStart(4, '0')}.png`); await page.screenshot({ path: b }); n++; for (let i = 1; i < times; i++) { await page.screenshot({ path: join(dir, `${String(n).padStart(4, '0')}.png`) }); n++; } };
  const type = async (text, every = 2) => { for (let i = 0; i < text.length; i += every) { await page.keyboard.type(text.slice(i, i + every)); await frame(); } };
  await frame(6);
  await type('Biology notes'); await page.keyboard.press('Enter'); await frame(3);
  await type('/callout', 1); await page.waitForTimeout(200); await frame(7); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  await type('Mitochondria are the powerhouse of the cell.', 3); await page.keyboard.press('Enter'); await frame(5);
  await type('What do mitochondria produce? :: ATP', 3); await frame(3); await page.keyboard.press('Enter'); await frame(5);
  await type('[] Review chapter 2 on Friday', 2); await frame(3); await page.keyboard.press('Escape'); await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Escape'); await page.waitForTimeout(150); await frame(8);
  await page.click('#blocks .cb'); await page.waitForTimeout(350); await page.mouse.move(900, 600); await frame(8);
  await page.keyboard.press('Control+.'); for (let i = 0; i < 4; i++) await frame(); await page.waitForTimeout(250); await frame(10);
  await page.keyboard.press('Control+.'); for (let i = 0; i < 4; i++) await frame(); await page.waitForTimeout(250);
  await page.keyboard.press('Alt+r'); for (let i = 0; i < 4; i++) await frame(); await page.waitForTimeout(400); await frame(12);
  await page.click('#rv [data-a=note]'); await page.waitForTimeout(400); await page.mouse.move(1050, 620); await frame(12);
  await page.keyboard.press('Space'); await page.waitForTimeout(350); await frame(12);
  await page.keyboard.press('3'); await page.waitForTimeout(400); await frame(18);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12.5', '-i', join(dir, '%04d.png'), '-vf', 'scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', 'assets/demo.gif']);
  rmSync(dir, { recursive: true });
  console.log(`demo.gif: ${n} frames`);
}
await browser.close();
