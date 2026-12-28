// No words come out of their box: every page of Settings, on small phones and with large letters too, in both languages.
import { test, expect } from '@playwright/test';
import { DESK, engine, newWindow, closeWindows } from './helper.mjs';

test.afterEach(async () => closeWindows());
const UA = 'Mozilla/5.0 (Linux; Android 16; SM-S901B) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36';

/** What sticks out: each piece of text, against the button and the card that hold it, and against the window. */
export const sticking = (page, root) => page.evaluate((root) => {
  const out = [], T = document.createTreeWalker(document.querySelector(root), NodeFilter.SHOW_TEXT);
  for (let n; (n = T.nextNode());) {
    const p = n.parentElement;
    if (!n.data.trim() || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || p.closest('[hidden],.sr,option,pre')) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const L = [...r.getClientRects()].filter((c) => c.width > 1);
    if (!L.length) continue;
    const x0 = Math.min(...L.map((c) => c.left)), x1 = Math.max(...L.map((c) => c.right));
    for (const q of ['.btn,button,.dk-tag,kbd', '.sgrp,.dk-card', root]) {
      const b = p.closest(q)?.getBoundingClientRect();
      if (b && (x0 < b.left - 1 || x1 > b.right + 1)) { out.push(`${n.data.trim().slice(0, 40)} > ${q} (${Math.round(Math.max(b.left - x0, x1 - b.right))}px)`); break; }
    }
  }
  return out;
}, root);

for (const [name, w, z, lang] of [['a small phone', 320, 1, 'es-ES'], ['a phone with large letters', 384, 1.3, 'en-GB'], ['a small phone with very large letters', 360, 1.5, 'es-ES'], ['a computer', 1280, 1, 'en-GB']]) {
  test(`Settings: no words come out of their box on ${name}`, async ({ browser }) => {
    test.setTimeout(60000);
    const phone = w < 600;
    const page = await newWindow(browser, { viewport: { width: w, height: 832 }, locale: lang, ...(phone ? { isMobile: true, hasTouch: true, userAgent: UA } : {}) });
    await page.addInitScript(engine);
    await page.goto(DESK);
    await page.click('[data-ob=skip]');
    await page.evaluate(() => __kerno.settingsDialog('general'));
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#setp [data-tab]')].map((b) => b.dataset.tab));
    expect(tabs.length).toBeGreaterThan(5);
    const bad = {};
    for (const t of tabs) {
      await page.evaluate((t) => __kerno.settingsDialog(t), t);
      await page.waitForTimeout(350);
      // the letter of the phone, as Android makes it bigger inside an app
      if (z !== 1) await page.evaluate((z) => { document.querySelectorAll('#setp *').forEach((e) => { e.style.fontSize = ''; }); const L = [...document.querySelectorAll('#setp *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); L.forEach(([e, f]) => { e.style.fontSize = f * z + 'px'; }); }, z);
      if (process.env.SHOT) await page.screenshot({ path: `/tmp/st/set-${w}-${t}.png` });
      const s = await sticking(page, '#setp');
      if (s.length) bad[t] = s;
    }
    expect(bad).toEqual({});
  });
}
