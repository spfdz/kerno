<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" width="72" height="72" alt="Kerno logo">
  </picture>
</p>

<h1 align="center">Kerno</h1>

<p align="center">
  <b>Notes that help you remember.</b><br>
  Fast, private, minimalist notes with built-in spaced repetition.<br>
  No account. No internet. The whole app is 32 MB.
</p>

<p align="center">
  <a href="https://spfdz.github.io/kerno/"><b>Try the web demo</b></a> ·
  <a href="https://github.com/spfdz/kerno/releases">Download</a> ·
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="License: GPL-3.0"></a>
  <img src="https://img.shields.io/badge/works-offline-success" alt="Works offline">
  <img src="https://img.shields.io/badge/web%20demo-1.4%20MB-lightgrey" alt="Web demo: about 1.4 MB">
  <a href="https://github.com/spfdz/kerno/actions/workflows/ci.yml"><img src="https://github.com/spfdz/kerno/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-en-dark.png">
    <img src="assets/hero-en-light.png" alt="Kerno with the sidebar open and a project note with a table and a chart" width="860">
  </picture>
</p>

## Why Kerno

Most note apps make you choose: a fast, clean place to write, or a serious tool to study. Kerno is both.

- **Open and write.** Kerno always opens on a blank note. If you close it without typing, it disappears.
- **Say it, and it is on its day.** "Tomorrow call Ana and buy bread, and on Thursday at five, dentist": three things, each on its own day, without filing anything.
- **Study while you take notes.** Write `question :: answer` and it becomes a flashcard. Hide a detail with `{{…}}`. Kerno schedules reviews with **FSRS**, the modern spaced-repetition algorithm used by Anki, and asks you each card just before you would forget it.
- **Yours, and only yours.** No accounts, no servers, no telemetry. Everything stays on your device, with optional AES-256 encryption.

<p align="center">
  <img src="assets/demo.gif" alt="Writing a note with a callout, a flashcard and a task, then reviewing the card" width="760">
</p>

## Features

**Writing**
- Select text across paragraphs, lists and tables and delete, copy, move or format it, like in any editor.
- Type `/` for headings, tasks, callouts, code, tables and formulas.
- Pictures: paste or drag as many as you like and they arrange themselves. Pull a corner to change the size, drop them beside the text, crop them.
- Markdown shortcuts as you type: `#`, `-`, `[]`, `>`, `---`, ` ``` `, `$$`.
- Smart typing: `->` becomes →, `@today` or `@friday` become dates, sentences start with a capital letter. Press Backspace to undo any of them.
- Colour for the letters or their background, eight of each, that you see while you write. They are kept in the PDF, in Markdown and when you copy.
- See a note as big as you need: `Ctrl` and the wheel, or two fingers. Text, tables and charts grow together.
- Links between notes with `[[Note]]` and backlinks, `#tags`, folders with the icon you choose, pinned notes, and 360 icons drawn for Kerno.
- Undo history, version history, trash with restore, find and replace.

**Tables, charts and templates**
- Tables with text, number, money, date, status, list, checkbox, star and progress columns. Sort, filter and edit them in place.
- See any table as a **board**: move the cards from "To do" to "Done" with your finger or the mouse, and open one to change everything in it. It is the same table, so charts and dates go on working.
- Columns that calculate: add up another table, compare, get a weighted average or a percentage, without writing formulas.
- Dates in a table show up in Home, on their day, and any row can open as its own note.
- Seven kinds of charts, made and changed by touching them. Press +, choose a drawing, or just write "electricity 40, water 25"; then tap a bar and type. They can follow a table, compare several series and show a target. Save or copy any of them as an image.
- Thirty-two templates that do the work, from weekly to-dos, the menu and the shopping list to finances, invoices, trips, exams and a thesis. You see each one before choosing it, they ask what they need, and they start the next week, month or year from the last one. Yours work the same way: turn any note into a template.

<p align="center">
  <img src="assets/charts-en.png" alt="A bar chart whose number is being changed on the bar itself, and a ring chart below" width="49%">
  <img src="assets/templates-en.png" alt="The template store: a small picture of each note, sorted by place" width="49%">
</p>

<p align="center">
  <img src="assets/template-finances-en.png" alt="The monthly finances template: figures, expenses and budget that add up by themselves" width="49%">
  <img src="assets/template-project-en.png" alt="The project template: tasks with owner and date, and the progress of each person" width="49%">
</p>

**Home**
- One place for what comes from all your notes: today and the next seven days, a calendar, your tasks and your ideas.
- Write in it, or speak: "Dentist on Thursday at 5". Kerno sees whether it is a task, an appointment or an idea, and when it is. Say several things at once and each goes to its day.
- **Tasks that repeat**: write "Take the bins out every Monday". Tick it, and it is back on Monday by itself.
- **Select several notes** to pin, move, archive or delete them at once, or to start a chat about them.
- **A search that finds it.** Even with a typo, with the lines where it is, filters by folder, tag, date or content, and arrows inside the note.
- **Swipe a note** in the list to pin it, archive it or delete it. What you archive leaves your lists and is still found when you search.
- Nothing to file. Write "Call Ana on Friday" in any note and it shows up on its day. Tick it in either place.
- A calendar by month or by week. Drag anything to another day, and undo it with one click.

<p align="center">
  <img src="assets/home-en.png" alt="Home: a line being written with its day already found, what is late, what is for today and the next seven days" width="860">
</p>

**As much or as little as you want**
- **Reminders.** A Windows notification the day before each task, even with Kerno’s window closed. Write `=2h=` or `=2d=` next to a task to change how long before.
- **Quick note.** A shortcut opens a small window over any program, and what you write there is a new note.
- Two modes with the same notes: Full and Simple (open it and write). Turn any piece on or off; nothing is deleted.

**On your phone and your tablet**
- The web version has its own layout for each: a bar at the bottom and buttons right above the keyboard on a phone, the list and the note side by side on a tablet.
- Hold a note to see what matters in it now, without opening it.

<p align="center">
  <img src="assets/devices-en.png" alt="Kerno on a tablet, with the list and the note side by side, and on two phones: a trip with its photos, and Home" width="860">
</p>

**Studying**
- Practice exams from your cards, marked out of 10. What you miss comes back in today’s review.
- Cards with `::`, two-way cards with `:::`, multi-line answers and hidden details.
- FSRS scheduling with a memory target (80–95 %) and an optional exam date.
- Recall prediction on every card, streaks and a 7-day forecast.

**KernoAI, the local AI (desktop app)**
- **Dictate in 99 languages.** Press `Ctrl+D` and speak: the text appears where the cursor is, with its punctuation. It recognises the language by itself and understands orders such as “new task” or “new line”. It turns recorded audio into text too.
- **Chat with your notes.** Ask about all of them, or about the notes and folders you choose, and see where each answer comes from. Ask for a change and it waits in the note, in grey, until you keep it, replace the old text or delete it.
- **Ask for what you need** with `Ctrl+J`: write, fix, summarise, extract tasks, make tables and cards, or translate a sentence or the whole note into twenty languages. Then ask for changes: “shorter”, “in Spanish”.
- **The text in your photos.** Kerno reads receipts, posters, pages and handwriting on your device: search finds them, and one tap puts the text in the note, with prices as a table.
- **Tell it to remember.** "Remind me to call Ana tomorrow and buy bread": two tasks, written down at once from any note.
- **Ask your notes.** It answers from what you wrote and tells you where it comes from. What your tables add up to, what is on today or how to do something in Kerno is answered by the program itself, at once and without mistakes.
- Everything runs offline, on your computer. It is optional: Kerno is 32 MB, and the models (from 190 MB for dictation and 1.1 GB for the assistant) are installed separately and deleted with one button.

<p align="center">
  <img src="assets/dictate-en.png" alt="Dictating a note: the text appears while you speak" width="49%">
  <img src="assets/ask-en.png" alt="A question about a table, answered with the sum and the rows it comes from" width="49%">
</p>

**Yours**
- Start with everything or only the essentials (Simple), and turn each piece on or off.

**Keyboard first**
- Everything works without a mouse: `Ctrl+K` search, `Ctrl+.` sidebar, `Alt+N` new note, `Alt+R` review, `F1` for all shortcuts.

**Private and portable**
- Works fully offline. Optional password for all of Kerno or only for the notes you choose, with AES-256-GCM.
- Encrypted backups, export to Markdown, PDF in any language or a `.zip` of all notes, import from Obsidian.
- In the desktop app, your notes can also live in a folder of Markdown files, even one that Obsidian already uses. What you change in one place shows up in the other, and the properties of your files stay as they were.
- The web demo is a single HTML file of about 1.4 MB (around 520 KB when the browser downloads it compressed), with its font and its icons inside. The desktop app is built with Tauri and adds what a browser cannot offer: files on disk, local AI and sync between your computers.

<p align="center">
  <img src="assets/slash-en.png" alt="The command menu that opens with a slash" width="49%">
  <img src="assets/review-en.png" alt="A flashcard with its answer and the four ways to rate it" width="49%">
</p>

## Try it

- **Web demo:** <https://spfdz.github.io/kerno/>. Your notes are stored in your browser, on your device.
- **Offline copy:** download `index.html` from the [latest release](https://github.com/spfdz/kerno/releases) and open it in any modern browser. It works from a USB stick too.

> **Desktop app (Windows, beta):** download `Kerno_x.y.z_x64-setup.exe` from the [latest release](https://github.com/spfdz/kerno/releases). It saves your notes as files on your computer with a daily backup, can mirror every note as a Markdown file in a folder you choose, is 32 MB, and syncs between your computers over wifi, end-to-end encrypted. macOS and Linux are next.

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Search everything | `Ctrl+K` |
| New note | `Alt+N` |
| Sidebar | `Ctrl+.` |
| Reading mode, review | `Alt+L`, `Alt+R` |
| Find and replace | `Ctrl+F` |
| Bold, italic, code | `Ctrl+B`, `Ctrl+I`, `Ctrl+E` |
| Strikethrough, highlight | `Ctrl+Shift+S`, `Ctrl+Shift+H` |
| Headings, normal text | `Ctrl+Shift+1/2/3`, `Ctrl+Shift+0` |
| KernoAI, dictate | `Ctrl+J`, `Ctrl+D` |
| See the note bigger, smaller, as it was | `Ctrl++`, `Ctrl+-`, `Ctrl+0` |
| Export to PDF | `Ctrl+P` |
| All shortcuts | `F1` |

On macOS use `⌘` instead of `Ctrl` and `⌥` instead of `Alt`.

## Build from source

Kerno has no runtime dependencies. You only need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/spfdz/kerno.git
cd kerno
npm run build      # writes dist/index.html and docs/app/index.html
```

Open `dist/index.html` in your browser.

To run the checks and the browser tests:

```bash
npm install
npx playwright install chromium
npm run check
npm test
```

### Project layout

```
src/kerno.html                 the page: it says in which order the pieces go
src/app/, src/styles/          the app and how it looks, one file per topic
src/*.js                       Home, dates, charts, templates and icons
src/desktop.js                 what only the desktop app has: files, local AI, dictation, sync
src/fonts/                     the Inter font (OFL) and the metrics used by the PDF export
ocr/                           what reads the text in photos (PP-OCRv6 on ONNX Runtime)
src-tauri/                     the desktop app (Rust)
scripts/build.mjs              builds the single-file app
scripts/check.mjs              checks that the JavaScript parses
scripts/screenshots.mjs        takes the pictures of this page
tests/                         browser tests (Playwright)
docs/index.html                the project website (GitHub Pages)
docs/app/                      the web demo
assets/                        logo, screenshots and demo GIF
```

## Roadmap

- [x] Windows desktop app: files on disk, Markdown folder, local AI, wifi sync
- [ ] macOS and Linux desktop apps
- [ ] Mobile apps, with the same sync over your own Wi-Fi
- [x] Split the source into one file per topic
- [x] Project website

## Contributing

Ideas, bug reports and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. For security issues, see [SECURITY.md](SECURITY.md).

## License

Kerno is free software, released under the [GNU General Public License v3.0](LICENSE).
