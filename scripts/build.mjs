// Builds the single-file app: injects the PDF font metrics into the source
// and writes dist/index.html (download), docs/app/index.html (web demo) and
// desktop-ui/index.html (the desktop app, which adds src/desktop.js).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const src = readFileSync('src/kerno.html', 'utf8');
const metrics = readFileSync('src/fonts/times-metrics.json', 'utf8').trim();
const desktop = readFileSync('src/desktop.js', 'utf8');

for (const mark of ['__AFM__', '/*__DESKTOP__*/']) {
  if (!src.includes(mark)) {
    console.error(`src/kerno.html has no ${mark} placeholder`);
    process.exit(1);
  }
}

const base = src.replace('__AFM__', metrics);
const outputs = {
  'dist/index.html': base.replace('/*__DESKTOP__*/', ''),
  'docs/app/index.html': base.replace('/*__DESKTOP__*/', ''),
  'desktop-ui/index.html': base.replace('/*__DESKTOP__*/', () => desktop),
};
for (const [file, out] of Object.entries(outputs)) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  console.log(`built ${file} (${(Buffer.byteLength(out) / 1024).toFixed(0)} KB)`);
}
