<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" width="72" height="72" alt="Kerno logo">
  </picture>
</p>

<h1 align="center">Kerno</h1>

<p align="center">
  <b>You write. Kerno sorts it out.</b><br>
  Notes that put every task, date and idea where it belongs.<br>
  Free, with no account and no internet. On Windows, Linux and Android.
</p>

<p align="center">
  <a href="#download"><b>Download</b></a> ·
  <a href="https://spfdz.github.io/kerno/app/"><b>Try it in the browser</b></a> ·
  <a href="https://spfdz.github.io/kerno/">Website</a> ·
  <a href="README.es.md">Español</a>
</p>

<p align="center">
  <a href="https://github.com/spfdz/kerno/releases/latest"><img src="https://img.shields.io/github/v/release/spfdz/kerno?label=version&color=0071e3" alt="Latest version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-0071e3" alt="License: GPL-3.0"></a>
  <a href="https://github.com/spfdz/kerno/actions/workflows/ci.yml"><img src="https://github.com/spfdz/kerno/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
</p>

<p align="center">
  <a href="https://spfdz.github.io/kerno/"><img src="assets/film-en.gif" alt="Kerno in use: a line is written, its date goes to the calendar, a task is ticked and a question about a table is answered offline" width="860"></a>
</p>

<p align="center"><a href="https://spfdz.github.io/kerno/">Watch the 35-second film, with sound, on the website</a></p>

## Why Kerno

- **Nothing to file.** Write "Dinner with Marta on Friday at 21:00" in any note and it is on its day. Tasks go to your list, ideas to their place.
- **An assistant that stays at home.** KernoAI writes, summarises, translates and answers from your notes on your own device, with the wifi off. It is optional.
- **Only yours.** No account, no server, no ads, no telemetry. AES-256 encryption if you want it. Kerno only asks the internet whether there is a new version, and that can be turned off ([privacy](PRIVACY.md)).
- **It helps you remember.** Write `question :: answer` and it becomes a card that comes back just before you would forget it.

## Download

| | From the [latest release](https://github.com/spfdz/kerno/releases/latest) |
|---|---|
| **Windows** 10, 11 | `Kerno_x.y.z_x64-setup.exe` |
| **Android** 9 or newer | `Kerno_x.y.z_android.apk`. Open it on the phone and let your browser install apps when Android asks |
| **Linux** | `Kerno_x.y.z_amd64.AppImage` for any, `.deb` for Debian, Ubuntu and Mint, `.rpm` for Fedora and openSUSE |
| **Any browser** | [Open the web version](https://spfdz.github.io/kerno/app/), or download `index.html` and open it: one file, also from a USB stick. Without KernoAI or sync |

If Windows says "Windows protected your PC", choose **More info → Run anyway**: Kerno is not signed yet.

The apps tell you when there is a new version, and install it only if you ask. Your notes are files on your device, with a daily backup.

## What it does

### Home: everything that has a day

Today, the next seven days, a calendar, your tasks and your ideas, gathered from all your notes. Write or speak in it: "Tomorrow call Ana and buy bread, and on Thursday at five, dentist" is three things, each on its day.

<p align="center">
  <img src="assets/home-en.png" alt="Home: a line being written with its day already found, what is late, what is for today and the next seven days" width="860">
</p>

<details>
<summary>More about Home and tasks</summary>

- A calendar by month or by week. Drag anything to another day, and undo it with one click.
- Tasks that repeat: write "Take the bins out every Monday", tick it, and it is back on Monday.
- Reminders the day before, even with Kerno closed. Write `=2h=` or `=2d=` next to a task to change how long before.
- Quick note: a shortcut opens a small window over any program, and what you write there is a new note.
- Search that finds it even with a typo, with filters by folder, tag, date or content.
- Select several notes to pin, move, archive or delete them at once, or to start a chat about them.
- Two modes with the same notes: Full and Simple. Turn any piece on or off; nothing is deleted.

</details>

### Writing: a page that keeps up with you

Kerno opens on a blank note. Type `/` for headings, tasks, tables, charts, code and formulas, or use Markdown as you write. If you close it without typing, the note disappears.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-en-dark.png">
    <img src="assets/hero-en-light.png" alt="A project note with a table and a chart, and the sidebar open" width="860">
  </picture>
</p>

<details>
<summary>More about writing</summary>

- Select text across paragraphs, lists and tables and delete, copy, move or format it, like in any editor.
- Pictures: paste or drag as many as you like and they arrange themselves. Resize them, crop them or drop them beside the text.
- Smart typing: `->` becomes →, `@today` or `@friday` become dates. Press Backspace to undo any of them.
- Eight colours for the letters and eight for their background, kept in the PDF, in Markdown and when you copy.
- `Ctrl` and the wheel, or two fingers, to see a note as big as you need.
- Links between notes with `[[Note]]` and backlinks, `#tags`, folders inside folders, pinned notes and 360 icons drawn for Kerno.
- Reading mode, undo history, version history, trash with restore, find and replace.

</details>

### Tables, charts and templates

Tables that calculate, charts you change by touching them, and thirty-two templates that do the work, from the weekly to-dos to the monthly finances.

<p align="center">
  <img src="assets/charts-en.png" alt="A bar chart whose number is being changed on the bar itself, and a ring chart below" width="49%">
  <img src="assets/template-finances-en.png" alt="The monthly finances template: figures, expenses and budget that add up by themselves" width="49%">
</p>

<details>
<summary>More about tables, charts and templates</summary>

- Columns for text, numbers, money, dates, status, lists, checkboxes, stars and progress. Sort, filter and edit them in place.
- See any table as a board and move the cards from "To do" to "Done". Any row can open as its own note.
- Columns that add up another table, compare, or get a weighted average or a percentage, without writing formulas.
- Seven kinds of charts. Choose a drawing or just write "electricity 40, water 25"; then tap a bar and type. They can follow a table and show a target.
- Templates ask what they need and start the next week, month or year from the last one. Turn any note of yours into a template.

</details>

### KernoAI: your assistant, without the cloud

Ask your notes and see where each answer comes from. Dictate in 99 languages. Take the text out of a photo. All of it on your Windows, Linux or Android device, without internet.

<p align="center">
  <img src="assets/ask-en.png" alt="A question about a table, answered with the sum and the rows it comes from" width="49%">
  <img src="assets/dictate-en.png" alt="Dictating a note: the text appears while you speak" width="49%">
</p>

<details>
<summary>More about KernoAI</summary>

- `Ctrl+J` to write, fix, summarise, extract tasks, make tables and cards, or translate into twenty languages. Then ask for changes: "shorter", "in Spanish".
- `Ctrl+D` to dictate. It recognises the language by itself and understands orders such as "new task" or "new line". It turns recorded audio into text too.
- Chat about all your notes, or only the ones you choose. A change waits in the note, in grey, until you keep it or delete it.
- What your tables add up to, or what is on today, is worked out by Kerno itself, not guessed by the model.
- Receipts, posters, pages and handwriting: search finds what your photos say, and one tap puts the text in the note.
- You decide whether to install it. The models start at 190 MB for dictation and 1.1 GB for the assistant, and one button deletes them.

</details>

### On your phone and your computer

Point your phone at the code your computer shows. From then on both have the same notes, synced over your own wifi, encrypted, without an account or a server.

<p align="center">
  <img src="assets/devices-en.png" alt="Kerno on a tablet, with the list and the note side by side, and on two phones: a trip with its photos, and Home" width="860">
</p>

<details>
<summary>More about the phone and the tablet</summary>

- The Android app has KernoAI and dictation, reminders with Kerno closed, and your notes locked behind your fingerprint.
- Send it a text, a link or a photo from another app and it becomes a note.
- A layout of its own for each: a bar at the bottom and buttons right above the keyboard on a phone, the list and the note side by side on a tablet.

</details>

### Studying: what you write, you remember

Write `question :: answer`, or hide a detail with `{{…}}`, and Kerno asks you when it is time, with FSRS, the spaced-repetition algorithm that Anki also uses.

<p align="center">
  <img src="assets/review-en.png" alt="A flashcard with its answer and the four ways to rate it" width="860">
</p>

<details>
<summary>More about studying</summary>

- Practice exams from your cards, marked out of 10. What you miss comes back in today's review.
- Two-way cards with `:::`, answers of several lines, a memory target and an optional exam date.
- How likely you are to remember each card, streaks and the next seven days.

</details>

### Your notes come with you, and can leave

- **Bring them** from Notion, Google Keep, Evernote, Obsidian, Joplin, Word and more, with their photos, dates, tags and folders. You see what there is before anything is created, and it can be undone.
- **Take them** as Markdown, PDF or a `.zip` with everything, or in an encrypted backup.
- **Keep them as files.** On the computer, your notes can live in a folder of Markdown files, even one that Obsidian already uses.
- **Lock them** with a password for all of Kerno or only for the notes you choose, with AES-256-GCM.

## Keyboard shortcuts

Everything works without a mouse. `F1` shows them all.

<details>
<summary>The ones you will use most</summary>

| Action | Shortcut |
|---|---|
| Search everything | `Ctrl+K` |
| New note | `Alt+N` |
| Sidebar | `Ctrl+.` |
| Reading mode, review | `Alt+L`, `Alt+R` |
| KernoAI, dictate | `Ctrl+J`, `Ctrl+D` |
| Find and replace | `Ctrl+F` |
| Bold, italic, code | `Ctrl+B`, `Ctrl+I`, `Ctrl+E` |
| Strikethrough, highlight | `Ctrl+Shift+S`, `Ctrl+Shift+H` |
| Headings, normal text | `Ctrl+Shift+1/2/3`, `Ctrl+Shift+0` |
| See the note bigger, smaller, as it was | `Ctrl++`, `Ctrl+-`, `Ctrl+0` |
| Export to PDF | `Ctrl+P` |

In a browser on a Mac, use `⌘` instead of `Ctrl` and `⌥` instead of `Alt`.

</details>

## Build it yourself

The web version is one HTML file of about 2 MB (730 KB compressed), with its font and icons inside and no runtime dependencies. You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/spfdz/kerno.git
cd kerno
npm run build      # writes dist/index.html and docs/app/index.html
```

Open `dist/index.html` in your browser. To run the tests:

```bash
npm install
npx playwright install chromium
npm run check
npm test
```

The apps are made with [Tauri](https://tauri.app) and Rust, and GitHub builds the three of them together ([the workflow](.github/workflows/desktop.yml), [notes for Android](docs/android.md)).

<details>
<summary>Project layout</summary>

```
src/kerno.html                 the page: it says in which order the pieces go
src/app/, src/styles/          the app and how it looks, one file per topic
src/*.js                       Home, dates, charts, templates and icons
src/desktop.js                 what only the apps have: files, local AI, dictation, sync
src/android.js                 what a phone does in its own way
src/fonts/                     the Inter font (OFL) and the metrics used by the PDF export
ocr/                           what reads the text in photos (PP-OCRv6 on ONNX Runtime)
src-tauri/                     the apps for Windows, Linux and Android (Rust)
scripts/                       builds, checks, engines of KernoAI and the pictures of this page
tests/                         browser tests (Playwright)
docs/                          the website (GitHub Pages)
docs/app/                      the web version of Kerno
assets/                        logo, pictures and film of this page
```

</details>

## What comes next

- [x] Windows, Linux and Android
- [x] Sync between your devices over your own wifi
- [x] Bring your notes from other apps
- [ ] macOS and iPhone

## Contributing

Ideas, bug reports and pull requests are welcome: [open an issue](https://github.com/spfdz/kerno/issues) or read [CONTRIBUTING.md](CONTRIBUTING.md). For security problems, see [SECURITY.md](SECURITY.md).

If Kerno is useful to you, a star helps other people find it.

## License

Kerno is free software, released under the [GNU General Public License v3.0](LICENSE).
