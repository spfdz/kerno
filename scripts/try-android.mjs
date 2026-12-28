// Tries the Android app (a debug build) on a phone or an emulator: it talks to the page inside the app and to Android
// itself, and checks that each one does what the other expects.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const APP = 'app.kerno', PORT = 9333;
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 28 }).toString();
const sh = (c) => adb('shell', c);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, s = 20) => { let last; for (let i = 0; i < s * 4; i++) { try { const v = await f(); if (v) return v; last = v; } catch (e) { last = e.message; } await wait(250); } throw new Error(`${what} (${JSON.stringify(last)?.slice(0, 300)})`); };
const picture = (n) => { try { writeFileSync(`android-${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 })); } catch (e) { console.log(e.message); } };
// the emulator can be very slow: nothing here counts seconds, it waits until Kerno has done it and has drawn it
const drawn = () => run(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 60)))));
const where = () => run(() => { const a = document.activeElement; return { on: a?.tagName + '.' + a?.className, welcome: !document.querySelector('#onb').hidden, body: document.body.className, place: document.body.dataset.ph, focus: document.hasFocus() }; });
const alive = () => { try { return sh(`pidof ${APP}`).trim(); } catch { return ''; } };

let ws, k = 0;
const asked = new Map();
async function connect() {
  ws?.close();
  const pid = await until(alive, 'The app is not running');
  const url = await until(async () => {
    adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
    return (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((p) => p.type === 'page')?.webSocketDebuggerUrl;
  }, 'The page of the app does not answer', 40);
  ws = new WebSocket(url);
  ws.onmessage = (m) => { const r = JSON.parse(m.data); asked.get(r.id)?.(r); asked.delete(r.id); };
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
}
const run = (f, ...args) => new Promise((ok, no) => {
  const id = ++k;
  asked.set(id, (r) => { const e = r.result?.exceptionDetails; e ? no(new Error(e.exception?.description || e.text)) : ok(r.result?.result?.value); });
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true } }));
  setTimeout(() => asked.delete(id) && no(new Error('No answer')), 60000);
});
const phone = (what, args = {}) => run((what, args) => window.__TAURI__.core.invoke('phone', { what, args }), what, args);
const texts = () => run(() => Object.values(__kerno.S().notes).map((n) => n.blocks.map((b) => b.text).join('\n')));

const bad = [];
const check = async (name, f) => { try { const r = await f(); console.log(`ok   ${name}${r ? ' — ' + (typeof r === 'string' ? r : JSON.stringify(r)) : ''}`); } catch (e) { bad.push(name); console.log(`${process.env.LAST === 'no' ? '::warning::' : '::error::'}${name}: ${e.message.split('\n')[0]}`); picture(`failed-${bad.length}`); } };
const open = () => sh(`am start -W -n ${APP}/.MainActivity`);

open();
await check('it opens and the page loads', async () => { await connect(); await until(() => run(() => !!window.__kerno?.S()), 'The page does not start'); await drawn(); picture('1-first'); return run(() => navigator.userAgent); });
if (bad.length) process.exit(1);
await check('the page knows that it is on Android', async () => { if (!(await run(() => document.documentElement.classList.contains('droid')))) throw new Error('no'); });
await check('Android says how much its bars take', async () => { const a = await phone('about'); if (!(a.top > 10) || !a.name) throw new Error(JSON.stringify(a)); return a; });
await check('writing with the keyboard of the phone', async () => {
  const t0 = Date.now();
  await until(() => run(() => !!document.querySelector('[data-ob=skip]')), 'There is no welcome');
  await run(() => document.querySelector('[data-ob=skip]').click());
  await until(() => run(() => document.querySelector('#onb').hidden && !!document.querySelector('textarea.ed, #blocks .blk')?.getBoundingClientRect().height), 'The welcome is still there', 60);
  await drawn();
  const t1 = Date.now();
  // a finger on the note, until there is a line open to write and the keyboard is up: while it is still coming up,
  // Android throws away the keys, and Kerno never hears of them
  let taps = 0, was = 0, since = 0;
  await until(async () => {
    const r = await run(() => ({ line: document.hasFocus() && !!document.activeElement?.matches('textarea.ed'), kb: innerHeight < screen.height * 0.8, h: innerHeight }));
    if (r.h !== was) { was = r.h; since = Date.now(); }
    if (taps && r.line && r.kb) return Date.now() - since > 1500;
    if (!taps || (!r.line && taps < 4)) {
      const [x, y] = await run(() => { const r = document.querySelector('textarea.ed, #blocks .blk').getBoundingClientRect(), d = devicePixelRatio; return [(r.left + 60) * d, (r.top + r.height / 2) * d]; });
      sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
      await wait(1200 * ++taps);
    }
  }, 'The keyboard does not come up', 90).catch(async (e) => { throw new Error(`${e.message} ${JSON.stringify(await where())}`); });
  await drawn();
  picture('2-keyboard');
  let got = '';
  sh('input text Written%son%sAndroid');
  await until(async () => (got = await run(() => document.activeElement?.value ?? '')) === 'Written on Android', '', 30).catch(() => {});
  if (got !== 'Written on Android') throw new Error(`What has arrived is "${got}" ${JSON.stringify(await where())}`);
  await until(async () => (await texts()).some((t) => t.includes('Written on Android')), 'The text is on the screen but not in the note');
  return { ...(await run(() => ({ page: innerHeight, screen: screen.height }))), taps, welcome: t1 - t0, all: Date.now() - t0 };
});
const bars = () => run(() => Object.fromEntries(['#pb', '#tb'].map((q) => { const e = document.querySelector(q), s = getComputedStyle(e), c = e.getBoundingClientRect(); return [q, s.display !== 'none' && s.visibility === 'visible' && c.height > 0 && c.top < innerHeight - 1]; })));
await check('without the keyboard, only the note', async () => {
  sh('input keyevent 4');
  await until(() => run(() => innerHeight > screen.height * 0.8 && document.body.dataset.ph === 'note'), 'The keyboard does not go away');
  await until(async () => { const b = await bars(); return !b['#pb'] && !b['#tb']; }, 'There is a bar on the note');
  await drawn();
  picture('2-note');
  await run(() => document.querySelector('#pt [data-pt=back]').click());
  await until(async () => (await bars())['#pb'], 'The arrow does not bring the bar of Kerno');
});
await check('the bar of Kerno, in every place', async () => {
  for (const k of ['home', 'notes', 'review', 'chat']) {
    await run((k) => document.querySelector(`#pb [data-pb=${k}]`).click(), k);
    await until(() => run((k) => { const b = document.querySelector('#pb'), c = b.getBoundingClientRect(); return document.body.dataset.ph === k && getComputedStyle(b).visibility === 'visible' && c.height > 40 && c.bottom <= innerHeight + 1; }, k), `It is not in ${k}`);
    await drawn();
    picture(`bar-${k}`);
  }
});
await check('something shared from another app', async () => {
  sh(`am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT "Shared-from-outside" -n ${APP}/.MainActivity`);
  await until(async () => (await texts()).some((t) => t.includes('Shared-from-outside')), 'It has not become a note');
  await drawn();
  picture('3-shared');
});
await check('the back button, step by step', async () => {
  // from a page of Settings to its list, from the list to where one was, and Kerno stays open
  const at = () => run(() => { const p = document.querySelector('#setp'); return !p || p.hidden ? 'closed' : p.classList.contains('out') ? 'closing' : p.classList.contains('m-detail') ? 'page' : 'list'; });
  await run(() => __kerno.settingsDialog());
  await until(async () => (await at()) === 'list', 'Settings do not open');
  await run(() => document.querySelector('#setp .setn [data-tab=dispositivos]').click());
  await until(async () => (await at()) === 'page', 'Devices does not open');
  await drawn();
  picture('4-devices');
  sh('input keyevent 4');
  await until(async () => (await at()) === 'list', 'It does not go back to the list');
  await drawn();
  sh('input keyevent 4');
  await until(async () => (await at()) === 'closed', 'Settings do not close');
  if (!alive() || !(await run(() => !document.hidden))) throw new Error('Kerno has closed');
});
await check('notifications are allowed', async () => { if (!(await phone('notices')).ok) throw new Error('no'); });
await check('copying', () => phone('copy', { text: 'hello' }).then(() => ''));
await check('the microphone', () => run(async () => { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const l = s.getAudioTracks().length; s.getTracks().forEach((t) => t.stop()); return l + ' track'; }));
await check('the camera', () => run(async () => { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); const l = s.getVideoTracks()[0].getSettings(); s.getTracks().forEach((t) => t.stop()); return `${l.width}×${l.height}`; }));
await check('the fingerprint answers', () => phone('bioReady'));
await check('a reminder with Kerno closed', async () => {
  await phone('plan', { next: [{ id: 'try1', at: Date.now() + 9000, title: 'Call the dentist', body: 'Tomorrow at 17:00', done: 'Done' }] });
  sh('input keyevent 3');
  await wait(1000);
  sh(`am kill ${APP}`);
  const n = await until(() => { const d = sh('dumpsys notification --noredact'); return d.includes('Call the dentist') && d; }, 'It has not rung', 60);
  sh('cmd statusbar expand-notifications');
  await wait(1500);
  picture('5-reminder');
  sh('cmd statusbar collapse');
  if (!n.includes('Tomorrow at 17:00')) throw new Error('It does not say when');
});
await check('what was written is still there after closing it', async () => {
  sh(`am force-stop ${APP}`);
  await wait(1000);
  open();
  await connect();
  await until(() => run(() => !!window.__kerno?.S()), 'The page does not start', 40);
  const t = await until(async () => { const t = await texts(); return t.some((x) => x.includes('Written on Android')) && t; }, 'It is not', 10);
  await drawn();
  picture('6-again');
  return `${t.length} notes`;
});
const said9 = async (f) => { const r = await f(); console.log('::notice::VIBRA ' + r); return r; };
await check('it vibrates, also with the touch vibration of the phone off', () => said9(async () => {
  sh('settings put system haptic_feedback_enabled 0');
  const mine = () => sh('dumpsys vibrator_manager 2>/dev/null || dumpsys vibrator').split('\n').filter((l) => l.includes(APP));
  const said = [];
  for (const k of ['tap', 'hold', 'tick', 'ok', 'no']) { said.push([k, (await phone('buzz', { k })).ok]); await new Promise((r) => setTimeout(r, 400)); }
  if (said.every((x) => !x[1])) return 'this phone has no motor';
  const l = await until(() => { const m = mine(); return m.length ? m : null; }, 'Android has not vibrated');
  if (l.every((x) => /ignored/i.test(x))) throw new Error(l.slice(-3).join(' | ').slice(0, 600));
  return l.slice(-2).join(' | ').slice(0, 400);
}));
await check('nothing has failed in the background', async () => { const l = adb('logcat', '-d', '-b', 'crash'); if (l.includes(APP)) throw new Error(l.split('\n').filter((x) => /Exception|Error|at app\.kerno/.test(x)).slice(0, 4).join(' | ')); });

console.log(bad.length ? `\n${bad.length} did not work: ${bad.join('; ')}` : '\nEverything works');
process.exit(bad.length ? 1 : 0);
