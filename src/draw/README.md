# Drawing, not in the app yet

Drawings in a note and on photos, the whiteboard, notebooks to write by hand, writing on a PDF, tape, the recorded class and a
notebook next to a note. It works, but it is kept for after the launch, so nothing here is part of Kerno. The branch `dibujo` is
the last version with all of it in place.

Since then, folders have become notebooks with a cover (`src/books.js`), so the hand-written ones need another name, and their
colours (`NBC`) now live there.

To put it back:

1. In `src/kerno.html`, replace `/*@ nodraw.js */` with `/*@ draw/draw.js */` and `/*@ draw/objects.js */`, and add
   `notebook.js`, `pdfbook.js`, `cards.js`, `recall.js`, `split.js`, `lecture.js` and `library.js` after `/*@ modes.js */`.
2. Add the `.css` files of this folder to the styles.
3. `git diff dibujo -- src` shows each place in the rest of Kerno that called it: the menus of a photo, `/draw` and `/canvas`,
   the piece in `src/modes.js`, search, review, sharing and the PDF.
4. In `scripts/build.mjs`, add the Kalam font and copy `pdf/` to `desktop-ui/pdf`.
5. Move the `.spec.mjs` files to `tests/`.
