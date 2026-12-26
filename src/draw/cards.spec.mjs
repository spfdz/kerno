// from tests/practice.spec.mjs
test('a notebook has its own cards, also from the handwriting', async ({ page }) => {
  await page.evaluate(() => { window.__ocr = async () => [{ t: 'Four phases', s: 98, b: [[100, 100, 300, 50]] }]; const n = __kerno.mkNote(['Mitosis', { text: '', pg: { p: 'lines' } }]); n.nb = { c: 'blue', p: 'lines', f: 'v' }; __kerno.openNote(n.id); });
  await page.mouse.move(420, 250); await page.mouse.down(); for (let i = 0; i < 30; i++) await page.mouse.move(420 + i * 5, 250 + 8 * Math.sin(i / 2)); await page.mouse.up();
  await page.keyboard.press('Control+a');
  await page.click('#dw [data-dw=tocard]');
  await expect(page.locator('#nca')).toHaveValue('Four phases');
  await page.fill('#ncq', 'How many phases?');
  await page.keyboard.press('Enter');
  await expect(page.locator('.nb-cl > div')).toHaveCount(1);
  await page.click('.nbk-m [data-cr]');
  await expect(page.locator('#rv')).toContainText('How many phases?');
  const b = await page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.nb).blocks.map((b) => [b.text.replace(/img:\w+/, 'x'), !!b.pg]));
  expect(b).toEqual([['Mitosis', false], ['![](x)', true], ['How many phases? :: Four phases', false]]);
  // writing on it again does not lose them
  await page.evaluate(() => __kerno.openNote(Object.values(__kerno.S().notes).find((n) => n.nb).id));
  await page.mouse.move(420, 350); await page.mouse.down(); for (let i = 0; i < 20; i++) await page.mouse.move(420 + i * 5, 350); await page.mouse.up();
  await page.keyboard.press('Escape');
  await expect(page.locator('#dw')).toBeHidden();
  expect(await page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.nb).blocks.at(-1).text)).toBe('How many phases? :: Four phases');
});
