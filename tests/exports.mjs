// Small copies of what other note apps export, to try the import with them.
import { deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const u16 = (n) => { const b = Buffer.alloc(2); b.writeUInt16LE(n); return b; }, u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; };
export function zip(files) {
  const L = [], C = [];
  let at = 0;
  for (const [name, data, store] of files) {
    const n = Buffer.from(name), d = Buffer.isBuffer(data) ? data : Buffer.from(data), z = store ? d : deflateRawSync(d), h = Buffer.concat([u16(20), u16(0x800), u16(store ? 0 : 8), u16(0), u16(0x5d9a), u32(0), u32(z.length), u32(d.length), u16(n.length), u16(0)]);
    L.push(u32(0x04034b50), h, n, z);
    C.push(u32(0x02014b50), u16(20), h, u16(0), u16(0), u16(0), u32(0), u32(at), n);
    at += 30 + n.length + z.length;
  }
  const c = Buffer.concat(C);
  return Buffer.concat([...L, c, u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(c.length), u32(at), u16(0)]);
}
export const tar = (files) => Buffer.concat([...files.flatMap(([name, data]) => {
  const d = Buffer.isBuffer(data) ? data : Buffer.from(data), h = Buffer.alloc(512);
  h.write(name, 0); h.write('0000644\0', 100); h.write(d.length.toString(8).padStart(11, '0') + '\0', 124); h.write('14000000000\0', 136); h.write('0', 156); h.write('ustar\0' + '00', 257);
  return [h, d, Buffer.alloc((512 - (d.length % 512)) % 512)];
}), Buffer.alloc(1024)]);

export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8Dwn4GBgYkBCphgDAAhHgMBs5dM1wAAAABJRU5ErkJggg==', 'base64');
export const PDF = Buffer.from('%PDF-1.4\n%fake\n');
const H = (c) => c.repeat(32), id = { trip: H('a'), hotel: H('b'), tasks: H('c'), row: H('d') };

/** A workspace: a page with one inside, a picture, a file, a box, a toggle and a database with a page. */
export const notion = () => {
  const root = 'Export-1b2c3d4e/Private & Shared/';
  const inner = zip([
    [`${root}Trip to Rome ${id.trip}.md`, `# Trip to Rome\n\nWe leave on **Friday**. See [Hotel](Trip%20to%20Rome%20${id.trip}/Hotel%20${id.hotel}.md) and [Tasks](Tasks%20${id.tasks}.csv).\n\n<aside>\n💡 Take the passport\n\n</aside>\n\n- [x]  Buy tickets\n- [ ]  Pack\n    - Shoes\n\n![Colosseum](Trip%20to%20Rome%20${id.trip}/image%20(1).png)\n\n[ticket.pdf](Trip%20to%20Rome%20${id.trip}/ticket.pdf)\n\n\`\`\`js\nconst a = "![no](x.png)";\n\`\`\`\n\n[Map](https://example.com/map_(rome))\n`],
    [`${root}Trip to Rome ${id.trip}/Hotel ${id.hotel}.md`, '# Hotel\n\nCheck in at 3. Back to [Trip to Rome](../Trip%20to%20Rome%20' + id.trip + '.md)\n'],
    [`${root}Trip to Rome ${id.trip}/image (1).png`, PNG], [`${root}Trip to Rome ${id.trip}/ticket.pdf`, PDF],
    [`${root}Tasks ${id.tasks}.csv`, '\ufeffName,Status\nBook museum,Done\n'],
    [`${root}Tasks ${id.tasks}_all.csv`, '\ufeffName,Status,Notes\nBook museum,Done,"Two, please"\nFind | bar,To do,"line one\nline two"\n'],
    [`${root}Tasks/Book museum ${id.row}.md`, '# Book museum\n\nStatus: Done\n\nAt ten\n'],
  ]);
  return zip([['Export-Part-1.zip', inner, true]]);
};
const us = (s) => Date.parse(s) * 1000;
export const keep = () => zip([
  ['Takeout/Keep/Shopping.json', JSON.stringify({ color: 'DEFAULT', isTrashed: false, isPinned: true, isArchived: false, listContent: [{ text: 'Milk', isChecked: true }, { text: 'Bread', isChecked: false }], title: 'Shopping', labels: [{ name: 'At home' }], userEditedTimestampUsec: us('2024-03-05T10:00:00Z'), createdTimestampUsec: us('2024-03-01T10:00:00Z') })],
  ['Takeout/Keep/Shopping.html', '<html><body>Shopping</body></html>'],
  ['Takeout/Keep/2023-01-01.json', JSON.stringify({ isTrashed: false, isPinned: false, isArchived: true, textContent: 'Wifi of the flat\nclave: 1234', title: '', attachments: [{ filePath: 'photo1.jpeg', mimetype: 'image/jpeg' }], annotations: [{ url: 'https://example.com/a', title: 'A page' }], userEditedTimestampUsec: us('2023-01-01T10:00:00Z') })],
  ['Takeout/Keep/photo1.jpg', PNG],
  ['Takeout/Keep/old.json', JSON.stringify({ isTrashed: true, textContent: 'gone', title: 'Gone', userEditedTimestampUsec: us('2023-01-01T10:00:00Z') })],
  ['Takeout/Keep/Labels.txt', 'At home'], ['Takeout/archive_browser.html', '<html></html>'],
]);
export const enex = () => {
  const md5 = createHash('md5').update(PNG).digest('hex');
  return Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE en-export SYSTEM "http://xml.evernote.com/pub/evernote-export4.dtd">\n<en-export export-date="20240101T000000Z" application="Evernote">
<note><title>Recipe &amp; notes</title><created>20220510T083000Z</created><updated>20220611T083000Z</updated><tag>Cooking</tag><tag>To try</tag><note-attributes><source-url>https://example.com/recipe</source-url></note-attributes>
<content><![CDATA[<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE en-note SYSTEM "http://xml.evernote.com/pub/enml2.dtd"><en-note><h1>Steps</h1><div>Heat the <b>oven</b> &amp; wait</div><div><br/></div><ul><li><div>Flour</div></li><li><div>Eggs</div></li></ul><div><en-media hash="${md5}" type="image/png" /></div><div>After the photo</div><div><en-todo checked="true"/>Buy flour</div><ul style="--en-todo:true;"><li style="--en-checked:false;"><div>Clean up</div></li></ul><table><tr><td>A</td><td>B</td></tr><tr><td>1</td><td>2</td></tr></table></en-note>]]></content>
<resource><data encoding="base64">${PNG.toString('base64').replace(/(.{40})/g, '$1\n')}</data><mime>image/png</mime><resource-attributes><file-name>oven.png</file-name></resource-attributes></resource></note>
<note><title>Second</title><created>20210101T000000Z</created><content><![CDATA[<en-note><div>Just a line</div></en-note>]]></content></note></en-export>`);
};
export const jex = () => {
  const m = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n'), n1 = H('1'), n2 = H('2'), f = H('3'), g = H('4'), r = H('5'), t = H('6');
  return tar([
    [`${f}.md`, `Work\n\n${m({ id: f, parent_id: '', type_: 2 })}`], [`${g}.md`, `Clients\n\n${m({ id: g, parent_id: f, type_: 2 })}`],
    [`${n1}.md`, `Meeting\n\nSee [the other](:/${n2}) and\n\n![plan](:/${r})\n\n${m({ id: n1, parent_id: g, created_time: '2024-02-01T09:00:00.000Z', updated_time: '2024-02-02T09:00:00.000Z', is_todo: 0, markup_language: 1, type_: 1 })}`],
    [`${n2}.md`, `Call Ana\n\n${m({ id: n2, parent_id: f, created_time: '2024-02-01T09:00:00.000Z', updated_time: '2024-02-01T09:00:00.000Z', is_todo: 1, todo_completed: 0, markup_language: 1, type_: 1 })}`],
    [`${r}.md`, `plan.png\n\n${m({ id: r, mime: 'image/png', file_extension: 'png', type_: 4 })}`], [`resources/${r}.png`, PNG],
    [`${t}.md`, `urgent\n\n${m({ id: t, type_: 5 })}`], [`${H('7')}.md`, `${m({ id: H('7'), note_id: n1, tag_id: t, type_: 6 })}`.replace(/^/, '\n')],
  ]);
};
export const docx = () => {
  const p = (x, st = '') => `<w:p>${st ? `<w:pPr>${st}</w:pPr>` : ''}${x}</w:p>`, t = (x, pr = '') => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${x}</w:t></w:r>`, N = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"', li = (n, l) => `<w:numPr><w:ilvl w:val="${l}"/><w:numId w:val="${n}"/></w:numPr>`;
  return zip([
    ['[Content_Types].xml', '<Types/>'],
    ['word/document.xml', `<?xml version="1.0"?><w:document ${N}><w:body>${p(t('Report of May'), '<w:pStyle w:val="Ttulo1"/>')}${p(t('All ') + t('good', '<w:b/>') + t(' and ') + `<w:hyperlink r:id="rId9">${t('a link')}</w:hyperlink>`)}${p(t('Next'), '<w:pStyle w:val="Ttulo2"/>')}${p(t('one'), li(1, 0))}${p(t('two'), li(1, 0))}${p(t('dot'), li(2, 1))}<w:tbl><w:tr><w:tc>${p(t('X'))}</w:tc><w:tc>${p(t('Y'))}</w:tc></w:tr><w:tr><w:tc>${p(t('1'))}</w:tc><w:tc>${p(t('2'))}</w:tc></w:tr></w:tbl>${p('<w:r><w:drawing><a:blip r:embed="rId1"/></w:drawing></w:r>')}</w:body></w:document>`],
    ['word/_rels/document.xml.rels', '<Relationships><Relationship Id="rId1" Target="media/image1.png"/><Relationship Id="rId9" Target="https://example.com" TargetMode="External"/></Relationships>'],
    ['word/styles.xml', `<w:styles ${N}><w:style w:styleId="Ttulo1"><w:name w:val="heading 1"/></w:style><w:style w:styleId="Ttulo2"><w:name w:val="heading 2"/></w:style></w:styles>`],
    ['word/numbering.xml', `<w:numbering ${N}><w:abstractNum w:abstractNumId="0"><w:lvl><w:numFmt w:val="decimal"/></w:lvl></w:abstractNum><w:abstractNum w:abstractNumId="1"><w:lvl><w:numFmt w:val="bullet"/></w:lvl><w:lvl><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`],
    ['word/media/image1.png', PNG],
  ]);
};
export const vault = () => zip([
  ['Vault/.obsidian/app.json', '{}'], ['Vault/.trash/Old.md', 'old'],
  ['Vault/Daily.md', '---\ntags: [diary, me]\ncreated: 2024-01-02\n---\n# My day\n\nSaw [[People/Ana|Ana]] and [[Ideas]].\n\n![[Pasted image.png|300]]\n\n`![[no.png]]`\n'],
  ['Vault/People/Ana.md', 'A friend. #friends\n'], ['Vault/Ideas.md', '# Big ideas\n\n- one\n'], ['Vault/files/Pasted image.png', PNG],
]);
