// What is different on Linux: the recorder of WebKitGTK gives empty files, so Kerno has its own.
import { test, expect } from '@playwright/test';
import { engine, serve } from './helper.mjs';

test.use({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', launchOptions: { ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } });

test('a voice note is recorded and can be played', async ({ page }) => {
  const errors = [], web = await serve();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(engine);
  await page.goto(web.url);
  await page.click('[data-ob=skip]');
  await page.keyboard.type('Class');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/voice note');
  await page.keyboard.press('Enter');
  await expect(page.locator('.recb.on')).toBeVisible();
  await page.waitForTimeout(1800);
  await page.click('#mdl [data-save]');
  await expect(page.locator('#blocks .aud')).toBeVisible();
  const a = await page.evaluate(async () => {
    const x = Object.values(__kerno.S().assets).find((v) => v.t === 'aud'), c = new AudioContext();
    const b = await c.decodeAudioData(await (await fetch(x.d)).arrayBuffer()), v = b.getChannelData(0);
    return { mime: x.mime, s: b.duration, top: v.reduce((m, y) => Math.max(m, Math.abs(y)), 0) };
  });
  expect(a.mime).toBe('audio/wav');
  expect(a.s).toBeGreaterThan(1);
  expect(a.top).toBeGreaterThan(0.01);
  expect(errors).toEqual([]);
  web.close();
});
