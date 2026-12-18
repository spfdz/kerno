// Builds the single-file app: injects the PDF font metrics into the source
// and writes dist/index.html (download) and docs/app/index.html (web demo).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const src = readFileSync('src/kerno.html', 'utf8');
const metrics = readFileSync('src/fonts/times-metrics.json', 'utf8').trim();

if (!src.includes('__AFM__')) {
  console.error('src/kerno.html has no __AFM__ placeholder');
  process.exit(1);
}

const out = src.replace('__AFM__', metrics);
for (const file of ['dist/index.html', 'docs/app/index.html']) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  console.log(`built ${file} (${(Buffer.byteLength(out) / 1024).toFixed(0)} KB)`);
}
