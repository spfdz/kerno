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
  No account. No internet. One small file.
</p>

<p align="center">
  <a href="https://spfdz.github.io/kerno/"><b>Try the web demo</b></a> ·
  <a href="https://github.com/spfdz/kerno/releases">Download</a> ·
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-blue" alt="License: GPL-3.0"></a>
  <img src="https://img.shields.io/badge/works-offline-success" alt="Works offline">
  <img src="https://img.shields.io/badge/web%20demo-950%20KB-lightgrey" alt="Web demo: about 950 KB">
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
- **Study while you take notes.** Write `question :: answer` and it becomes a flashcard. Hide a detail with `{{…}}`. Kerno schedules reviews with **FSRS**, the modern spaced-repetition algorithm used by Anki, and asks you each card just before you would forget it.
- **Yours, and only yours.** No accounts, no servers, no telemetry. Everything stays on your device, with optional AES-256 encryption.

<p align="center">
  <img src="assets/demo.gif" alt="Writing a note with a callout, a flashcard and a task, then reviewing the card" width="760">
</p>

## Features

**Writing**
- Select text across paragraphs, lists and tables and delete, copy, move or format it, like in any editor.
- Type `/` for headings, tasks, callouts, code, tables, formulas and images.
- Markdown shortcuts as you type: `#`, `-`, `[]`, `>`, `---`, ` ``` `, `$$`.
- Smart typing: `->` becomes →, `@today` or `@friday` become dates, sentences start with a capital letter. Press Backspace to undo any of them.
- Links between notes with `[[Note]]` and backlinks, `#tags`, folders, pinned notes.
- Undo history, version history, trash with restore, find and replace.

**Tables, charts and templates**
- Tables with text, number, money, date, status, list, checkbox, star and progress columns. Sort, filter and edit them in place.
- Columns that calculate: add up another table, compare, get a weighted average or a percentage, without writing formulas.
- Dates in a table show up in Home, on their day, and any row can open as its own note.
- Seven kinds of charts that can follow a table and update by themselves. Save or copy any of them as an image.
- Ten templates that do the work: monthly finances, project, school year, habits, week, exam, lesson plan, goals, reading and trip. They ask what they need, and start the next month or week from the last one. Yours work the same way: turn any note into a template.

<p align="center">
  <img src="assets/template-finances-en.png" alt="The monthly finances template: figures, expenses and budget that add up by themselves" width="49%">
  <img src="assets/template-project-en.png" alt="The project template: tasks with owner and date, and the progress of each person" width="49%">
</p>

**Home**
- One place for what comes from all your notes: today and the next seven days, a calendar, your tasks and your ideas.
- Nothing to file. Write "Call Ana on Friday" in any note and it shows up on its day. Tick it in either place.

<p align="center">
  <img src="assets/home-en.png" alt="Home: what is late, what is for today and the next seven days, taken from every note" width="860">
</p>

**Studying**
- Cards with `::`, two-way cards with `:::`, multi-line answers and hidden details.
- FSRS scheduling with a memory target (80–95 %) and an optional exam date.
- Recall prediction on every card, streaks and a 7-day forecast.

**Keyboard first**
- Everything works without a mouse: `Ctrl+K` search, `Ctrl+.` sidebar, `Alt+N` new note, `Alt+R` review, `F1` for all shortcuts.

**Private and portable**
- Works fully offline. Optional password lock with AES-256-GCM.
- Encrypted backups, export to Markdown, PDF or a `.zip` of all notes, import from Obsidian.
- The web demo is a single HTML file of about 950 KB (around 330 KB when the browser downloads it compressed), with its font inside. The desktop app is built with Tauri and adds what a browser cannot offer: files on disk, local AI and sync between your computers.

<p align="center">
  <img src="assets/slash-en.png" alt="The command menu that opens with a slash" width="49%">
  <img src="assets/review-en.png" alt="A flashcard with its answer and the four ways to rate it" width="49%">
</p>

## Try it

- **Web demo:** <https://spfdz.github.io/kerno/>. Your notes are stored in your browser, on your device.
- **Offline copy:** download `index.html` from the [latest release](https://github.com/spfdz/kerno/releases) and open it in any modern browser. It works from a USB stick too.

> **Desktop app (Windows, beta):** download `Kerno_x.y.z_x64-setup.exe` from the [latest release](https://github.com/spfdz/kerno/releases). It saves your notes as files on your computer with a daily backup, can mirror every note as a Markdown file in a folder you choose, includes a local AI (Qwen3, runs offline) that you can install from the setup wizard, and syncs between your computers over wifi, end-to-end encrypted. macOS and Linux are next.

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| Search everything | `Ctrl+K` |
| New note | `Alt+N` |
| Sidebar | `Ctrl+.` |
| Writing / review | `Alt+R` |
| Find and replace | `Ctrl+F` |
| Bold, italic, code | `Ctrl+B`, `Ctrl+I`, `Ctrl+E` |
| Strikethrough, highlight | `Ctrl+Shift+S`, `Ctrl+Shift+H` |
| Headings, normal text | `Ctrl+Shift+1/2/3`, `Ctrl+Shift+0` |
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
src/kerno.html                 the app (HTML, CSS and JavaScript in one file)
src/desktop.js                 what only the desktop app has: files, local AI, sync
src/fonts/                     the Inter font (OFL) and the metrics used by the PDF export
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
- [ ] Split the source into modules
- [ ] Project website

## Contributing

Ideas, bug reports and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first. For security issues, see [SECURITY.md](SECURITY.md).

## License

Kerno is free software, released under the [GNU General Public License v3.0](LICENSE).
