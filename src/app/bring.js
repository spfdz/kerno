/* ---------- traer notas de otras apps ----------
   Se reconoce sola la app de la que vienen por lo que hay dentro del archivo. Cada una se lee a lo mismo:
   { key, title, md | html | blocks, folder, tags, t, u, pin, arch, fm, dir, path } más los archivos que usa; después se
   enseña lo que hay y, si la persona quiere, se crean las notas. Nada se busca en internet: una imagen de la web queda como enlace. */
const BR_MAX = 20 * 1048576, BR_ROWS = 400, brTick = () => new Promise(r => setTimeout(r));
const brExt = p => (/\.([a-z0-9]{1,5})$/i.exec(p)?.[1] || '').toLowerCase(), brBase = p => p.split('/').pop(), brDir = p => p.split('/').slice(0, -1).join('/'), brStem = p => brBase(p).replace(/\.[a-z0-9]{1,8}$/i, '');
const BR_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', avif: 'image/avif', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', webm: 'audio/webm', '3gp': 'audio/3gpp', amr: 'audio/amr', pdf: 'application/pdf', mp4: 'video/mp4', mov: 'video/quicktime' };
const brMime = p => BR_MIME[brExt(p)] || 'application/octet-stream', brIsImg = p => /^image\//.test(brMime(p));
const brTag = t => t.trim().replace(/^#/, '').replace(/[^\p{L}\p{N}_/-]+/gu, '-').replace(/^-+|-+$/g, '').toLowerCase();
const brDate = s => { const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(s || ''), t = m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) : Date.parse(s || ''); return t > 0 ? t : 0; };
const brName = s => s.replace(/[\[\]|#]/g, ' ').replace(/\s+/g, ' ').trim();
/* un archivo dentro del texto: una marca que ningún teclado escribe, y su sitio en la lista de la nota */
const BRA = '\ue000', BRZ = '\ue001', BRRE = /\ue000(\d+)\ue001/g;

/* ---------- qué hay en lo que se ha elegido ---------- */
async function brOpen(files) {
  let L = files.map(f => ({ path: cleanPath(f.webkitRelativePath || f.relPath || f.name), size: f.size, t: f.lastModified || 0, blob: async () => f }));
  for (let deep = 0; deep < 3; deep++) {
    const next = [];
    let any = false;
    for (const e of L) {
      const x = brExt(e.path);
      if (x === 'zip' && !e.bad) { try { const In = await brUnzip(await e.blob()); any = true; next.push(...In.map(i => ({ ...i, zip: 1 }))); continue; } catch (err) { if (L.length === 1) throw 'zip'; } }
      if (x === 'jex') { next.push(...(await untar(await e.blob())).map(i => ({ ...i, jex: 1 }))); any = true; continue; }
      next.push(e);
    }
    L = next;
    if (!any) break;
  }
  return L;
}
const brText = async e => (await (await e.blob()).text()).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
const HEX32 = /[ _-]?[0-9a-f]{32}(?=$|_all$|\.[a-z]+$)/i;
async function brRead(files, tell = () => {}) {
  const A = await brOpen(files), has = re => A.some(e => re.test(e.path));
  const R = { app: '', notes: [], left: [], A };
  if (has(/\.enex$/i)) { R.app = 'Evernote'; await brEvernote(A, R, tell); }
  else if (A.some(e => e.jex) || (has(/(^|\/)[0-9a-f]{32}\.md$/) && !has(/(^|\/)[^/]+ [0-9a-f]{32}\.md$/))) { R.app = 'Joplin'; await brJoplin(A, R, tell); }
  else {
    const js = A.filter(e => /\.json$/i.test(e.path) && !/(^|\/)\.obsidian\//.test(e.path));
    let keep = null;
    for (const e of js.slice(0, 40)) { try { const o = JSON.parse(await brText(e)); if ('userEditedTimestampUsec' in o || 'listContent' in o) { keep = 'keep'; break; } if (Array.isArray(o.activeNotes)) { keep = 'simple'; break; } } catch (x) {} }
    if (keep === 'keep') { R.app = 'Google Keep'; await brKeep(A, R, js, tell); }
    else if (keep === 'simple') { R.app = 'Simplenote'; await brSimple(R, js); }
    else {
      const notion = A.some(e => /\.(md|csv|html)$/i.test(e.path) && HEX32.test(brBase(e.path)));
      R.app = notion ? 'Notion' : has(/(^|\/)\.obsidian(\/|$)/) ? 'Obsidian' : '';
      await brFiles(A, R, notion, tell);
    }
  }
  R.notes = R.notes.filter(n => n.title || n.md?.trim() || n.html || n.blocks?.length);
  return R;
}

/* ---------- archivos sueltos, Obsidian y Notion ---------- */
async function brFiles(A, R, notion, tell) {
  const nm = s => (notion ? s.replace(/[ _-]?[0-9a-f]{32}(_all)?$/i, '') : s).trim();
  A = A.filter(e => !/(^|\/)\.(obsidian|trash|git)(\/|$)/.test(e.path));
  const DOC = /\.(md|markdown|txt|html?|docx|csv)$/i, docs = A.filter(e => DOC.test(e.path));
  // la carpeta que lo envuelve todo no dice nada; en Notion tampoco «Private & Shared»
  const P = docs.map(e => e.path.split('/').slice(0, -1)), same = i => P.length && P.every(p => p.length > i && p[i] === P[0][i]);
  let cut = 0;
  while (same(cut) && (notion ? /^export\b|^[0-9a-f-]{32,36}$|private|shared|privad|compartid/i.test(P[0][cut]) : !cut)) cut++;
  const place = p => brDir(p).split('/').filter(Boolean).slice(cut).map(nm).map(brName).filter(Boolean).slice(0, 8).join('/');
  // en una nota de Notion, «Tabla.csv» y «Tabla_all.csv» son la misma tabla: vale la que lo trae todo
  const full = new Set(docs.filter(e => /_all\.csv$/i.test(e.path)).map(e => e.path.replace(/_all\.csv$/i, '.csv')));
  let k = 0;
  for (const e of docs) {
    if (full.has(e.path)) continue;
    const x = brExt(e.path), folder = place(e.path), key = nm(brStem(e.path)), base = { path: e.path, dir: brDir(e.path), folder, key, title: brName(key), u: e.t };
    if (e.bad) { R.left.push(e.path); continue; }
    if (x === 'csv') { brTable(await brText(e), base, R, docs); continue; }
    if (x === 'docx') { try { R.notes.push({ ...base, ...await brWord(await e.blob()) }); } catch (er) { R.left.push(e.path); } continue; }
    const t = await brText(e);
    if (/^html?$/.test(x)) R.notes.push({ ...base, ...brHtml(t) });
    else R.notes.push({ ...base, ...brMd(t, notion) });
    if (!(++k % 40)) { tell(k, docs.length); await brTick(); }
  }
}
function brMd(t, notion) {
  const pr = splitProps(t), L = pr.rest.split('\n'), o = { md: '', fm: pr.fm };
  const hi = L.findIndex(l => l.trim());
  if (hi >= 0 && /^#\s+/.test(L[hi])) { o.title = brName(L[hi].replace(/^#\s+/, '').replace(/[*_`]/g, '')); L.splice(hi, 1); }
  const f = k => new RegExp(`^(?:${k}):[ \\t]*["']?(.+?)["']?[ \\t]*$`, 'mi').exec(pr.fm)?.[1];
  const c = brDate(f('created|date|date created')), u = brDate(f('updated|modified|date modified|last modified'));
  if (c) o.t = c;
  if (u) o.u = u;
  o.md = L.join('\n');
  // los recuadros de Notion
  if (notion) o.md = o.md.replace(/^<aside>\s*\n([^]*?)\n?<\/aside>/gm, (m, x) => { const e = /^(💡|⚠️|⚠|❗|🚨|ℹ️|📌|📝)\s*/u.exec(x.trim()), l = x.trim().slice(e?.[0].length || 0).split('\n').filter(s => s.trim()); return `> [!${!e ? 'info' : e[1] === '💡' ? 'tip' : /[⚠❗🚨]/u.test(e[1]) ? 'warning' : 'info'}] ${l.join('\n> ')}`; });
  o.md = o.md.replace(/^(\s*[-*+] \[[ xX]\])[ \t]{2,}/gm, '$1 ');
  return o;
}
function brTable(t, base, R, docs) {
  const rows = brCsv(t);
  if (!rows.length) return;
  // las filas que en Notion son páginas se enlazan con su nota
  const mine = p => { const d = brDir(p); return brDir(d) === base.dir && nrm(brBase(d).replace(HEX32, '').trim()) === nrm(base.key); };
  const own = new Map(docs.filter(d => /\.md$/i.test(d.path) && mine(d.path)).map(d => [nrm(brStem(d.path).replace(HEX32, '').trim()), d.path]));
  const data = rows.slice(1).map(r => r.map((c, i) => (!i && own.has(nrm(c.trim())) ? { link: own.get(nrm(c.trim())), t: c } : c)));
  for (let i = 0; i < Math.max(1, data.length); i += BR_ROWS) R.notes.push({ ...base, title: base.title + (i ? ` (${i / BR_ROWS + 1})` : ''), table: [rows[0], ...data.slice(i, i + BR_ROWS)] });
}
function brCsv(t) {
  const first = t.slice(0, t.indexOf('\n') + 1 || undefined), sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0], R = [];
  let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"' && !c) q = true;
    else if (x === sep) { r.push(c); c = ''; }
    else if (x === '\n') { r.push(c); R.push(r); r = []; c = ''; }
    else c += x;
  }
  if (c || r.length) { r.push(c); R.push(r); }
  return R.filter(x => x.some(y => y.trim()));
}
function brHtml(t) {
  const d = new DOMParser().parseFromString(t, 'text/html'), h = d.querySelector('h1.page-title, h1'), body = d.querySelector('.page-body') || d.body;
  const title = brName((h || d.querySelector('title'))?.textContent || '');
  h?.remove();
  d.querySelectorAll('header, .page-header-icon').forEach(x => x.closest('article') && x.remove());
  // las casillas de Notion son dibujos
  d.querySelectorAll('.checkbox').forEach(x => { const i = d.createElement('input'); i.type = 'checkbox'; if (x.classList.contains('checkbox-on')) i.setAttribute('checked', ''); x.replaceWith(i); });
  return { ...(title ? { title } : {}), html: body };
}
async function brWord(file) {
  const Z = await brUnzip(file), at = p => Z.find(e => e.path === p), X = async p => { const e = at(p); return e ? new DOMParser().parseFromString(await brText(e), 'application/xml') : null; };
  const d = await X('word/document.xml'), rel = await X('word/_rels/document.xml.rels'), num = await X('word/numbering.xml'), sty = await X('word/styles.xml');
  if (!d) throw 'docx';
  const Q = (n, s) => [...n.getElementsByTagName(s)], kid = (n, s) => [...(n?.children || [])].find(c => c.nodeName === s), val = (n, s) => { const c = kid(n, s); return c ? c.getAttribute('w:val') ?? '1' : null; };
  const R = new Map(rel ? Q(rel, 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]) : []), H = new Map();
  if (sty) for (const s of Q(sty, 'w:style')) { const nm = (val(s, 'w:name') || '').toLowerCase(), m = /^(?:heading|título) (\d)/.exec(nm); H.set(s.getAttribute('w:styleId'), m ? +m[1] : nm === 'title' ? 1 : /quote/.test(nm) ? 'q' : 0); }
  const bullet = new Map();
  if (num) { const abs = new Map(Q(num, 'w:abstractNum').map(a => [a.getAttribute('w:abstractNumId'), Q(a, 'w:lvl').map(l => val(l, 'w:numFmt'))])); for (const n of Q(num, 'w:num')) bullet.set(n.getAttribute('w:numId'), abs.get(val(n, 'w:abstractNumId')) || []); }
  const files = [], out = [];
  const off = v => v == null || v === '0' || v === 'false' || v === 'none';
  const run = p => {
    let s = '';
    for (const r of p.children) {
      if (r.nodeName === 'w:hyperlink') { const x = run(r).trim(), u = R.get(r.getAttribute('r:id')); s += u && /^https?:/.test(u) && x ? (x === u ? u : `[${x.replace(/[*\[\]]/g, '')}](${u})`) : x; continue; }
      if (/^w:(ins|smartTag|sdt|sdtContent)$/.test(r.nodeName)) { s += run(r); continue; }
      if (r.nodeName !== 'w:r') continue;
      let x = '';
      for (const c of r.children) {
        if (c.nodeName === 'w:t') x += c.textContent;
        else if (c.nodeName === 'w:tab') x += ' ';
        else if (c.nodeName === 'w:br' || c.nodeName === 'w:cr') x += '\n';
        else if (/^(w:drawing|w:pict|mc:AlternateContent)$/.test(c.nodeName)) for (const b of [...Q(c, 'a:blip'), ...Q(c, 'v:imagedata')].slice(0, 1)) { const e = at(cleanPath('word/' + (R.get(b.getAttribute('r:embed') || b.getAttribute('r:id')) || ''))); if (e) { files.push({ e, name: brBase(e.path) }); x += BRA + (files.length - 1) + BRZ; } }
      }
      const pr = kid(r, 'w:rPr'), tx = x.trim();
      if (pr && tx && !BRRE.test(tx)) { if (!off(val(pr, 'w:b'))) x = x.replace(tx, `**${tx}**`); else if (!off(val(pr, 'w:i'))) x = x.replace(tx, `*${tx}*`); if (!off(val(pr, 'w:strike'))) x = `~~${x}~~`; }
      BRRE.lastIndex = 0;
      s += x;
    }
    return s.replace(/\*\*(\s*)\*\*/g, '$1');
  };
  const n = {}, walk = b => {
    for (const c of b.children) {
      if (c.nodeName === 'w:sdt') { const x = kid(c, 'w:sdtContent'); if (x) walk(x); }
      if (c.nodeName === 'w:tbl') { const rows = [...c.children].filter(x => x.nodeName === 'w:tr').map(tr => [...tr.children].filter(x => x.nodeName === 'w:tc').map(tc => Q(tc, 'w:p').map(run).join(' ').trim())); if (rows.length) out.push({ text: tableToMd(rows), indent: 0 }); }
      if (c.nodeName !== 'w:p') continue;
      const x = run(c).trim(), pr = kid(c, 'w:pPr'), h = H.get(val(pr, 'w:pStyle')), np = kid(pr, 'w:numPr');
      if (!x) continue;
      if (h && h !== 'q') { out.push({ text: '#'.repeat(Math.min(3, h)) + ' ' + x.replace(/\*\*/g, ''), indent: 0 }); continue; }
      if (np) { const id = val(np, 'w:numId'), l = +(val(np, 'w:ilvl') || 0), ord = !/bullet|none/.test(bullet.get(id)?.[l] || 'bullet'), key = id + '.' + l; if (ord) n[key] = (n[key] || 0) + 1; out.push({ text: (ord ? n[key] + '. ' : '- ') + x, indent: Math.min(6, l) }); continue; }
      out.push(...x.split('\n').filter(l => l.trim()).map(l => ({ text: (h === 'q' ? '> ' : '') + l.trim(), indent: 0 })));
    }
  };
  walk(d.getElementsByTagName('w:body')[0]);
  const one = out[0] && /^# /.test(out[0].text) ? brName(out.shift().text.slice(2)) : '';
  return { ...(one ? { title: one } : {}), blocks: out, files };
}

/* ---------- Google Keep ---------- */
async function brKeep(A, R, js, tell) {
  const byStem = new Map(A.map(e => [brStem(e.path).toLowerCase(), e])), byName = new Map(A.map(e => [brBase(e.path).toLowerCase(), e]));
  let k = 0;
  for (const e of js) {
    let o;
    try { o = JSON.parse(await brText(e)); } catch (x) { continue; }
    if (!('userEditedTimestampUsec' in o) && !('listContent' in o) && !('textContent' in o)) continue;
    if (o.isTrashed) { R.trash = (R.trash || 0) + 1; continue; }
    const L = (o.textContent || '').replace(/\r\n?/g, '\n').split('\n'), files = [];
    let title = brName(o.title || '');
    if (!title) { const i = L.findIndex(l => l.trim()); if (i >= 0 && L[i].trim().length <= 90) title = brName(L.splice(i, 1)[0]); else if (i >= 0) title = brName(L[i].trim().slice(0, 60)) + '…'; }
    const B = L.filter(l => l.trim()).map(l => ({ text: l.trim(), indent: 0 })), li = (o.listContent || []).filter(x => (x.text || '').trim());
    if (!title && li.length) title = LX('Lista', 'List');
    B.push(...li.map(x => ({ text: `- [${x.isChecked ? 'x' : ' '}] ${x.text.trim().replace(/\n+/g, ' ')}`, indent: 0 })));
    for (const a of o.annotations || []) if (a.url && !(o.textContent || '').includes(a.url)) B.push({ text: a.title && a.title !== a.url ? `[${brName(a.title)}](${a.url})` : a.url, indent: 0 });
    for (const a of o.attachments || []) { const f = byName.get(brBase(a.filePath || '').toLowerCase()) || byStem.get(brStem(a.filePath || '').toLowerCase()); if (f) { files.push({ e: f, name: brBase(f.path) }); B.push({ text: BRA + (files.length - 1) + BRZ, indent: 0 }); } else R.left.push(a.filePath || '?'); }
    R.notes.push({ path: e.path, title: title || (files.length ? LX('Foto', 'Photo') : ''), blocks: B, files, folder: '', tags: (o.labels || []).map(l => l.name), pin: !!o.isPinned, arch: !!o.isArchived, t: Math.round((o.createdTimestampUsec || o.userEditedTimestampUsec || 0) / 1000), u: Math.round((o.userEditedTimestampUsec || 0) / 1000) });
    if (!(++k % 60)) { tell(k, js.length); await brTick(); }
  }
}
async function brSimple(R, js) {
  for (const e of js) {
    let o;
    try { o = JSON.parse(await brText(e)); } catch (x) { continue; }
    R.trash = (R.trash || 0) + (o.trashedNotes?.length || 0);
    for (const n of o.activeNotes || []) { const L = (n.content || '').replace(/\r\n?/g, '\n').split('\n'), i = L.findIndex(l => l.trim()); if (i < 0) continue; const title = brName(L.splice(i, 1)[0].replace(/^#+\s*/, '')); R.notes.push({ path: n.id || title, title, md: L.join('\n'), folder: '', tags: n.tags || [], pin: !!n.pinned, t: brDate(n.creationDate), u: brDate(n.lastModified) }); }
  }
}

/* ---------- Evernote ---------- */
async function brEvernote(A, R, tell) {
  const E = A.filter(e => /\.enex$/i.test(e.path)), X = (n, s) => [...n.children].find(c => c.nodeName === s)?.textContent || '';
  for (const e of E) {
    const folder = brName(brStem(e.path)), b = await e.blob(), dec = new TextDecoder();
    let buf = '', k = 0;
    // por trozos: un cuaderno con fotos puede pesar cientos de megas
    for (let at = 0; at < b.size || buf.includes('</note>');) {
      const end = buf.indexOf('</note>');
      if (end < 0) { if (at >= b.size) break; buf += dec.decode(await b.slice(at, at + 8e6).arrayBuffer(), { stream: at + 8e6 < b.size }); at += 8e6; continue; }
      const s = buf.lastIndexOf('<note>', end), one = buf.slice(s < 0 ? 0 : s, end + 7);
      buf = buf.slice(end + 7);
      const d = new DOMParser().parseFromString(one, 'application/xml').documentElement;
      if (d.nodeName !== 'note') { R.left.push(folder); continue; }
      const res = new Map(), files = [];
      for (const r of [...d.children].filter(c => c.nodeName === 'resource')) {
        const raw = atob(X(r, 'data').replace(/\s+/g, '')), u = Uint8Array.from(raw, c => c.charCodeAt(0)), mime = X(r, 'mime') || 'application/octet-stream', at2 = [...r.children].find(c => c.nodeName === 'resource-attributes'), ext = Object.keys(BR_MIME).find(x => BR_MIME[x] === mime) || 'bin', name = (at2 && X(at2, 'file-name')) || `${LX('Archivo', 'File')}.${ext}`;
        res.set(md5(u), { e: { path: brExt(name) ? name : `${name}.${ext}`, size: u.length, blob: async () => new Blob([u], { type: mime }) }, name, mime });
      }
      const html = X(d, 'content').replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>/gi, '').replace(/<(en-media|en-todo)\b([^>]*?)\/>/gi, '<$1$2></$1>'), doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('en-media').forEach(m => { const f = res.get((m.getAttribute('hash') || '').toLowerCase()), p = doc.createElement('p'); if (f) { if (!files.includes(f)) files.push(f); p.textContent = BRA + files.indexOf(f) + BRZ; } m.replaceWith(p); });
      doc.querySelectorAll('en-crypt').forEach(m => m.replaceWith(LX('(texto cifrado en Evernote)', '(text encrypted in Evernote)')));
      brChecks(doc);
      const c = brDate(X(d, 'created')), src = [...d.children].find(q => q.nodeName === 'note-attributes'), url = src && X(src, 'source-url');
      R.notes.push({ path: `${folder}/${X(d, 'title')}/${c}`, title: brName(X(d, 'title')), html: doc.body, files, folder, tags: [...d.children].filter(q => q.nodeName === 'tag').map(q => q.textContent), t: c, u: brDate(X(d, 'updated')) || c, foot: /^https?:/.test(url || '') ? url : '' });
      if (!(++k % 20)) { tell(R.notes.length, 0); await brTick(); }
    }
  }
}
/* las casillas de Evernote, de las tres maneras en que las ha escrito, y sus trozos de código */
function brChecks(doc) {
  const box = on => { const i = doc.createElement('input'); i.type = 'checkbox'; if (on) i.setAttribute('checked', ''); return i; };
  doc.querySelectorAll('ul[style*="--en-todo"] > li').forEach(li => li.prepend(box(/--en-checked:\s*true/.test(li.getAttribute('style') || ''))));
  doc.querySelectorAll('en-todo').forEach(t => { const on = t.getAttribute('checked') === 'true', li = t.closest('li'), row = t.closest('div,p') || t.parentElement; if (li) return t.replaceWith(box(on)); t.remove(); const ul = doc.createElement('ul'), l = doc.createElement('li'); if (row === doc.body || !row) return; l.append(box(on), ...row.childNodes); ul.append(l); row.replaceWith(ul); });
  doc.querySelectorAll('[style*="-en-codeblock"]').forEach(c => { const p = doc.createElement('pre'); p.textContent = [...c.children].length ? [...c.children].map(x => x.textContent).join('\n') : c.textContent; c.replaceWith(p); });
}

/* ---------- Joplin ---------- */
async function brJoplin(A, R, tell) {
  const M = new Map(), res = new Map(A.filter(e => /(^|\/)resources\//.test(e.path)).map(e => [brStem(e.path), e])), md = A.filter(e => /(^|\/)[0-9a-f]{32}\.md$/i.test(e.path));
  let k = 0;
  for (const e of md) {
    const t = await brText(e), at = t.search(/(?:^|\n)id: [0-9a-f]{32}\n/), o = {};
    if (at < 0) continue;
    for (const l of t.slice(at).trim().split('\n')) { const m = /^(\w+): ?(.*)$/.exec(l); if (m) o[m[1]] = m[2]; }
    o.text = t.slice(0, at).replace(/\n+$/, '');
    M.set(o.id, o);
    if (!(++k % 100)) { tell(k, md.length); await brTick(); }
  }
  const of = n => [...M.values()].filter(x => x.type_ === String(n)), way = id => { const L = []; for (let f = M.get(id), i = 0; f && i < 8; f = M.get(f.parent_id), i++) L.unshift(brName(f.text.split('\n')[0]).replace(/\//g, '-')); return L.filter(Boolean).join('/'); };
  const tag = new Map();
  for (const x of of(6)) (tag.get(x.note_id) || tag.set(x.note_id, []).get(x.note_id)).push(M.get(x.tag_id)?.text.trim() || '');
  for (const n of of(1)) {
    const L = n.text.split('\n'), title = brName(L.shift() || ''), files = [], put = (id, alt) => { const e = res.get(id); if (!e) { R.left.push(alt || id); return alt; } files.push({ e: { ...e, path: brExt(e.path) ? e.path : e.path + '.' + (M.get(id)?.file_extension || 'bin') }, name: M.get(id)?.text.split('\n')[0].trim() || alt || brBase(e.path) }); return BRA + (files.length - 1) + BRZ; };
    const swap = s => s.replace(/!?\[([^\]]*)\]\(:\/([0-9a-f]{32})[^)]*\)/g, (m, a, id) => (M.get(id)?.type_ === '1' ? `[[${brName(M.get(id).text.split('\n')[0])}]]` : put(id, a)));
    const body = swap(L.join('\n').trim()), html = n.markup_language === '2';
    R.notes.push({ path: n.id, title, ...(html ? { html: new DOMParser().parseFromString(L.join('\n').replace(/<img[^>]*src=["']:\/([0-9a-f]{32})["'][^>]*>/gi, (m, id) => `<p>${put(id, '')}</p>`), 'text/html').body } : { md: n.is_todo === '1' ? `- [${+n.todo_completed ? 'x' : ' '}] ${title}\n${body}` : body }), files, folder: way(n.parent_id), tags: (tag.get(n.id) || []).filter(Boolean), t: brDate(n.user_created_time || n.created_time), u: brDate(n.user_updated_time || n.updated_time) });
  }
}

/* ---------- del texto de cada una a los bloques de Kerno ---------- */
function brWay(R) {
  const by = new Map(), st = new Map();
  for (const e of R.A) { by.set(e.path.toLowerCase(), e); const b = brBase(e.path).toLowerCase(); if (!st.has(b)) st.set(b, e); }
  const T = new Map(), TS = new Map();
  for (const n of R.notes) if (n.path && !/ \(\d+\)$/.test(n.title)) { T.set(n.path.toLowerCase(), n); T.set(n.path.toLowerCase().replace(/_all\.csv$/, '.csv'), n); const s = brStem(n.path).toLowerCase(); if (!TS.has(s)) TS.set(s, n); }
  const find = (dir, u) => { try { u = decodeURIComponent(u); } catch (e) {} u = u.split('#')[0].split('?')[0].trim(); if (!u) return null; const L = dir ? dir.split('/') : []; for (const p of u.replace(/\\/g, '/').split('/')) { if (p === '..') L.pop(); else if (p && p !== '.') L.push(p); } return { full: L.join('/').toLowerCase(), base: brBase(u).toLowerCase() }; };
  return {
    file: (dir, u) => { const f = find(dir, u); return f && (by.get(f.full) || st.get(f.base)) || null; },
    note: (dir, u) => { const f = find(dir, u); return f && (T.get(f.full) || T.get(f.full + '.md') || TS.get(f.base.replace(/\.(md|html?|csv)$/, ''))) || null; },
  };
}
function brBlocks(n, W) {
  const files = n.files ? n.files.slice() : [], put = (e, name) => { files.push({ e, name: name || brBase(e.path) }); return BRA + (files.length - 1) + BRZ; };
  const link = (t, u) => {
    if (/^(https?:|mailto:|obsidian:|evernote:|tel:)/i.test(u)) return null;
    const N = W.note(n.dir, u);
    if (N) return `[[${N.title}]]`;
    const e = W.file(n.dir, u);
    return e ? put(e, brBase(e.path)) : t;
  };
  let B;
  if (n.table) B = [{ text: tableToMd(n.table.map(r => r.map(c => (typeof c === 'object' ? `[[${W.note('', c.link)?.title || c.t}]]` : c)))), indent: 0 }];
  else if (n.blocks) B = n.blocks.map(b => ({ ...b }));
  else if (n.html) {
    n.html.querySelectorAll('img').forEach(i => { const u = i.getAttribute('src') || '', p = i.ownerDocument.createElement('p'); if (/^data:image\//.test(u)) p.textContent = put({ path: 'x.' + (/^data:image\/(\w+)/.exec(u)[1]), size: u.length * .75, blob: async () => dataToBlob(u) }, i.alt); else if (/^https?:/.test(u)) p.textContent = u; else { const e = W.file(n.dir, u); if (e) p.textContent = put(e, i.alt); } i.replaceWith(p); });
    n.html.querySelectorAll('a[href]').forEach(a => { const x = link(a.textContent, a.getAttribute('href')); if (x != null) a.replaceWith(x); });
    B = htmlToBlocks(n.html.innerHTML);
  } else {
    let fence = false;
    B = mdToBlocks((n.md || '').split('\n').map(l => {
      if (/^\s*(```|~~~)/.test(l)) fence = !fence;
      if (fence || !/[[]/.test(l)) return l;
      const keep = [];
      return l.replace(/`[^`]*`/g, m => { keep.push(m); return `\ue002${keep.length - 1}\ue002`; })
        .replace(/!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g, (m, u) => { const e = W.file(n.dir, u); return e && !/\.md$/i.test(e.path) ? put(e) : W.note(n.dir, u) ? `[[${W.note(n.dir, u).title}]]` : m.slice(1); })
        .replace(/\[\[([^\]|#]+)(#[^\]|]*)?(?:\|([^\]]*))?\]\]/g, (m, u, h) => { const N = W.note(n.dir, u); return `[[${N ? N.title : brBase(u).trim()}${h || ''}]]`; })
        .replace(/!\[([^\]]*)\]\(<?((?:[^()"<>]|\([^()]*\))+?)>?(?:\s+"[^"]*")?\)/g, (m, a, u) => { if (/^(img|aud|file):/.test(u)) return m; if (/^data:image\//.test(u)) return put({ path: 'x.' + (/^data:image\/(\w+)/.exec(u)[1]), size: u.length * .75, blob: async () => dataToBlob(u) }, a); if (/^https?:/i.test(u)) return a && a !== u ? `[${a}](${u})` : u; const e = W.file(n.dir, u); return e ? put(e, brIsImg(e.path) && !/\.\w{2,5}$/.test(a) ? a : '') : a; })
        .replace(/(?<!!)\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(<?((?:[^()"<>]|\([^()]*\))+?)>?(?:\s+"[^"]*")?\)/g, (m, t, u) => link(t, u) ?? m)
        .replace(/\ue002(\d+)\ue002/g, (m, i) => keep[i]);
    }).join('\n'));
  }
  // cada archivo en su propia línea, y las fotos seguidas, juntas
  const out = [];
  for (const b of B) {
    if (/^(```|\$\$)/.test(b.text) || !b.text.includes(BRA)) { if (b.text.trim()) out.push(b); continue; }
    if (/^\s*\|/.test(b.text)) { out.push({ ...b, text: b.text.replace(BRRE, (m, i) => files[i]?.name.replace(/\|/g, '') || '') }); continue; }
    let last = 0, pic = null;
    const say = s => { const x = s.replace(/^\s*(?:[-*]\s(?:\[[ xX]\]\s?)?|\d+\.\s|>\s?)\s*$/, '').replace(/^[ \t]+|[ \t]+$/g, ''); if (x.trim()) { out.push({ ...b, text: x, id: undefined }); pic = null; } };
    for (const m of b.text.matchAll(BRRE)) {
      say(b.text.slice(last, m.index));
      last = m.index + m[0].length;
      const f = files[m[1]];
      if (!f) continue;
      if (brIsImg(f.e.path) && pic) pic.fs.push(f); else { const x = { text: '', indent: b.indent || 0, fs: [f] }; out.push(x); pic = brIsImg(f.e.path) ? x : null; }
    }
    say(b.text.slice(last));
  }
  if (n.foot) out.push({ text: n.foot, indent: 0 });
  return out.map(({ id, ...b }) => b);
}
/* el archivo pasa a ser una foto, un audio o un adjunto de la nota */
async function brAsset(f, R) {
  if (f.e.size > BR_MAX * (brIsImg(f.e.path) ? 3 : 1)) { R.left.push(f.name); return ''; }
  if (f.id) return f.id;
  let b;
  try { b = await f.e.blob(); } catch (e) { R.left.push(f.name); return ''; }
  const mime = brMime(f.e.path), alt = brName(f.name || '').replace(/[()]/g, '');
  b = new Blob([b], { type: mime === 'application/octet-stream' && b.type ? b.type : mime });
  if (/^image\//.test(b.type)) { try { const id = await fileToAsset(b); return f.id = `![${/\.\w{2,5}$|^image$|^untitled$|^img/i.test(alt) ? '' : alt}](img:${id})`; } catch (e) {} }
  const id = uid();
  S.assets[id] = /^audio\//.test(b.type) ? { t: 'aud', d: await readURL(b), mime: b.type, dur: await brDur(b), size: b.size } : { t: 'file', d: await readURL(b), name: f.name || brBase(f.e.path), mime: b.type, size: b.size };
  assetsDirty = true;
  return f.id = S.assets[id].t === 'aud' ? `![${tr('Nota de voz')} · ${fmtDur(S.assets[id].dur)}](aud:${id})` : `![${alt || 'archivo'}](file:${id})`;
}
const brDur = b => new Promise(r => { const a = new Audio(), u = URL.createObjectURL(b), end = v => { URL.revokeObjectURL(u); r(v); }; a.onloadedmetadata = () => end(isFinite(a.duration) ? a.duration : 0); a.onerror = () => end(0); setTimeout(() => end(0), 2500); a.src = u; });
const brKey = (R, n) => hash(`${R.app}|${n.path}|${n.title}`);

/* ---------- crear las notas ---------- */
async function brMake(R, top, tell, stop) {
  const W = brWay(R), made = [], F0 = S.folders.slice(), had = new Set(Object.values(S.notes).map(n => n.src).filter(Boolean)), L = R.notes.filter(n => !had.has(brKey(R, n)));
  const dir = f => { const w = [top, f].filter(Boolean).join('/').split('/').slice(0, 9); let p = ''; for (const x of w) if (x) { p = p ? p + '/' + x : x; const same = S.folders.find(q => q.toLowerCase() === p.toLowerCase()); if (same) p = same; else S.folders.push(p); } return p; };
  const undo = () => { for (const id of made) { delete S.notes[id]; delete S.versions?.[id]; } S.folders = S.folders.filter(f => F0.includes(f) || Object.values(S.notes).some(n => n.folder === f || n.folder.startsWith(f + '/'))); if (made.includes(cur)) cur = null; };
  for (let i = 0; i < L.length; i++) {
    if (stop()) { undo(); return null; }
    const n = L[i], B = brBlocks(n, W), out = [];
    for (const b of B) {
      if (!b.fs) { out.push(b); continue; }
      const { fs, ...r } = b, t = [];
      for (const f of fs) { const x = await brAsset(f, R); if (x) t.push(x); }
      if (t.length) out.push({ ...r, text: t.join(' ') });
    }
    const tags = [...new Set((n.tags || []).map(brTag).filter(x => /\p{L}/u.test(x)))];
    if (tags.length) out.unshift({ text: tags.map(t => '#' + t).join(' '), indent: 0 });
    const N = mkNote([n.title || LX('Sin título', 'Untitled'), ...(out.length ? out : [''])], { folder: dir(n.folder), pinned: !!n.pin, t: n.t || n.u || Date.now() });
    N.updated = N.ed = Math.max(n.u || 0, n.t || 0) || N.created;
    if (n.arch) N.arch = true;
    if (n.fm) setProps(N, n.fm);
    N.src = brKey(R, n);
    made.push(N.id);
    tell(i + 1, L.length);
    if (!(i % 8)) await brTick();
  }
  // para el resto de dispositivos, son cambios de ahora; aquí, cada una con su fecha
  for (const id of made) S.notes[id].updated = Date.now();
  save();
  return { made, undo, old: R.notes.length - L.length };
}
