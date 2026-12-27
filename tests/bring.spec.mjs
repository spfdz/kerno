// Bringing notes from other apps: what each one exports ends up as proper Kerno notes, and nothing is made without asking.
import { test, expect } from '@playwright/test';
import { start, closeWindows } from './helper.mjs';
import * as X from './exports.mjs';

test.afterEach(async ({ page }) => { expect(page.errors || []).toEqual([]); await closeWindows(); });

const open = async (page) => { await start(page); await page.evaluate(() => { __kerno.S().settings.tips = { bkdrag: 1, list: 1 }; }); await page.keyboard.press('Control+k'); await page.keyboard.type('bring notes from'); await page.keyboard.press('Enter'); await expect(page.locator('#mdl h2')).toHaveText('Bring notes from another app'); };
const give = async (page, name, buffer) => { const w = page.waitForEvent('filechooser'); await page.click('#brF'); await (await w).setFiles(Array.isArray(name) ? name : { name, mimeType: 'application/octet-stream', buffer }); };
const bring = async (page, k) => { await expect(page.locator('#brG')).toHaveText(`Bring ${k} note${k === 1 ? '' : 's'}`); await page.click('#brG'); await expect(page.locator('#mdl')).toBeHidden(); await expect(page.locator('#toast')).toContainText('brought'); };
/** Every note as text, with its pictures and files by their kind. */
const notes = (page) => page.evaluate(() => Object.fromEntries(Object.values(__kerno.S().notes).filter((n) => n.src).map((n) => [n.blocks[0].text, {
  folder: n.folder, pinned: !!n.pinned, arch: !!n.arch, day: new Date(n.ed).toISOString().slice(0, 10), born: new Date(n.created).toISOString().slice(0, 10), fm: n.fm || '',
  text: n.blocks.slice(1).map((b) => '  '.repeat(b.indent || 0) + b.text.replace(/\((img|aud|file):([\w-]+)\)/g, (m, k, id) => `(${k}${__kerno.S().assets[id]?.d ? '' : ' LOST'})`)),
}])));

test('Notion: pages inside pages, pictures, files, boxes, links and databases', async ({ page }) => {
  await open(page);
  await give(page, 'Export.zip', X.notion());
  await expect(page.locator('.br-s')).toHaveText('They come from Notion.');
  await expect(page.locator('.br-n')).toContainText('1table');
  expect(await notes(page)).toEqual({}); // nothing yet
  await bring(page, 4);
  const N = await notes(page);
  expect(Object.fromEntries(Object.entries(N).map(([k, n]) => [k, n.folder]))).toEqual({ 'Trip to Rome': 'Notion', Hotel: 'Notion/Trip to Rome', Tasks: 'Notion', 'Book museum': 'Notion/Tasks' });
  expect(N['Trip to Rome'].text).toEqual(['We leave on **Friday**. See [[Hotel]] and [[Tasks]].', '> [!tip] Take the passport', '- [x] Buy tickets', '- [ ] Pack', '  - Shoes', '![Colosseum](img)', '![ticket.pdf](file)', '```js\nconst a = "![no](x.png)";\n```', '[Map](https://example.com/map_(rome))']);
  expect(N.Hotel.text).toEqual(['Check in at 3. Back to [[Trip to Rome]]']);
  expect(N.Tasks.text[0].split('\n')).toEqual(['| Name | Status | Notes |', '| --- | --- | --- |', '| [[Book museum]] | Done | Two, please |', '| Find \\| bar | To do | line one<br>line two |']);
  await expect(page.locator('#vw h1')).toHaveText('Notion');
  // again: they are not repeated
  await page.evaluate(() => document.querySelector('#toast').classList.remove('on'));
  await page.keyboard.press('Control+k');
  await page.keyboard.type('bring notes from');
  await page.keyboard.press('Enter');
  await give(page, 'Export.zip', X.notion());
  await expect(page.locator('#brG')).toBeDisabled();
  await expect(page.locator('#brB')).toContainText('4 notes were already brought');
});

test('Google Keep: lists, labels, pinned, archived, the photo, and not what was in its trash; and undo', async ({ page }) => {
  await open(page);
  await give(page, 'takeout.zip', X.keep());
  await expect(page.locator('.br-s')).toHaveText('They come from Google Keep.');
  await expect(page.locator('#brB')).toContainText('1 was in the Google Keep trash');
  await bring(page, 2);
  const N = await notes(page);
  expect(N.Shopping).toEqual({ folder: 'Google Keep', pinned: true, arch: false, day: '2024-03-05', born: '2024-03-01', fm: '', text: ['#at-home', '- [x] Milk', '- [ ] Bread'] });
  expect(N['Wifi of the flat']).toMatchObject({ arch: true, text: ['clave: 1234', '[A page](https://example.com/a)', '![](img)'] });
  await page.click('#toast button');
  expect(await notes(page)).toEqual({});
  expect(await page.evaluate(() => __kerno.S().folders)).not.toContain('Google Keep');
  await expect(page.locator('#sb')).not.toContainText('Shopping');
});

test('Evernote: the notebook, dates, tags, tick boxes, tables, and the photo where it was', async ({ page }) => {
  await open(page);
  await give(page, 'My notebook.enex', X.enex());
  await bring(page, 2);
  const N = await notes(page);
  expect(N['Recipe & notes']).toEqual({ folder: 'Evernote/My notebook', pinned: false, arch: false, day: '2022-06-11', born: '2022-05-10', fm: '', text: ['#cooking #to-try', '# Steps', 'Heat the **oven** & wait', '- Flour', '- Eggs', '![](img)', 'After the photo', '- [x] Buy flour', '- [ ] Clean up', '| A | B |\n| --- | --- |\n| 1 | 2 |', 'https://example.com/recipe'] });
  expect(N.Second.text).toEqual(['Just a line']);
});

test('Joplin: notebooks inside notebooks, tasks, tags and links between notes', async ({ page }) => {
  await open(page);
  await give(page, 'all.jex', X.jex());
  await expect(page.locator('.br-s')).toHaveText('They come from Joplin.');
  await bring(page, 2);
  const N = await notes(page);
  expect(N.Meeting).toMatchObject({ folder: 'Joplin/Work/Clients', day: '2024-02-02', text: ['#urgent', 'See [[Call Ana]] and', '![](img)'] });
  expect(N['Call Ana']).toMatchObject({ folder: 'Joplin/Work', text: ['- [ ] Call Ana'] });
});

test('Word and Obsidian: headings, lists, links; a title that is not the name of the file still links', async ({ page }) => {
  await open(page);
  await give(page, 'report.docx', X.docx());
  await bring(page, 1);
  expect((await notes(page))['Report of May'].text).toEqual(['All **good** and [a link](https://example.com)', '## Next', '1. one', '2. two', '  - dot', '| X | Y |\n| --- | --- |\n| 1 | 2 |', '![](img)']);
  await expect(page.locator('#blocks h1')).toHaveText('Report of May'); // one alone opens
  await page.keyboard.press('Control+k');
  await page.keyboard.type('bring notes from');
  await page.keyboard.press('Enter');
  await give(page, 'Vault.zip', X.vault());
  await expect(page.locator('.br-s')).toHaveText('They come from Obsidian.');
  await page.locator('.br-t').click(); // without a folder around them
  await bring(page, 3);
  const N = await notes(page);
  expect(N['My day']).toMatchObject({ folder: '', born: '2024-01-02', text: ['Saw [[Ana]] and [[Big ideas]].', '![](img)', '`![[no.png]]`'] });
  expect(N['My day'].fm).toContain('tags: [diary, me]');
  expect(N.Ana.folder).toBe('People');
});

test('what cannot be read says so, and one file of text goes straight in', async ({ page }) => {
  await open(page);
  await give(page, 'broken.zip', Buffer.from('PK not really a zip'));
  await expect(page.locator('.br-e')).toContainText('damaged or incomplete');
  await give(page, 'photos.zip', X.zip([['a.png', X.PNG]]));
  await expect(page.locator('.br-e')).toContainText('I found no notes');
  for (const t of ['Google Keep', 'Evernote', 'Other']) { await page.getByRole('tab', { name: t }).click(); await expect(page.locator('.br-h li').first()).toBeVisible(); }
  await page.keyboard.press('Escape');
  await expect(page.locator('#mdl')).toBeHidden();
  await page.setInputFiles('#mdIn', { name: 'One.md', mimeType: 'text/markdown', buffer: Buffer.from('# One\n\ntext') });
  await expect(page.locator('#blocks h1')).toHaveText('One');
});

test('dropped anywhere on Kerno, it opens by itself', async ({ page }) => {
  await start(page);
  await page.evaluate((b) => {
    const dt = new DataTransfer(), u = Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
    dt.items.add(new File([u], 'takeout.zip', { type: 'application/zip' }));
    document.querySelector('#blocks').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
  }, X.keep().toString('base64'));
  await expect(page.locator('.br-s')).toHaveText('They come from Google Keep.');
});
