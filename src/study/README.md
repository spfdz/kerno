# Study mode, not in the app yet

Subjects, study sessions, explaining a topic in your own words, what you miss most and the cheat sheet. It works, but it is
kept out until it is planned better, so nothing here is part of Kerno.

It uses pieces of `src/draw/` (notebooks to write by hand, tape, the recorded class), so that has to come back first.

To put it back:

1. In `src/kerno.html`, replace `/*@ subjects.js */` with `/*@ study/study.js */`, `/*@ study/session.js */`,
   `/*@ study/library.js */` and `/*@ study/recall.js */`, take out `/*@ library.js */`, and add `/*@ study/modes.js */`
   after `/*@ modes.js */`.
2. Add `/*@ study/study.css */`, `/*@ study/library.css */` and `/*@ study/recall.css */` to the styles.
3. Add `/*@ study/desktop.js */` to `src/desktop.js`, before `/*@ know.js */`, and `st` and `subj` to `window.__kerno`.
4. Move `study.spec.mjs` to `tests/`.
