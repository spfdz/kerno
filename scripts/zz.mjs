import { readFileSync, readdirSync, existsSync } from 'fs';
const r = JSON.parse(readFileSync('r.json', 'utf8')); let k = 0;
const walk = (s) => { for (const x of s.suites || []) walk(x); for (const t of s.specs || []) for (const q of t.tests) for (const z of q.results) if (z.status !== 'passed' && k++ < 5) console.log(`::error title=FALLO ${t.file} intento ${z.retry} worker ${z.workerIndex} ${z.startTime} ${z.duration}::` + (t.title + ' ## ' + (z.errors || []).map((e) => e.message).join(' ## ') + ' ## PASOS ' + (z.steps || []).map((p) => p.title + ':' + p.duration).join(', ')).replace(/\x1b\[\d+m/g, '').replace(/\r?\n/g, ' / ').slice(0, 3500)); };
walk(r); console.log('::notice title=RESUMEN::' + JSON.stringify(r.stats));
