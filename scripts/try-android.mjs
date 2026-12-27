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
  setTimeout(() => asked.delete(id) && no(new Error('No answer')), 15000);
});
const phone = (what, args = {}) => run((what, args) => window.__TAURI__.core.invoke('phone', { what, args }), what, args);
const texts = () => run(() => Object.values(__kerno.S().notes).map((n) => n.blocks.map((b) => b.text).join('\n')));

const bad = [];
const check = async (name, f) => { try { const r = await f(); console.log(`ok   ${name}${r ? ' — ' + (typeof r === 'string' ? r : JSON.stringify(r)) : ''}`); } catch (e) { bad.push(name); console.log(`::error::${name}: ${e.message.split('\n')[0]}`); } };
const open = () => sh(`am start -W -n ${APP}/.MainActivity`);

open();
await wait(4000);
picture('1-first');
await check('it opens and the page loads', async () => { await connect(); await until(() => run(() => !!window.__kerno?.S()), 'The page does not start'); return run(() => navigator.userAgent); });
if (bad.length) process.exit(1);
await check('the page knows that it is on Android', async () => { if (!(await run(() => document.documentElement.classList.contains('droid')))) throw new Error('no'); });
await check('Android says how much its bars take', async () => { const a = await phone('about'); if (!(a.top > 10) || !a.name) throw new Error(JSON.stringify(a)); return a; });
await check('writing with the keyboard of the phone', async () => {
  await run(() => document.querySelector('[data-ob=skip]').click());
  await wait(1500);
  const [x, y] = await run(() => { const r = document.querySelector('textarea.ed, #blocks .blk').getBoundingClientRect(), d = devicePixelRatio; return [(r.left + 60) * d, (r.top + r.height / 2) * d]; });
  sh(`input tap ${Math.round(x)} ${Math.round(y)}`);
  await wait(1500);
  picture('2-keyboard');
  sh('input text Written%son%sAndroid');
  await until(async () => (await texts()).some((t) => t.includes('Written on Android')), 'The text has not arrived');
  return run(() => ({ page: innerHeight, screen: screen.height }));
});
await check('the bar of Kerno, in every place', async () => {
  for (const [k, where] of [['home', 'home'], ['notes', 'notes'], ['review', 'review'], ['chat', 'chat']]) {
    await run((k) => document.querySelector(`#pb [data-pb=${k}]`).click(), k);
    await wait(900);
    picture(`bar-${k}`);
    const r = await run(() => { const b = document.querySelector('#pb'), c = b.getBoundingClientRect(); return [document.body.dataset.ph, getComputedStyle(b).visibility, c.height > 40 && c.bottom <= innerHeight + 1]; });
    if (r[0] !== where || r[1] !== 'visible' || !r[2]) throw new Error(`${k}: ${JSON.stringify(r)}`);
  }
});
await check('something shared from another app', async () => {
  sh(`am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT "Shared-from-outside" -n ${APP}/.MainActivity`);
  await until(async () => (await texts()).some((t) => t.includes('Shared-from-outside')), 'It has not become a note');
  await wait(800);
  picture('3-shared');
});
await check('the back button closes Settings and not Kerno', async () => {
  await run(() => __kerno.settingsDialog('dispositivos'));
  await wait(900);
  picture('4-devices');
  sh('input keyevent 4');
  await wait(900);
  if (await run(() => { const s = document.querySelector('#setp'); return !!s && s.classList.contains('det'); })) throw new Error('It is still open');
  if (!alive()) throw new Error('Kerno has closed');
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
  await until(() => run(() => !!window.__kerno?.S()), 'The page does not start');
  const t = await texts();
  if (!t.some((x) => x.includes('Written on Android'))) throw new Error('It is not');
  await wait(1200);
  picture('6-again');
  return `${t.length} notes`;
});
await check('nothing has failed in the background', async () => { const l = adb('logcat', '-d', '-b', 'crash'); if (l.includes(APP)) throw new Error(l.split('\n').filter((x) => /Exception|Error|at app\.kerno/.test(x)).slice(0, 4).join(' | ')); });

console.log(bad.length ? `\n${bad.length} did not work: ${bad.join('; ')}` : '\nEverything works');
process.exit(bad.length ? 1 : 0);
