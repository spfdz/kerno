// Dictation: what is said appears where the cursor is, sentence by sentence, and nothing is lost.
import { test, expect } from '@playwright/test';
import { start, note, lines, withVoice } from './helper.mjs';

test.beforeEach(async ({ page }) => { await start(page); await withVoice(page); });
test.afterEach(async ({ page }) => expect(page.errors).toEqual([]));

const say = (page, ...a) => page.evaluate((a) => window.__say(...a), a);
const begin = async (page, i) => {
  await page.locator('#blocks > .blk').nth(i).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Control+d');
  await expect(page.locator('#dic')).toBeVisible();
};

test('the text grows live, and a cut sentence is joined again', async ({ page }) => {
  await note(page, ['Meeting', 'Hello everyone', 'The end']);
  await begin(page, 1);
  expect(await page.evaluate(() => window.__dict.before)).toBe('Hello everyone');
  await say(page, 0, 'and welcome');
  expect((await lines(page))[1]).toBe('Hello everyone and welcome');
  await say(page, 0, 'and welcome to the meeting.', { final: true });
  // a draft in lower case is not enough to take the full stop away
  await say(page, 1, 'about the', { join: true });
  expect((await lines(page))[1]).toBe('Hello everyone and welcome to the meeting. about the');
  await say(page, 1, 'about the budget.', { final: true, join: true });
  expect((await lines(page))[1]).toBe('Hello everyone and welcome to the meeting about the budget.');
  await say(page, 2, 'Marta has the figures.', { final: true, line: true });
  expect(await lines(page)).toEqual(['Meeting', 'Hello everyone and welcome to the meeting about the budget.', 'Marta has the figures.', 'The end']);
  await page.click('#dic .dc-ok');
  await expect(page.locator('#dic')).toBeHidden();
});

test('some words give an order instead of being written', async ({ page }) => {
  await note(page, ['Plan', 'First']);
  await begin(page, 1);
  await say(page, 0, 'thing. New task, call Luis. New line. A new line of clothes.', { final: true });
  expect(await lines(page)).toEqual(['Plan', 'First thing.', '- [ ] Call Luis', '- [ ] A new line of clothes.']);
});

test('it can be thrown away and brought back', async ({ page }) => {
  await note(page, ['Diary', 'Monday.']);
  await begin(page, 1);
  await say(page, 0, 'It rained all day.', { final: true });
  await page.click('#dic .dc-x');
  expect(await lines(page)).toEqual(['Diary', 'Monday.']);
  await page.click('#toast button');
  expect(await lines(page)).toEqual(['Diary', 'Monday. It rained all day.']);
});

test('if the engine fails, the recording stays in the note', async ({ page }) => {
  await note(page, ['Class', 'One']);
  await begin(page, 1);
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__dictFails = true; });
  await page.click('#dic .dc-ok');
  await expect(page.locator('#toast')).toContainText('The audio is saved in the note');
  expect((await lines(page)).some((l) => l.includes('(aud:'))).toBe(true);
});

test('without the voice model it offers the two sizes', async ({ page }) => {
  await page.evaluate(() => { window.__voice = false; });
  await page.click('#micBtn');
  await expect(page.locator('.dc-ch button')).toHaveCount(2);
  await expect(page.locator('.dc-ch button[aria-checked=true]')).toContainText('574 MB');
});

test('in Home, each thing that is said lands on its own day', async ({ page }) => {
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Control+Period');
  await page.waitForTimeout(350);
  await page.click('#sb [data-nav=today]');
  const inbox = () => page.evaluate(() => Object.values(__kerno.S().notes).find((n) => n.inbox)?.blocks.map((b) => b.text) ?? null);
  await page.click('.qa-m');
  await expect(page.locator('#dic')).toBeVisible();
  await expect(page.locator('#vw')).toBeVisible();
  await say(page, 0, 'remind me to call Ana tomorrow');
  await expect(page.locator('.qa-w')).toContainText('Tomorrow');
  await say(page, 0, 'Remind me to call Ana tomorrow. Buy bread.', { final: true });
  expect(await inbox()).toBeNull();
  // a pause: what was said is kept and the next thing starts
  await say(page, 1, 'Dentist on Thursday at five.', { final: true, line: true });
  expect((await inbox()).length).toBe(3);
  await expect(page.locator('#vw .vi', { hasText: 'Call Ana' })).toBeVisible();
  await expect(page.locator('.qa-f')).toHaveValue(/Dentist on Thursday at five/);
  await expect(page.locator('.qa-m')).toHaveClass(/rec/);
  await page.click('#dic .dc-ok');
  await expect(page.locator('#dic')).toBeHidden();
  const today = await page.evaluate(() => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
  await expect.poll(inbox).toEqual(['To do', '- [ ] Call Ana tomorrow', `- [ ] Buy bread on ${today}`, '- Dentist on Thursday at five']);
  // «scratch that» takes back the last one, and the cross everything that was said this time
  await page.click('.qa-m');
  await expect(page.locator('#dic')).toBeVisible();
  await say(page, 0, 'Water the plants. New line. Scratch that.', { final: true });
  expect(await inbox()).toHaveLength(4);
  await say(page, 1, 'Paint the door. New task. Sell the bike.', { final: true });
  expect(await inbox()).toHaveLength(5);
  await page.click('#dic .dc-x');
  await expect(page.locator('#dic')).toBeHidden();
  expect(await inbox()).toHaveLength(4);
  await expect(page.locator('.qa-f')).toHaveValue('');
  // with a moment of silence it goes to its day by itself, and it is still listening
  await page.click('.qa-m');
  await expect(page.locator('#dic')).toBeVisible();
  await say(page, 0, 'Lunch with Luis on Sunday at two.', { final: true });
  expect(await inbox()).toHaveLength(4);
  await expect.poll(async () => (await inbox()).length, { timeout: 6000 }).toBe(5);
  await expect(page.locator('.qa-f')).toHaveValue('');
  await expect(page.locator('#dic')).toBeVisible();
  await page.click('#dic .dc-ok');
});
