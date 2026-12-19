// Checks that the app's JavaScript parses, without running it.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const html = readFileSync('src/kerno.html', 'utf8');
const start = html.indexOf('<script type="module">');
const end = html.indexOf('</script>', start);
if (start < 0 || end < 0) { console.error('module script not found'); process.exit(1); }

const code = html.slice(start + '<script type="module">'.length, end).replace('__AFM__', '{}');
const desktop = readFileSync('src/desktop.js', 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'kerno-'));
// The web app, and the desktop app with src/desktop.js in its slot.
for (const [name, js] of [['app.mjs', code.replace('/*__DESKTOP__*/', '')], ['desktop.mjs', code.replace('/*__DESKTOP__*/', () => desktop)]]) {
  const file = join(dir, name);
  writeFileSync(file, js);
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log('syntax OK');
