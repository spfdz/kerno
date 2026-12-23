# Changelog

All notable changes to Kerno are documented in this file.

## [0.5.5] - Unreleased

Nothing new to learn: what was already there, finished.

### Writing
- Select text across paragraphs, lists and tables with the mouse or the keyboard and delete it, type over it, copy it, move it or format it all at once. Undo brings it back.
- Copying keeps the format, inside Kerno and in other apps.
- Deleting next to an image, a table, a voice note or some code selects it instead of breaking it. Images, voice notes and files never show their code: they are renamed.
- The format bar has icons, and the messages that only repeated what you could see are gone.

### The first minutes
- One welcome screen and one short guide note that you try out as you read. No more sample notes, tasks or cards.

### Home
- "Today" is now Home, with four tabs: today, calendar, tasks and ideas.
- Today only shows what has a date: what is late, today and the next seven days. Undated tasks have their own place.
- The calendar shows what each day has, and the selected day at its side.
- Review opens from the sidebar, and its screen goes straight to the point.

### Settings
- Files, backups and exports are together. Nothing appears twice, and technical words are gone.
- Folders are always called folders.
- In English, the search window no longer mixes both languages.

### Local AI (desktop)
- Stop works at once, also while the AI is loading or reading a long text.
- Downloads check that there is enough space, try again by themselves when the connection drops, continue where they left off and verify the file. The progress is always in sight.
- Errors are explained in plain words, in your language.
- Stopping halfway through a long text no longer offers to replace all of it.
- Closing the recorder by accident keeps the recording.

## [0.5.4] - 2026-12-22

Templates that do the work, and an assistant with a face.

### Templates
- The ten templates are new: monthly finances, project, school year, habits, week, exam, lesson plan, yearly goals, reading and trip.
- They ask for what they need before creating the note (your income, your subjects, the exam date…) and leave everything ready. You can also start from an empty one.
- "Start next month" (or week, or year) creates the next note: bills, habits and unfinished tasks move on, expenses start at zero and the summary goes to the history. Any note can repeat like this, from its menu.
- Grey hints say what goes in each place, and disappear when you write. They are not printed.

### Tables that calculate
- New column types: money, list, stars, progress and calculated.
- A calculated column adds up another table, counts, subtracts, multiplies, gets a percentage or a weighted average. You choose it from a menu: there is nothing to write.
- Key figures come from the tables of the note, with a target if you want one.
- "New row" under every table. Dates of a table appear in Today and in the calendar, and can be ticked there.
- A row can open as its own note, linked both ways.
- Renaming a column does not break what depends on it.

### PDF
- Charts are drawn instead of printing their code, ticks are ticks, columns fit their content and long text is no longer cut.

### Local AI (desktop)
- Kerno's own agent replaces the sparkles icon. It blinks while it thinks.
- The panel has five clear functions: write, summarise, organise, ask and voice. The arrow keys move between them.
- Ask your notes from the search box, and record a voice note from the sidebar.

### Fixed
- In long notes the AI panel could open outside the window.
- A dialog could move the cursor back to its first field while you were already typing in the second one.
- A table edited from the Markdown folder keeps its column types.
- Duplicating a note keeps its icon, its cover and its links between tables and charts.
- Notes received from others only bring in what Kerno knows.

## [0.5.3] - Unreleased

A new look: calmer, easier to read, and nothing moves while you write.

### Writing
- Clicking on a block to edit it no longer moves the text or what is below it. Marks like `##` and `- ` hang in the margin.
- The text column is a little narrower, so long texts are easier to read. "Narrow" and "Wide" are still in Settings.
- The Inter font is now part of Kerno: it looks the same on every computer.

### Tables
- Words are never split and nothing is cut, also while editing and in small windows. If the columns do not fit, the table slides and its first column stays in place.
- Cells grow with their text while you type, and rows keep their height between reading and editing.
- Only horizontal lines, and status as a dot next to the text. The tools float under the table instead of pushing the note down.

### Sidebar
- Folders have an icon and subfolders are indented, so you can see what is inside what.
- Drag its edge to change the width; double-click to reset it. It steps aside in narrow windows and comes back when there is room.

### Local AI (desktop)
- One bar when you select text, with the AI first. The text it will change stays marked and the panel never covers it.
- It says what it is doing: getting ready, thinking or writing, with the seconds if it takes a while.
- Closing the panel or a tip gives you your selection back.

### Colours, charts, templates and review
- All text reaches a contrast of 4.5:1 in light and dark. Dark mode is a very dark grey instead of black.
- Your accent colour now reaches every button, link, date and selection, and all six are readable. Green, orange, violet and pink are slightly darker.
- Charts use one quiet colour per series. The bright colours are still there as the "Vivid" palette. Charts without a chosen palette change to the new colours.
- Templates: each one appears once, without labels or banners. Review: one line instead of six boxes.
- Animations are shorter and do not bounce.

### For developers
- A short scale of sizes, weights, corners, shadows, times and layers, and tests that keep it: contrast, cut cells and layout jumps (`tests/design.spec.mjs`).
- `npm run screenshots` takes the README pictures.

## [0.5.2] - Unreleased

### Tables
- Sort by any column: text, numbers, dates, status or checkboxes. Totals stay at the bottom.
- Filter to see only some rows. Nothing is deleted, and charts still count everything.
- Changing a column to "Date" no longer deletes texts that are not dates; "Checkbox" says so and can be undone.

### Charts
- A chart can follow a table in the note and update by itself. If the table is deleted, the chart keeps the last data.
- Save a chart as an image, or copy it to paste it in a presentation or an email.
- Fixed: 0,125 was read as 125; rings with more than 16 categories showed a wrong total (the rest is now "Others"); "Compare" ignored rows after the twelfth; one unit (€) spread to every key figure.

### Templates
- "My templates": create one from any note, edit it, rename it, duplicate it (also Kerno's own) and delete it, with undo.
- Your templates keep column types, the note icon, folded sections and linked charts.
- Duplicating a note keeps its icon and cover.

## [0.5.1] - Unreleased

This version is about one thing: never losing what you write.

### Fixed: your notes
- Text typed just before closing the app was lost. Kerno now waits until everything is saved, and tells you if it cannot.
- A damaged notes file made Kerno start empty and overwrite your notes. It now opens the last good copy, says which one it is and keeps the damaged file.
- If the notes cannot be read (an antivirus, a missing permission), Kerno says so and does not touch them.
- A damaged images file could take every image with it. Each image is now its own file.
- Writing without a pause was never saved. It is now saved every few seconds.
- When saving fails (a full disk, for example) a bar stays on screen, Kerno keeps trying and you can save a copy somewhere else.
- Turning on the password left readable backups behind for two weeks. They are now deleted.
- "Erase everything" left the backups behind.
- Locking Kerno after a failed save lost the latest changes.

### Fixed: the Markdown folder
- Changing a note in Kerno and in another editor at the same time silently lost one of the two. Both are now kept.
- Renaming or moving a file outside Kerno created a new note and lost its review progress.
- If many files disappear at once (an unplugged drive, a cloud folder still syncing) Kerno asks instead of moving the notes to the trash.
- Kerno could overwrite a file of yours with the same name, or create the folder again after you moved it.
- Nested lists made with tabs, foldable sections and boxes with several lines come in as they were.

### Fixed: the editor
- Windows opened from Settings (password, encrypted backup, restore, erase everything) stayed hidden behind it, so those buttons seemed to do nothing.
- Changing "tomorrow" to "Friday" in an old note counted from the day it was first written.

### Added
- Automatic backups you can open from Settings → Backups: bring back single notes or the whole backup. One every half hour while you use Kerno, one a day for two weeks.

### Faster
- Only the lines that change are drawn again. In a note with 5,000 lines, a new line takes about 0.15 s instead of 1.3 s.
- With 2,000 notes the first one is on screen about seven times sooner.
- Undo keeps only what changes, so long sessions use much less memory.

## [0.2.0 – 0.5.0] - 2026-12-19 to 2026-12-20

- Desktop app for Windows: notes as files on your computer, a Markdown folder, F11 full screen and sync between your devices over your own wifi.
- Local AI: write, fix, translate, summarise, structure, executive summary, questions about your notes and voice notes turned into text. Nothing leaves the computer.
- Charts that keep their own data, column types in tables, ten templates and a new set of note icons.

## [0.1.0] - 2026-12-18

First public version.

### Writing
- Opens on a blank note that disappears if you write nothing.
- Block editor with headings, lists, tasks, quotes, callouts, code blocks with syntax colours, tables, formulas, images and toggles.
- `/` command menu, Markdown shortcuts, smart typography, automatic capitals and quick dates (`@today`, `@friday`).
- Links between notes with backlinks, tags, folders, pinned notes, templates, find and replace, undo and version history.

### Studying
- Flashcards (`::`, `:::`, multi-line) and hidden details (`{{…}}`).
- FSRS scheduling with a memory target and an optional exam date, recall prediction and review statistics.

### Organisation
- Sidebar with folders, tags and trash. Drag notes to reorder them, move them to a folder or throw them away.
- Keyboard navigation for the sidebar and lists.

### Privacy and data
- Works offline, no accounts. Optional password lock with AES-256-GCM.
- Encrypted backups, export to Markdown, PDF and `.zip`, import from Markdown.

### Interface
- Light and dark themes, English and Spanish, interactive onboarding and a "Start here" note.
