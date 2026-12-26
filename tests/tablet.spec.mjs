// Kerno on a tablet: a rail on the left, the list and the note side by side, and menus next to what is touched.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(closeWindows);
async function tablet(browser, w, h) {
  const page = await newWindow(browser, { viewport: { width: w, height: h }, screen: { width: w, height: h }, hasTouch: true, isMobile: true, locale: 'es-ES' });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.tap('[data-ob=skip]');
  await page.evaluate(() => {
    const S = __kerno.S(), mk = (L, o) => __kerno.mkNote(L, o);
    S.folders.push('Estudios');
    mk(['Biología', 'La célula es la unidad básica', 'Ver [[Compra]]'], { folder: 'Estudios' });
    mk(['Compra', '- [ ] Pan', '- [ ] Llamar a Ana mañana']);
    mk(['Gastos', '```chart\ntype: bars\ntitle: Gastos\n| Cosa | Valor |\n| --- | --- |\n| Luz | 40 |\n| Agua | 25 |\n```']);
    S.settings.tips = { list: 1, review: 1, sidebar: 1, slash: 1 };
    __kerno.save();
  });
  await page.keyboard.press('Escape');
  await page.tap('#pb [data-pb=home]');
  await page.waitForTimeout(300);
  return page;
}
const box = (page, s) => page.locator(s).first().boundingBox();
const near = (a, b, t = 2) => expect(Math.abs(a - b)).toBeLessThanOrEqual(t);

for (const [name, w, h] of [['upright', 820, 1180], ['on its side', 1180, 820]]) {
  test(`${name}: the list and the note are seen together, and the list can be put away`, async ({ browser }) => {
    const page = await tablet(browser, w, h);
    const rail = await box(page, '#pb');
    expect(rail.x).toBe(0);
    near(rail.height, h);
    expect(rail.width).toBeLessThan(100);
    near((await box(page, '#vw')).x, rail.width);
    await page.tap('#pb [data-pb=notes]');
    await page.waitForTimeout(350);
    // al entrar en Notas hay una abierta, no una página en blanco
    await expect(page.locator('#blocks .t-title .c')).not.toHaveText('');
    await page.locator('#lp .pch', { hasText: 'Todas' }).tap();
    await page.locator('#lp .li', { hasText: 'Biología' }).tap();
    await page.waitForTimeout(350);
    const list = await box(page, '#lp'), main = await box(page, '#main');
    near(list.x, rail.width);
    near(main.x, list.x + list.width);
    near(main.x + main.width, w);
    expect(main.width).toBeGreaterThan(400);
    await expect(page.locator('#lp .li.on')).toContainText('Biología');
    await expect(page.locator('#blocks')).toContainText('unidad básica');
    // abrir otra desde la lista no llena de pasos el volver atrás
    await page.locator('#lp .li', { hasText: 'Compra' }).tap();
    await expect(page.locator('#pt [data-pt=back]')).toBeHidden();
    // pero al seguir un enlace sí se puede volver
    await page.locator('#lp .pch', { hasText: 'Todas' }).tap();
    await page.locator('#lp .li', { hasText: 'Biología' }).tap();
    await page.locator('#blocks .wl').tap();
    await expect(page.locator('#blocks .t-title')).toContainText('Compra');
    await page.tap('#pt [data-pt=back]');
    await expect(page.locator('#blocks .t-title')).toContainText('Biología');
    await page.tap('#pt [data-pt=list]');
    await page.waitForTimeout(400);
    near((await box(page, '#main')).x, rail.width);
    await expect(page.locator('#lp')).toBeHidden();
    await page.tap('#pt [data-pt=list]');
    await expect(page.locator('#lp')).toBeVisible();
    expect(page.errors).toEqual([]);
  });
}

test('menus open by what is touched, windows in the middle, and nothing goes off the screen', async ({ browser }) => {
  const page = await tablet(browser, 820, 1180);
  await page.tap('#pb [data-pb=notes]');
  await page.locator('#lp .li', { hasText: 'Gastos' }).tap();
  await page.waitForTimeout(300);
  await page.tap('#pt [data-pt=more]');
  const pop = await box(page, '#pop'), more = await box(page, '#pt [data-pt=more]');
  expect(pop.width).toBeLessThan(360);
  expect(pop.y).toBeLessThan(more.y + more.height + 30);
  expect(pop.x + pop.width).toBeLessThanOrEqual(820);
  await page.touchscreen.tap(420, 1100);
  await expect(page.locator('#pop')).toBeHidden();
  // de pie, el gráfico se cambia en una hoja bajo la nota y se sigue viendo
  await page.waitForTimeout(300);
  await page.locator('#blocks .chart').tap();
  await page.waitForTimeout(500);
  const chart = await box(page, '#blocks .chart'), sheet = await box(page, '#chs'), list = await box(page, '#lp');
  expect(chart.y + 80).toBeLessThan(sheet.y);
  near(sheet.x, list.x + list.width);
  await page.locator('#chs .btn.pri').tap();
  await page.waitForTimeout(300);
  await page.tap('#pt [data-pt=more]');
  await page.locator('#pop button', { hasText: 'Compartir' }).tap();
  const dlg = await box(page, '#mdl .mdl');
  expect(dlg.width).toBeLessThan(640);
  near(dlg.x + dlg.width / 2, 410, 4);
  for (const s of ['#pb', '#lp', '#main']) { const b = await box(page, s); expect(b.x + b.width).toBeLessThanOrEqual(821); }
  expect(page.errors).toEqual([]);
});

test('turning it to a narrow window becomes the phone, and back', async ({ browser }) => {
  const page = await tablet(browser, 820, 1180);
  await page.tap('#pb [data-pb=notes]');
  await page.locator('#lp .pch', { hasText: 'Todas' }).tap();
    await page.locator('#lp .li', { hasText: 'Biología' }).tap();
  await page.setViewportSize({ width: 390, height: 1180 });
  await expect(page.locator('body')).not.toHaveClass(/\btab\b/);
  await expect(page.locator('#lp')).toBeHidden();
  await page.waitForTimeout(500);
  near((await box(page, '#main')).x, 0);
  await expect(page.locator('#blocks')).toContainText('unidad básica');
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(page.locator('body')).toHaveClass(/\btab\b/);
  await expect(page.locator('#lp')).toBeVisible();
  expect(page.errors).toEqual([]);
});

test('the list that is put away does not take the taps of Home', async ({ browser }) => {
  const page = await tablet(browser, 1180, 820);
  await page.tap('#pb [data-pb=notes]');
  await page.waitForTimeout(350);
  await page.tap('#pb [data-pb=home]');
  await page.waitForTimeout(400);
  await page.tap('[data-vt=cal]', { timeout: 3000 });
  await expect(page.locator('[data-vt=cal]')).toHaveAttribute('aria-selected', 'true');
  expect(page.errors).toEqual([]);
});
