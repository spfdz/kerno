// Builds the single-file app: injects the PDF font metrics and the Inter font into the source
// and writes dist/index.html (download), docs/app/index.html (web demo) and
// desktop-ui/index.html (the desktop app, which adds src/desktop.js).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const src = readFileSync('src/kerno.html', 'utf8');
const metrics = readFileSync('src/fonts/times-metrics.json', 'utf8').trim();
const desktop = readFileSync('src/desktop.js', 'utf8');
// tables that calculate and the templates live in their own files
const calc = readFileSync('src/calc.js', 'utf8');
const pdfcharts = readFileSync('src/pdfcharts.js', 'utf8');
const selection = readFileSync('src/selection.js', 'utf8');
const home = readFileSync('src/home.js', 'utf8');
const templates = readFileSync('src/templates.js', 'utf8');
// Inter (OFL, see src/fonts/inter-LICENSE.txt), Latin letters only: the app looks the same on every computer
const inter = `/* Inter, © The Inter Project Authors, SIL Open Font License 1.1 (https://github.com/rsms/inter) */@font-face{font-family:"Inter Variable";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${readFileSync('src/fonts/inter-latin.woff2').toString('base64')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;

for (const mark of ['__AFM__', '/*__INTER__*/', '/*__CALC__*/', '/*__PDFCHARTS__*/', '/*__SELECTION__*/', '/*__HOME__*/', '/*__TEMPLATES__*/', '/*__DESKTOP__*/']) {
  if (!src.includes(mark)) {
    console.error(`src/kerno.html has no ${mark} placeholder`);
    process.exit(1);
  }
}

const base = src
  .replace('__AFM__', metrics)
  .replace('/*__INTER__*/', inter)
  .replace('/*__CALC__*/', () => calc)
  .replace('/*__PDFCHARTS__*/', () => pdfcharts)
  .replace('/*__SELECTION__*/', () => selection)
  .replace('/*__HOME__*/', () => home)
  .replace('/*__TEMPLATES__*/', () => templates);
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
