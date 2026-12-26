// Dates written in a note: the order of day and month depends on the region, and a sentence about when is a date.
import { test, expect } from '@playwright/test';
import { DESK, engine, note, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);

const NOW = new Date('2027-01-12T09:41:00');
async function open(browser, locale) {
  const page = await newWindow(browser, { locale, timezoneId: 'Europe/Madrid', viewport: { width: 1200, height: 820 } });
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
  return page;
}
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('#blocks > .blk')].slice(1).map((e) => e.querySelector('.kc')?.innerText.trim() || ''));

for (const [locale, first, second] of [['en-GB', 'Today', 'Fri 5 Mar'], ['en-US', 'Wed, Dec 1', 'Mon, May 3'], ['es-ES', 'Hoy', 'vie, 5 mar']]) {
  test(`12/01 and 05/03 in ${locale}`, async ({ browser }) => {
    const page = await open(browser, locale);
    await note(page, ['Dates', '- [ ] One 12/01/2027', '- [ ] Two 05/03/2027', '- [ ] Three 13/01/2027', '- [ ] Four 2027-01-15']);
    const c = await chips(page);
    expect(c[0]).toBe(first);
    expect(c[1]).toBe(second);
    expect(c[2]).toMatch(/Tomorrow|Mañana/);
    expect(c[3]).toMatch(/15/);
    // the same date in a table is the same day
    await note(page, ['Table', '| Task | Date |\n| --- | --- |\n| One | 05/03/2027 |']);
    await expect(page.locator('#blocks .tdt')).toContainText(locale === 'en-US' ? 'May' : /mar/i);
    await page.context().close();
  });
}

test('a sentence about when is a date, and a definition is still a definition', async ({ browser }) => {
  const page = await open(browser, 'en-GB');
  await note(page, ['Launch', 'The launch is on Friday.', 'The launch moves to Friday.', 'We present the demo on Friday.', 'The deadline is Friday.', 'Mitosis is the division of the cell nucleus.', 'Monday was a disaster.']);
  expect(await chips(page)).toEqual(['Fri 15 Jan', 'Fri 15 Jan', 'Fri 15 Jan', 'Fri 15 Jan', '+ card', '']);
  await page.context().close();
  const es = await open(browser, 'es-ES');
  await note(es, ['Estreno', 'El estreno es el viernes.', 'La reunión se pasa al viernes.', 'La mitosis es la división del núcleo.', 'El lunes fue un desastre.']);
  expect(await chips(es)).toEqual(['vie, 15 ene', 'vie, 15 ene', '+ tarjeta', '']);
  await es.context().close();
});

test('a donut says its total above and its largest part inside', async ({ browser }) => {
  const page = await open(browser, 'en-GB');
  await note(page, ['Money', '```chart\ntype: donut\ntitle: Where it goes\n| Item | Amount |\n| --- | --- |\n| Housing and everything it takes | 12,750.40 € |\n| Food | 1,122.79 € |\n```']);
  await expect(page.locator('.ch-n')).toContainText('13,873 €');
  await expect(page.locator('.ch-dc')).toContainText('92%');
  const fits = await page.evaluate(() => { const g = document.querySelector('.ch-dg').getBoundingClientRect(); return [...document.querySelectorAll('.ch-dc>*')].every((e) => e.getBoundingClientRect().width < g.width * 0.62); });
  expect(fits).toBe(true);
  await page.context().close();
});
