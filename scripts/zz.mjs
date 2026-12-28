import { readFileSync } from 'fs'; import { cpus, loadavg } from 'os';
const L = readFileSync('t.log', 'utf8').trim().split('\n').sort((a, b) => parseInt(b) - parseInt(a));
console.log(`::error title=${cpus()[0].model} x${cpus().length} carga ${loadavg()[0].toFixed(1)}::n=${L.length} mediana=${parseInt(L[L.length >> 1])} PEORES ` + L.slice(0, 4).join(' || '));
