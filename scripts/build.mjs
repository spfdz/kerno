// Builds the single-file app: puts the source together, adds the PDF font metrics and the Inter font,
// and writes dist/index.html (download), docs/app/index.html (web demo) and
// desktop-ui/index.html (the desktop app, which adds src/desktop.js).
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
import { dirname } from 'node:path';
import { page, desktop } from './source.mjs';

const metrics = readFileSync('src/fonts/times-metrics.json', 'utf8').trim();
// Inter (OFL, see src/fonts/inter-LICENSE.txt), Latin letters only: the app looks the same on every computer
const inter = `/* Inter, © The Inter Project Authors, SIL Open Font License 1.1 (https://github.com/rsms/inter) */@font-face{font-family:"Inter Variable";font-style:normal;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${readFileSync('src/fonts/inter-latin.woff2').toString('base64')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;

const base = page();
for (const mark of ['__AFM__', '/*__INTER__*/', '/*__DESKTOP__*/']) {
  if (!base.includes(mark)) {
    console.error(`the source has no ${mark}`);
    process.exit(1);
  }
}
const app = (extra) => base.replace('__AFM__', metrics).replace('/*__INTER__*/', inter).replace('/*__DESKTOP__*/', () => extra);
const web = app('');
const outputs = {
  'dist/index.html': web,
  'docs/app/index.html': web,
  'desktop-ui/index.html': app(desktop()),
  // the small window for jotting something down from any program
  'desktop-ui/quick.html': readFileSync('src/quick.html', 'utf8').replace('/*__INTER__*/', inter),
  // the microphone runs in its own thread, which can only load a separate file
  // reads the QR code that links the phone app with a computer
  'desktop-ui/jsqr.js': readFileSync('src/vendor/jsqr.js', 'utf8'),
  'desktop-ui/mic.js': readFileSync('src/mic.js', 'utf8'),
};
for (const [file, out] of Object.entries(outputs)) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  console.log(`built ${file} (${(Buffer.byteLength(out) / 1024).toFixed(0)} KB)`);
}
// what reads the text in photos: its own thread, the engine and the models (see ocr/README.md)
cpSync('ocr', 'desktop-ui/ocr', { recursive: true });
