// Markdown: what leaves Kerno comes back the same, and files from other apps are read well.
import { test, expect } from '@playwright/test';
import { start, lines } from './helper.mjs';

test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

test('a note written to a file and read again is the same note', async ({ page }) => {
  await start(page);
  const note = [
    { text: 'A paragraph\nwith a second line\nand a third' },
    { text: '- [ ] A task about the <details> and <summary> tags' },
    { text: '<details> is how HTML folds things' },
    { text: 'Folded', toggle: true },
    { text: 'Inside', indent: 1 },
    { text: '- A point\nin two lines', indent: 1 },
    { text: '## Folded again', indent: 2, toggle: true },
    { text: 'Two levels in\nwith two lines', indent: 3 },
    { text: '```python\ndef a():\n    return 1\n\n\ndef b():\n    return 2\n```', indent: 3 },
    { text: '- Back outside' },
    { text: 'Under the point', indent: 1 },
    { text: '> A quote\nin two lines' },
    { text: '> [!tip] A tip\nin two lines' },
    { text: '| A | B |\n| --- | --- |\n| 1 | a \\| b |' },
    { text: '$$\nx^2 + 1\n$$' },
  ].map((b) => ({ indent: 0, toggle: false, ...b }));
  const back = await page.evaluate((L) => {
    const file = __kerno.md.toFile(__kerno.mkNote(['Title', ...L]));
    const r = __kerno.md.toBlocks(file);
    return { title: r.title, body: r.body.map((b) => ({ indent: b.indent, toggle: !!b.toggle, text: b.text })) };
  }, note);
  expect(back.title).toBe('Title');
  expect(back.body).toEqual(note);
});

test('a file with Windows line endings and properties opens clean', async ({ page }) => {
  await start(page);
  const md = ['---', 'tags: [a, b]', '---', '# From another app', '', 'First', '', '- [x] Done', '<details><summary>More</summary>', '', 'Hidden', '</details>'].join('\r\n');
  await page.setInputFiles('#mdIn', { name: 'Other.md', mimeType: 'text/markdown', buffer: Buffer.from(md) });
  await page.evaluate(() => __kerno.openNote(Object.values(__kerno.S().notes).find((n) => n.blocks[0].text === 'From another app').id));
  expect(await lines(page)).toEqual(['From another app', 'First', '- [x] Done', 'More', 'Hidden']);
  expect(await page.evaluate(() => __kerno.S().notes[__kerno.cur()].blocks.map((b) => b.indent || 0))).toEqual([0, 0, 0, 0, 1]);
});

test('properties written by other apps are kept, and their tags count', async ({ page }) => {
  await start(page);
  const props = ['tags: [work, client/acme]', 'aliases:', '  - The plan', 'url: https://kerno.app/a', 'due: 2027-01-20'];
  await page.setInputFiles('#mdIn', { name: 'Plan.md', mimeType: 'text/markdown', buffer: Buffer.from(['---', ...props, '---', '# Plan', '', 'With #ideas'].join('\n')) });
  const file = await page.evaluate(() => {
    const n = Object.values(__kerno.S().notes).find((x) => x.blocks[0].text === 'Plan');
    __kerno.openNote(n.id);
    return __kerno.md.toFile(n);
  });
  expect(file.split('\n').slice(0, 6)).toEqual(['---', ...props]);
  expect(file).toContain('\nkerno: ');
  expect(await lines(page)).toEqual(['Plan', 'With #ideas']);
  // and they are read again the same way
  const back = await page.evaluate((f) => __kerno.md.toBlocks(f), file);
  expect(back.fm).toBe(props.join('\n'));
  await page.keyboard.press('Control+k');
  await page.keyboard.type('#client');
  await expect(page.locator('#pal')).toContainText('client/acme');
  // two dividers with text between them are not properties
  const two = await page.evaluate(() => __kerno.md.toBlocks('---\nJust some text here\n---\nMore'));
  expect(two.body.map((b) => b.text)).toEqual(['---', 'Just some text here', '---', 'More']);
});
