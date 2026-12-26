# What opens a PDF to write on it

Everything here comes from [PDF.js](https://github.com/mozilla/pdf.js) 6.4.299 (Mozilla) and is used as it is, on the device and with no internet. Kerno's part is `src/pdfbook.js`.

| File | What it is | Licence |
| --- | --- | --- |
| `pdf.js`, `pdf.worker.js` | The engine and its own thread (legacy build, minified) | Apache 2.0, `LICENSE-PDFjs.txt` |
| `cmaps/` | Tables for Chinese, Japanese and Korean text (Adobe) | BSD, in the folder |
| `standard_fonts/` | The fonts that a PDF may use without including them (Foxit and Liberation) | BSD and OFL, in the folder |
| `wasm/` | JPEG 2000, JBIG2 and colour profiles, common in scanned pages | In the folder |
