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
    chart: '```chart\ntype: column\ntitle: Sign-ups per week\n| Week | People |\n| --- | --- |\n| W1 | 18 |\n| W2 | 34 |\n| W3 | 52 |\n| W4 | 71 |\n| W5 | 96 |\n```', tags: '#work #launch', search: 'product launch',
    study: ['Biology · Unit 3', 'What do mitochondria produce? :: ATP, the energy of the cell', 'Where is RNA made? :: In the nucleus', 'The membrane is a bilayer of {{phospholipids}}'],
    home: (d) => [['Website', `- [ ] Send the proposal ${d(-1)}`, `Team meeting ${d(0)} at 10:00`, `- [ ] Check the home page texts ${d(0)}`, `- [ ] Publish the final version ${d(3)}`, '- [ ] Ask the studio for the photos', 'Idea: tell the story of the company in three screens'], ['Home', `- [ ] Pay the rent 650 € ${d(1)}`, `Dinner with Marta ${d(1)} at 21:00`, '- [ ] Buy coffee', `Dentist ${d(6)} at 18:30`]],
  },
  es: {
    folders: ['Personal', 'Trabajo', 'Universidad'], note: 'Plan de lanzamiento', slash: 'Repaso semanal',
    text: 'Este trimestre abrimos la beta a las primeras cien personas. La fecha es fija, así que se mueve el alcance: primero lo de todos los días, después lo demás.',
    table: '| Tarea | Responsable | Estado | Fecha | Hecho |\n| --- | --- | --- | --- | --- |\n| Diseñar la portada | Ana | Hecho | 08/01/2027 | ✓ |\n| Probar en Windows 11 | Marcos | En curso | 18/01/2027 |  |\n| Traducir la guía | Lucía | Pendiente | 22/01/2027 |  |',
    chart: '```chart\ntipo: columnas\ntítulo: Altas por semana\n| Semana | Personas |\n| --- | --- |\n| S1 | 18 |\n| S2 | 34 |\n| S3 | 52 |\n| S4 | 71 |\n| S5 | 96 |\n```', tags: '#trabajo #lanzamiento', search: 'plan de lanzamiento',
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
const calm = async (page) => { await page.evaluate(() => { document.activeElement.blur(); document.querySelector('#toast')?.classList.remove('on'); document.querySelector('#tipB')?.remove(); }); await page.mouse.move(700, 790); await page.waitForTimeout(700); };

if (only === 'all' || only === 'stills') {
  for (const lang of ['en', 'es']) {
    for (const dark of [false, true]) {
      const page = await start(lang, { dark });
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
    // templates: the preview, with its sample data
    for (const [file, k] of [['finances', 0], ['project', 1]]) {
      page = await start(lang);
      await page.keyboard.press('Control+.');
      await page.waitForTimeout(400);
      await page.click('#sb [data-nav=tpl]');
      await page.locator('.tpl').nth(k).click();
      await calm(page);
      await page.screenshot({ path: `assets/template-${file}-${lang}.png` });
      await page.context().close();
    }
  }
  // social preview: the name, one line and the app behind
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  const { readFileSync } = await import('node:fs');
  const hero = readFileSync('assets/hero-en-light.png').toString('base64'), font = readFileSync('src/fonts/inter-latin.woff2').toString('base64'), logo = readFileSync('assets/logo-light.svg').toString('base64');
  await page.setContent(`<style>@font-face{font-family:I;font-weight:100 900;src:url(data:font/woff2;base64,${font})}body{margin:0;height:640px;overflow:hidden;background:#f6f6f8;font-family:I;color:#1d1d1f;position:relative}div{position:absolute;left:88px;top:196px;width:460px}h1{display:flex;align-items:center;gap:16px;margin:0;font-size:64px;font-weight:600;letter-spacing:-.03em}h1 img{width:60px}p{margin:22px 0 0;font-size:30px;font-weight:500;letter-spacing:-.015em}small{display:block;margin-top:14px;font-size:20px;color:#5c5c61}.s{position:absolute;left:600px;top:76px;width:1000px;border-radius:16px;box-shadow:0 0 0 1px #e2e2e6,0 24px 70px rgba(0,0,0,.14)}</style><div><h1><img src="data:image/svg+xml;base64,${logo}">Kerno</h1><p>Notes that help you remember.</p><small>Fast · Private · Works offline</small></div><img class="s" src="data:image/png;base64,${hero}">`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'assets/social-preview.png' });
  await page.close();
}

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
