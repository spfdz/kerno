// What a beta tester found: names never translated, shortcuts that work from anywhere, and the back button going one step at a time.
import { test, expect } from '@playwright/test';
import { start, note, lines, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);
const side = async (page) => { if (!(await page.evaluate(() => document.body.classList.contains('sb-open')))) await page.keyboard.press('Control+.'); await expect(page.locator('body.sb-open')).toHaveCount(1); };

test('with the app in English, what is written in Spanish stays as it is', async ({ page }) => {
  await start(page);
  await side(page);
  await page.evaluate(() => {
    const S = __kerno.S(), n = (t, folder) => __kerno.mkNote(t, { folder });
    S.folders.push('Trabajo', 'Trabajo/Papelera');
    n(['Tabla', '- [ ] Restaurar today', 'Cita :: Progreso'], 'Trabajo'); n(['Estudio', 'Rehacer'], 'Trabajo/Papelera');
    __kerno.openNote(n(['Vaciar', 'x'], '').id);
  });
  const all = async () => (await page.locator('body').innerText()).split('\n').map((x) => x.trim());
  await page.locator('#sb .nm', { hasText: 'All notes' }).click();
  await page.locator('#sb [data-folder=Trabajo]').click();
  await expect(page.locator('#lp .lph')).toContainText('Trabajo');
  await page.evaluate(() => __kerno.openView('tasks'));
  await expect(page.locator('#vw .vtx', { hasText: 'Restaurar' })).toHaveCount(1);
  await expect(page.locator('#vw')).toContainText('Tabla');
  await page.evaluate(() => __kerno.openView('cal'));
  await expect(page.locator('#vw .ce', { hasText: 'Restaurar' }).first()).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Rehacer');
  await expect(page.locator('#pr .t1', { hasText: 'Estudio' })).toHaveCount(1);
  expect((await all()).filter((x) => /^(Restore|Work|Quote|Study|Empty|Table)$/.test(x))).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('the shortcuts work from any place, and close what was on top', async ({ page }) => {
  test.setTimeout(90000);
  await start(page);
  await side(page);
  await note(page, ['Trip', 'Text']);
  const open = () => page.evaluate(() => [['chat', '#cx:not(.out)'], ['templates', '#mdl:not([hidden]) .tg-wrap'], ['help', '#mdl:not([hidden]) .help'], ['settings', '#setp:not([hidden])'], ['search', '#pal:not([hidden])'], ['ai', '#kai']].filter(([, s]) => document.querySelector(s)).map((x) => x[0]));
  const go = { chat: () => page.locator('#sb .nm', { hasText: 'Ask KernoAI' }).click(), templates: () => page.locator('#sb .nm', { hasText: 'Templates' }).click(), settings: () => page.keyboard.press('Control+,'), search: () => page.keyboard.press('Control+k'), ai: () => page.keyboard.press('Control+j') };
  const to = { 'Control+k': 'search', 'Control+,': 'settings', F1: 'help', 'Alt+n': null };
  for (const [from, f] of Object.entries(go)) for (const [key, want] of Object.entries(to)) {
    if (want === from) continue;
    await page.evaluate(() => __kerno.openNote(__kerno.mkNote(['Trip', 'Text']).id));
    await f();
    await expect.poll(open, `${from} opens`).toEqual([from]);
    await page.keyboard.press(key);
    await expect.poll(open, `${from} → ${key}`).toEqual(want ? [want] : []);
    if (want) { await page.keyboard.press('Escape'); await expect.poll(open, `Escape after ${from} → ${key}`).toEqual([]); }
  }
  // a window with something half written is not closed by a shortcut
  await note(page, ['Private', 'Text']);
  await page.evaluate(() => __kerno.lk.protect(__kerno.cur()));
  await expect(page.locator('#mdl input').first()).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.locator('#mdl input').first()).toBeVisible();
  expect(await open()).toEqual([]);
  expect(page.errors).toEqual([]);
});

test('italics and bold with underscores, as in other apps', async ({ page }) => {
  await start(page);
  await note(page, ['Marks', '']);
  await page.locator('#blocks > .blk').nth(1).click();
  await page.keyboard.type('An _italic word_, __bold__ and snake_case_name');
  await page.keyboard.press('Enter');
  await page.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', '- One _two_\n- `a _b_ c` and https://x.com/a_b_c\n- ***both***\n+ plus\n* [ ] star task\n2) two\n#### Small\n___'); document.querySelector('#blocks textarea.ed').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); });
  await page.keyboard.press('Escape');
  expect(await lines(page)).toEqual(['Marks', 'An *italic word*, **bold** and snake_case_name', '- One *two*', '- `a _b_ c` and https://x.com/a_b_c', '- ***both***', '- plus', '- [ ] star task', '2. two', '### Small', '---']);
  await expect(page.locator('#blocks strong em')).toHaveText('both');
  expect(page.errors).toEqual([]);
});

test('on the phone, the back button goes one step at a time in Settings and in the templates', async ({ browser }) => {
  const page = await newWindow(browser, { viewport: { width: 384, height: 740 }, isMobile: true, hasTouch: true, locale: 'en-US' });
  await start(page);
  await page.locator('#pt [data-pt=back]').tap();
  const menu = async (t) => { await page.locator('#vw [data-phm]').first().tap(); await page.locator('#pop button', { hasText: t }).tap(); };
  await menu('Settings');
  await page.locator('#setp .setn button', { hasText: 'Editor' }).tap();
  await expect(page.locator('#setp.m-detail')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('#setp:not([hidden]):not(.m-detail)')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('#setp')).toBeHidden();
  await expect(page.locator('#vw')).toBeVisible();
  await menu('Templates');
  await page.locator('.tpl').first().tap();
  await expect(page.locator('.det-open')).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('.det-open')).toHaveCount(0);
  await expect(page.locator('.tpl').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('#mdl')).toBeHidden();
  expect(page.errors).toEqual([]);
});
