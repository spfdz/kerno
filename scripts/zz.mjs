import { readFileSync } from 'fs'; import { cpus } from 'os';
const L = readFileSync('t.log', 'utf8').trim().split('\n'), V = ['base', 'singpu', 'nuevo'], n = (v, k) => L.filter((x) => x.startsWith(v + ' ' + k)).length;
console.log(`::error title=${cpus()[0].model}::` + V.map((v) => `${v}: ${n(v, 'ok')} bien ${n(v, 'MAL')} mal`).join(', ') + ' || ' + L.filter((x) => / MAL /.test(x)).slice(0, 4).map((x) => x.slice(0, 900)).join(' || '));
