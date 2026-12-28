// The sums and formulas of KernoAI: models write them for a paper, with dollar signs, and here they are read as a person writes them.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows, lines } from './helper.mjs';

let page;
test.beforeEach(async ({ browser }) => {
  page = await newWindow(browser, { locale: 'en-GB', viewport: { width: 1280, height: 800 } });
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(DESK);
  await page.click('[data-ob=skip]');
});
test.afterEach(async () => { expect(page.errors).toEqual([]); await closeWindows(); });
const fix = (t, plain = true, live = false) => page.evaluate(([t, p, l]) => __kernoKnow.mthFix(t, p, l), [t, plain, live]);

test('simple sums become text, and money, code and paths stay as they are', async () => {
  for (const [a, b] of [
    ['Si $ x + 3 = 8 $, entonces $ x = 5 $.', 'Si x + 3 = 8, entonces x = 5.'],
    ['**$x = 5$**', '**x = 5**'],
    ['\\( x+3=8 \\) y \\[ x = 8 - 3 = 5 \\]', 'x + 3 = 8 y x = 8 - 3 = 5'],
    ['Restamos 3:\n\n$$\nx = 8 - 3\n$$\n\nListo', 'Restamos 3:\n\nx = 8 - 3\n\nListo'],
    ['$x^2 + y^2 = z^2$ y $\\sqrt{16} = 4$ y $H_2O$', 'x² + y² = z² y √16 = 4 y H₂O'],
    ['$\\frac{10}{2} = 5$, $3 \\times 4 = 12$, $90^\\circ$', '10/2 = 5, 3 × 4 = 12, 90°'],
    ['$$\\begin{aligned} x+3 &= 8 \\\\ x &= 5 \\end{aligned}$$', '\nx + 3 = 8\nx = 5\n'],
    ['La respuesta es \\boxed{5}', 'La respuesta es 5'],
    ['- $2x = 10$\n- $x = 5$', '- 2x = 10\n- x = 5'],
    ...['Cuesta $5 y luego $10, en total $15.', 'Vale 5 $ y 10 $ más.', 'US$ 20 + US$ 30', 'El precio está en $', 'precio $5-$10', 'gana $1,200 al mes + $300', '`$ x $` y ```\n$a = $b\n```', 'Usa $HOME y $PATH', 'en C:\\times'].map((t) => [t, t]),
  ]) expect(await fix(a), a).toBe(b);
  // what does not fit in a line is drawn
  expect(await fix('$\\frac{x+1}{y^2}$')).toBe('$\\frac{x+1}{y^2}$');
  // in a note they are formulas of Kerno, and the ones the person had are not touched
  expect(await fix('$ x^2 $ y $E=mc^2$', false)).toBe('$x^2$ y $E=mc^2$');
});

test('while it is being written there is never a dollar sign on its own', async () => {
  const t = 'Restamos 3: $ x + 3 - 3 = 8 - 3 $ y queda:\n\n$$\nx = 5\n$$\n\nEs \\( 5 \\).';
  const seen = await page.evaluate((t) => [...t].map((_, i) => __kernoKnow.mthFix(t.slice(0, i + 1), true, true)), t);
  expect(seen.filter((x) => /[$]/.test(x))).toEqual([]);
  expect(seen.at(-1)).toBe('Restamos 3: x + 3 - 3 = 8 - 3 y queda:\n\nx = 5\n\nEs 5.');
});

test('in the chat, in its list, when copying and in the note it goes to', async () => {
  await page.keyboard.press('Control+k');
  await page.keyboard.type('>KernoAI chat');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.fill('.cx textarea', 'If x plus 3 equals 8, how much is it?');
  await page.click('.cx-go');
  await page.waitForFunction(() => window.__ai);
  const A = 'We have $ x + 3 = 8 $.\n\n$$\nx = 8 - 3\n$$\n\nSo **$ x = 5 $**, and $$\\frac{x+1}{y^2}$$ is another.';
  await page.evaluate((t) => { for (const c of t.match(/[^]{1,3}/g)) window.__ai.tok(c); }, A);
  await page.waitForTimeout(900);
  await expect(page.locator('.cx-m.a').last()).not.toContainText('$');
  await page.evaluate((t) => { const x = window.__ai; window.__ai = null; x.ok(t); }, A);
  await expect(page.locator('.cx-put')).toBeVisible();
  const x = page.locator('.cx-m.a .cx-x').last();
  await expect(x).toContainText('We have x + 3 = 8.');
  await expect(x).not.toContainText('$');
  await expect(x.locator('math mfrac')).toHaveCount(1);
  await expect(page.locator('.cxl-b small').first()).toContainText('We have x + 3 = 8. x = 8 - 3 So x = 5, and (x+1)/(y²) is another.');
  await page.click('.cx-put');
  await page.locator('.cx-r').first().click();
  await page.waitForTimeout(500);
  const T = await page.evaluate(() => Object.values(__kerno.S().notes).flatMap((n) => [...n.blocks.map((b) => b.text), ...(n.prop || n.ed || []).flatMap?.((p) => p.b?.map((b) => b.text)) || []]).join('\n'));
  expect(T).not.toMatch(/\$ x/);
});
