// Puts the source together. src/kerno.html is the page and says in which order everything goes:
// each /*@ path */ is replaced by that file of src/, which can include others.
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const INCLUDE = /\/\*@ ([\w./-]+) \*\//g;

export function assemble(text, seen = []) {
  return text.replace(INCLUDE, (_, file) => {
    if (seen.includes(file)) throw new Error(`${file} includes itself`);
    return assemble(read(file).replace(/\n$/, ''), [...seen, file]);
  });
}

/** The app without fonts or metrics, and what only the desktop has (it goes where /*__DESKTOP__*\/ is). */
export const page = () => assemble(read('kerno.html'));
export const desktop = () => assemble(read('desktop.js'));
