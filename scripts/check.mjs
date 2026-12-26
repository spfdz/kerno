// Checks that the app's JavaScript parses, without running it.
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { page, desktop } from './source.mjs';

const html = page();
const start = html.indexOf('<script type="module">');
const end = html.lastIndexOf('</script>');
if (start < 0 || end < start) { console.error('module script not found'); process.exit(1); }

const code = html.slice(start + '<script type="module">'.length, end).replace('__AFM__', '{}');
const dir = mkdtempSync(join(tmpdir(), 'kerno-'));
// The web app, and the desktop app with src/desktop.js in its slot.
for (const [name, js] of [['app.mjs', code.replace('/*__DESKTOP__*/', '')], ['desktop.mjs', code.replace('/*__DESKTOP__*/', () => desktop())]]) {
  const file = join(dir, name);
  writeFileSync(file, js);
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}
console.log('syntax OK');
