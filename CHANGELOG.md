# Changelog

All notable changes to Kerno are documented in this file.

## [Unreleased]

## [0.6.3] - 2026-12-28

### Improved
- On the phone, the tabs of Home and Notes are one pill, and what is chosen slides from one to another. You can also drag it: it follows your finger and stays on the nearest one. With large letters they all still fit.

### Fixed
- The vibration was not felt on phones with the touch vibration of Android turned off. Now Kerno makes it itself, and Settings › General still turns it off.

## [0.6.2] - 2026-12-28

### New
- KernoAI looks after your phone. If it runs out of memory, goes far too slowly or the phone closes Kerno because of it, KernoAI is turned off and a window explains why. With the Precise model it offers the Fast one: it is downloaded and then the other is deleted. You can try again in Settings › KernoAI. If the phone gets too hot, KernoAI only pauses until it cools down.
- The phone vibrates, a little and only when it says something: touching the +, a menu that has opened because you held, a task that is done, something picked up or moved, dictation that starts to listen, a long answer that has arrived, a password that is not right. It follows the touch vibration of the phone and can be turned off in Settings › General.
- When there is a new version, Kerno tells you as you come in, with a window that says what is new and updates with one button. It does not interrupt you if you are writing, and "Not now" keeps it quiet for three days.

### Improved
- On the phone, Home, Notes and Review have no title at the top: the bar at the bottom already says where you are, and there is one more line for your things.
- Settings has a cog on the phone, the same one as on the computer: it looked like a sun.

### Fixed
- Letting go of the + as soon as its menu opened closed it again.
- The address of the website came out of its button in About Kerno. With very large letters, no words come out of their box in Settings any more.
- Escape closes a window that has only just opened.

## [0.6.1] - 2026-12-28

### New
- The first time you open Kerno it says that KernoAI and dictation are not installed yet, and offers the ones that suit your device best. You can install both, one or none, and if Kerno is closed halfway the download goes on the next time.
- When you hold a chat, you always see which one it is: its row is marked and, on the phone, the chat is shown above its menu.

### Fixed
- KernoAI no longer leaves dollar signs or codes in sums and formulas: it writes x + 3 = 8, and fractions are drawn. Chats you already had look right too.
- On the phone, inside a note there is only the note: the buttons to write come with the keyboard, and the bar at the bottom appears when you leave the note with the arrow. The web version does the same.

## [0.6.0] - 2026-12-27

### Kerno on Android
- The same Kerno, with its phone layout: tables, charts, templates, Home, review, chat and the text in your photos.
- KernoAI and dictation work on the phone itself, without internet.
- Reminders with Kerno closed, with a button to mark the task as done.
- Send anything to Kerno from another app: a text or a link becomes a note, photos too, and a file with notes is imported.
- Open Kerno with your fingerprint or your face instead of typing the password.
- It tells you when there is a new version and installs it if you ask.

### Kerno on Linux
- An AppImage for any system, and packages for Debian, Ubuntu, Mint, Fedora and openSUSE, with KernoAI, dictation, reminders and the quick note.

### Your notes on your phone and your computer
- The computer shows a code to scan: point your phone at it and both have the same notes from then on, over your own wifi and encrypted. Between two computers, the code is typed as before.

### New versions, with one button
- Kerno tells you when there is a new version. One button shows what is new, downloads it, checks that it is exactly the published file, saves everything and opens again on the same note.
- It only asks GitHub which version is the latest, and it can be turned off in Settings › About Kerno. The new privacy page says exactly when Kerno uses the internet.
- The installer waits for Kerno to finish closing before replacing it, and no longer brings back a desktop icon that you removed.

### Bring your notes from other apps
- Notion, Google Keep, Evernote, Obsidian, Joplin, Simplenote, Word, HTML, CSV and text: with their photos, files, dates, tags, folders, tables and the links between notes.
- You see what there is before anything is created, notes are not repeated if you bring them twice, and it can be undone.
- Drop the file anywhere on Kerno and it opens by itself.

## [0.5.14] - 2026-12-26

### All notes, with everything inside
- "All notes" now holds what is pinned, your folders and every note by date, on one page. In the sidebar, what is pinned appears by its name and the folders below it, and it all folds with an arrow.
- Pin a folder from its menu to keep it at the top.
- Choose several notes at once on that page, with the circles, Shift or Ctrl, to pin, move, archive or delete them, or drag them together to a folder.

## [0.5.13] - 2026-12-26

### Reading mode
- The switch at the top is now between writing and reading (Alt + L). Reading shows the note without its tools and without changing anything by accident: select and copy as on any page, follow links, fold sections, make photos bigger and tick tasks.
- Review stays in the sidebar, with the number of cards for today (Alt + R).

### Fixed
- With the chat open, after closing a window the cursor went to the note behind it. Now it goes back to the chat.
- After updating from an earlier version, the bar of Windows was still on top of the new one. Now there is only one.
- If Kerno was closed in full screen, it opens in full screen and its button goes back to the window.

## [0.5.12] - 2026-12-26

### A new logo
- Kerno has a new logo: a K made of a spine and two open sheets. It is in the app, in the icon, in the installer and on the website, with its own blues for light and for dark.

### One bar at the top
- The bar of the window and the one of Kerno are now the same: menu, sidebar, back and forward on the left; add, search, KernoAI and dictate in the middle; writing or review, shortcuts and light or dark on the right. Drag it from any gap to move the window, or double-click it to make it bigger.
- Go back and forward between your notes, Home, Review and the chat with the arrows, with Alt + ← and Alt + →, or with the side buttons of the mouse.
- The menu has a new note, import, export, print, backups, settings and help.
- Print a note as you see it, always on white and without the buttons.

### Chats
- Your chats are on the right, in a narrower column that opens by itself with KernoAI. The button next to the window ones opens and closes it.

### Folders inside folders
- Put a folder inside another as many times as you need: with the new button inside each folder, from its menu, or dragging one onto another. It opens to receive it, and everything it had goes with it.
- Drag them to put them in the order you want, on the page of folders, in the sidebar and, holding them down, on the phone. "Sort from A to Z" is in their menu.
- Drag a folder onto the arrow at the top, or onto "Folders" in the sidebar, to take it out. Everything can be undone.
- With linked devices, a folder that was moved, renamed or deleted no longer comes back empty.

### Installer
- The installer and the uninstaller have a new design, in Spanish and in English.

## [0.5.11] - 2026-12-26

### Text in photos
- Phone numbers and other long numbers keep their spaces with more kinds of letter: 612 345 678 no longer turns into 612 345678.

### Fixed
- On the phone, the first tap right after opening Kerno could be ignored on Home.

## [0.5.10] - 2026-12-26

### Two ways to use Kerno: Full and Simple
- Choose one in the welcome, and change it whenever you want in Settings, in the menu or by typing "mode" in Search. Each has its own start and its own way of working, with the same notes.
- Then turn each piece on or off: tasks and calendar, review, templates, folders, KernoAI, dictation, more blocks, ideas and tags. Turning something off deletes nothing.

### Simple: open it and write
- Kerno opens on a page: the one you were writing if you are back soon, a new one if not. Empty pages are never saved.
- Your notes go by dates: pinned, today, yesterday, the last 7 and 30 days, and then by month, with a small picture when they have one. The title is also the menu of your folders.
- One tap on the microphone and you are dictating a new note, which takes its first sentence as its title. The buttons over the keyboard are only the ones for every day.
- What there is for today, tasks and cards, is a single line, and only on the days there is something. On a computer everything fits in one column, which closes to leave only the page.

### Jot something down from any program
- Turn it on in Settings, in "Quick note": Ctrl + Alt + Space opens a small window over whatever you are doing. Write, press Enter, and it is a new note.
- While it is on, Kerno stays next to the clock when you close it, and it can be ready when the computer starts. It is off until you turn it on.

### Reminders on the computer
- Kerno reminds you a day before each task and each date, with a Windows notification that has “Done” and “Move to tomorrow”. If the task has no time, it tells you when you start using the computer that day.
- Write how long before next to a task: `=2h=`, `=2d=`, `=30m=`, `=1w=`, several at once, or `=no=`. In the note it is a small label, and you can also choose it in the menu of the task.
- It works with the window closed: Kerno stays next to the clock and can be ready when the computer starts. It asks you once, and it is off until you say yes. If the computer was off at that time, it tells you when you turn it on.
- Three or more at once are a single notification, and what is in a protected note is never shown.

### Leave a task for tomorrow
- On the phone, slide a task to the left in Home and it goes to tomorrow; to the right, it is done. On a computer, the arrow that shows with the mouse does the same.

### Folders
- Folders look like folders: with their icon in front, their name below, and sheets showing when they have notes. The ones you had are there already, with the same notes.
- Open one and it stays open at the top while its sheets come out and become its notes. Go back and they go in again as it closes.
- On a phone or a tablet they are in Notes, with the loose notes below. "All" still shows every note. On a computer they have a page of their own, and a small folder in the sidebar.
- Write a new note inside, add the ones you already have, or take one out: always with Undo. On a computer you can also drag them.
- A folder can hold other ones. Deleting it never deletes its notes: they stay loose.

### A better search
- Each note comes once, with the lines where it is. Touch a line and you go to it, with the words marked and arrows to go through the rest.
- It finds a word with a typo, with or without accents, and in singular or plural. When it changes a word, it says so. The words can be in different places of the note.
- Filter with one touch by folder, tag, date or what the note contains: open tasks, photos, tables, charts, recordings, files or cards. What you wrote before, `#tag`, `in:folder` or `"exact phrase"`, still works.
- What fits best comes first: the title, then whole words, then the recent. Folders show up too, and if it is only in the trash, it tells you.

### Your chats, in order
- Every conversation with KernoAI is kept in a list: the pinned ones first and the rest by date. On a computer it is a column beside the conversation, which you can hide; on a phone, a page of the chat.
- KernoAI gives each one a short name after the first answer. You can change it, and yours always stays.
- Pin, archive, delete with Undo, or keep a whole chat in a note. On a phone, slide to the right to pin and to the left to archive or delete, as with notes.
- Search in the names and in everything that was said, also with a typo, and open the chat right where it is.
- They are no longer limited to sixty.

### Practice exams
- An exam from your own cards, with no internet and no AI: choose between four answers, write them, or both. One note or all of them, with or without a time limit, marked as you go or at the end.
- A mark out of 10, what you missed with its right answer, and how your last exams went. What you missed goes back to today’s review.
- When you write, a missing accent or a typo is not a mistake, but a different number is. If yours was right too, say so.

### Tasks that repeat
- Write it as you would say it: "Take the bins out every Monday", "Pay the rent on the 1st of every month", "Water the plants every three days", "Gym on Tuesdays and Thursdays". Kerno understands it in English and Spanish.
- Tick it and it stays ticked, saying when it is back. When you open Kerno again, or the next day, the next time is in its place: one line in your note, not a growing list. Touch it again and it is not done; no time is ever skipped by mistake.
- Do it before its day and it counts for that day. If you missed it, it stays in Today until you do it.
- Touch its date to choose how often without writing it: every day, Monday to Friday, every week, every two weeks, every month, every year, or the days you want.
- The calendar shows the next times and the days you did it.
- Touch its date to see the days you did it and how many times.

### A chat with your notes
- Kerno's AI is now called KernoAI, the same name everywhere.
- Chat, in the bar of the phone, or "Ask KernoAI" in the sidebar of a computer, opens a conversation with your notes: all of them, or the notes and folders you choose. It answers and says which notes it comes from.
- Ask for a change, "add buying bread" or "fix the spelling", and it is left ready in the note, in grey: keep both, replace or delete. Nothing changes until you decide, and there is a button to go and see it.
- It can write a new note, and any answer can be put in a note.
- The answer comes in word by word, at an even pace, and the page follows it without jumps.
- Kerno's face is alive: a filled, liquid little body that follows your finger with its eyes. Tap it and each time it does something else, always to the end and at its own pace (peeks out in big square blocks, writes a line and picks it up, melts, splashes), or pull it with your finger and it stretches and snaps back. While it thinks it is a small lava lamp, and beside an answer it melts. With reduced motion it stays still.
- KernoAI works inside the note, right where the result will be, and no longer in a pop-up: its face shows what it is doing (a magnifying glass while it searches, the lines it is writing, the dots of someone about to answer), the text appears word by word in grey and you decide at the end: replace, keep both, keep it or delete it. You can go on writing or open another note, and what it did waits for you in its place. When only some words of a line are selected, only those change.
- Conversations are kept on your device; go back to any of them, or delete them.
- KernoAI in a note has a Chat tab to go on talking about that note.

### The text in your photos
- Kerno reads what your photos say, by itself and on your device: a receipt, a poster, a page of a book, a screenshot, a note written by hand, and also photos taken sideways or upside down.
- Search finds it, tells you that it is in a photo and shows you where.
- "Text in the photo" copies it or puts it in the note, joining the lines of each paragraph. The products and prices of a receipt become a table.
- KernoAI takes it into account when you ask about your notes.
- With a protected note, what its photos say is encrypted too. It can be turned off in Settings.

### Several notes at once
- Choose "Select notes" in the list and tap the ones you want, or drag along the circles to mark many in one go. On a computer, Ctrl and click, or Shift and click for all in between.
- Pin, move, archive, trash or open a chat about them, all at once and always with Undo. What you have chosen stays chosen when you change folder.

### Colour
- Give colour to the letters or to their background: eight of each, chosen so they read well in light and in dark. Select some text and touch the A with a coloured line, on the bar of the computer or of the phone.
- With nothing selected, the colour is for what you write next. `Alt+C` uses the last colour again, and the menu of a line gives colour to all of it.
- You see the colours while you write, and there are no marks in your text: each letter keeps its colour when you split a line, join two, fix a word or paste it elsewhere.
- Colours are kept in the PDF, in Markdown and when you copy to another app.

### Notes with a password
- "Protect with a password", in the menu of a note: without the password only its title can be seen. What it says is not in search, Home, Review, the chat or the lists, open or closed.
- The password is used by itself for the next notes you protect, without asking again; or choose one for each note in Settings. They lock when you close Kerno, after 5 minutes without using it, or when you want, with "Lock now": the padlock is open until then.
- The text, the pictures, the files and the history of the note are encrypted on your device (AES-256-GCM), and also when they go to your other computer. The file it had in your Markdown folder is deleted.
- Change the password or remove it whenever you like, also from the list and without opening the note. If you forget it, nobody can recover it.

### On the phone
- The chat with your notes has its place in the bar at the bottom, and search is the magnifying glass on Home, with an arrow to go back.
- The letter options (kind of line, bold, lists and colour), in Aa, open in the place of the keyboard, like those of the + button, and stay there for several changes. Touch the text, or the button again, and the keyboard is back.

### Boards
- See any table as a board: each row is a card and each status, a column. "Board" is under the table, and "Table" takes you back; it is the same data, so charts, Home and filters go on working.
- Hold a card and move it with your finger, or drag it with the mouse. Near the edge, the next column comes. With the keyboard, `Alt` and the arrows.
- Touch a card to change everything in it, or to make it a note of its own. Write new cards one after another in the column you want.
- Add, rename, move and remove columns, or let another column of the table make them: who does it, the priority…
- Start one from scratch with `/board`, or with the + button.

### Swipe the list and archive
- On a phone and a tablet, swipe a note in the list: to the right it is pinned; to the left you have Archive and Trash. Nothing is deleted by the gesture alone, and there is always Undo.
- Archive a note to put it away without deleting it: it leaves the lists, Home and Review. It is in Archived, and it is still found when you search.
- Pinning or archiving no longer changes the date of a note or its place in the list.

### Fixed
- Tasks no longer look crossed out while several lines are selected, and crossed-out text is seen in a task.
- Writing in a very long note is as fast as in a short one, and so is opening it or opening Home with thousands of notes.
- What you write is never translated: the names of notes, folders, tags and tasks stay as you wrote them when Kerno is in English.
- The questions of a template stay in sight over the keyboard of a phone.
- The shortcuts work from anywhere: they close what is open and take you there.
- The back button of a phone goes back one step in Settings and in the templates.
- `_italic_`, `__bold__` and `***both***` work, also when pasting, and lists that start with `+`, `*` or `1)`.
- An empty table says so and shows where to write.
- Home no longer squeezes when the list of notes is open.
- With the keyboard open on a phone, the buttons of a window work at the first touch.
- With large letters, the note no longer scrolls too far while you write a long line.
- Text beside a picture: choosing it leaves a line to write, and the text always stays in its column, the same when writing and when reading.
- The buttons over the keyboard come up and go down with it.
- Changing between light and dark is smooth on a phone too.
- Notices fit in one row, also with large letters.
- Moving a note to a folder can be undone, and "New folder" there moves it straight away.
- The figures in the preview of a note no longer overlap with large letters.
- The names in the picture menu no longer overlap with large letters, and each one says where the text goes.

## [0.5.9] - Unreleased

Kerno on your phone and on your tablet, your pictures inside your notes, and thirty-two templates that do the work.

### Writing
- The + button adds anything to a note: a chart, a table, pictures, a task, progress or a template, each one with its drawing. On a computer it is at the top; on a phone and a tablet, on the bar over the keyboard, and what you can add takes the place of the keyboard.
- Write without seeing marks: a task, a list, a heading or a quote looks the same while you write it as when you read it.
- A note with only a title tells you what to do next.

### On a phone
- A bar at the bottom for what you use most: Home, Notes, Review, Search and, in the middle, a new note. Each screen fills the phone, and going back undoes one step at a time.
- While you write, the buttons sit right above the keyboard: add something, the AI, task, list, format, picture, chart, table, voice, undo and redo, indent, a day, a link, and moving or deleting the line. Slide the bar to see them all.
- The AI opens in the place of those buttons, and its arrow brings them back with the keyboard still open.
- Menus and windows come up from the bottom, never under the keyboard, and close by sliding them down.
- Hold a note in the list to see what matters in it now: its figures, what is left to do, what comes next or its first lines. You can tick a task there without opening the note.
- Tables use the width better, and everything can be pressed with a finger, also the small things.

### On a tablet
- A layout of its own: a bar on the left, and the list and the note side by side. The list can be put away.
- Menus open next to what you touch, and a chart is changed without covering the note.

### Pictures
- Paste, drag or choose several at once: they arrange themselves in a grid. Or choose one big and the rest small, a row or a column.
- Touch a picture to see its blue frame, and pull a corner to change its size. Touch it again to see it large.
- Drag it anywhere: between two lines, next to another picture, or beside the text, which flows around it.
- Crop, rotate, add a caption, and go back to the original whenever you like. The PDF and Markdown files keep it all.

### Charts
- Make one in two touches: press +, then Chart, and choose from seven drawings by what you want to show. Or write "electricity 40, water 25" and it is done.
- Touch a chart to change its data in a panel, with the drawing in view: names, numbers and colours, without a single formula. The figures of a table are chosen from a list.

### Icons
- 120 more for your notes and folders, 360 in all: animals, fruit, sports, faces, symbols, things of the house and of work.

### Templates
- Thirty-two, and you see each one, filled with examples, before you choose it.
- Day to day: weekly and monthly to-dos, weekly plan, habits and a monthly journal with the curve of your mood.
- Home and family: weekly menu, a shopping list that sorts itself by aisle, chores whose turns rotate, family, recipe, birthdays and gifts, party, pet and car.
- Personal life: finances, subscriptions, yearly goals, trip, reading, workouts, health, and a comparison that helps you decide what to buy.
- Study and work: school year, exam, lesson, thesis, languages, project, meeting, invoices, time sheet and job search.
- In a table, what is overdue says how late it is, and what is done or rejected leaves Home.
- "Untick everything" (`/untick`, or in the note menu) leaves a list ready to be used again.

### Speaking
- Speak in Home: "tomorrow I have to call Ana and buy bread, and on Thursday at five, dentist". Each thing you say becomes its own line, on its day, without opening a note, and without the "I have to" or the "remind me to".
- From any note, ask the assistant: "remind me to call Ana tomorrow and buy bread". It is written down at once, without waiting for the AI, and can be undone.
- After a moment of silence, what you have said goes to its day and Kerno keeps listening. "Scratch that" takes the last one back, and the cross takes back everything you said that time.
- Typing works too: a line with two days becomes two things, and the field tells you how many it has found before you press Enter.
- Two orders in a row ("new line, scratch that") are both understood when dictating.

### Home
- Write what you have to do straight in Home: "Dentist on Thursday at 5". Kerno sees whether it is a task, an appointment or an idea, finds its day and keeps it in the note "To do". Opening Home and typing is enough, and a pasted list becomes one line each.
- The calendar can be seen by week, with every word, and the month uses the whole height of the window. In both, drag things from one day to another.
- Right-click a task to move it to tomorrow, to Monday or to any day. What is overdue goes to today in one go. Everything can be undone.
- Tasks are sorted into today, the next seven days, later and without a date. Very long lists open at once.

### Dates
- Click the date next to a line to change it: the rest of the sentence stays as you wrote it. The same small calendar chooses dates in tables, in Settings and with `/choose a day`.
- More ways to say when: "in two weeks", "Friday 22", "the 15th", "next week", "this weekend", "half past five", "at noon". "At 5" is five in the afternoon.
- A date with no year stays in the year it was written in, and words in quotes are not dates.

### Notes
- See a note bigger or smaller: `Ctrl` and the wheel, `Ctrl +` and `Ctrl −`, or two fingers. Text, tables, charts and pictures grow together, and nothing has to be moved sideways. It replaces the three text sizes.
- The lists say what each note is about: its first sentence, or what is in its table, instead of its tags.
- Review shows each deck with its icon and how much of it you know.
- Coloured boxes are written inside their box: the mark that makes them no longer shows.
- Searching finds the row of a table, and shows that row.

### Better
- A line that starts with its date is shown clean: "On Friday, call Ana" is "Call Ana", on Friday. It is also known as something to do.
- In a sentence with several dates, the first one counts: "call tomorrow about the January 15 appointment" is for tomorrow, and "holidays from 3 to 10 August" starts on the 3rd. If something "moves from Monday to Thursday", it is on Thursday.
- "1/2 cup", "score: 7/10" and "24/7" are no longer taken for dates, and a dinner "at 9" is in the evening.
- Charts and money columns understand thousands and millions: `28 k€`, `$3M`, `1.2 million`.
- The percentages of a ring chart add up to 100, and a tiny part is "<1%" instead of 0%.
- In Home, the menu of each row has its own column, in line with the field above.
- The lines of the quick guide no longer show up as tasks if you change the language after using it.
- Deleting a note from the list leaves you in Home or in Review, wherever you were, and what you see there is updated at once.
- A note left empty goes to the trash with what it said, in case it was a mistake.
- With thousands of notes, Kerno no longer pauses for a moment after opening: dates and tasks are looked for little by little. The same when a big folder comes in.
- With a Markdown folder, Kerno looks at your files as soon as it opens, and not only when you come back to its window.
- Markdown files keep everything: line breaks inside a paragraph, foldable sections under a list item, several blank lines inside code, and text that talks about HTML tags. Files with Windows line endings open clean.
- The properties that other apps write at the top of a Markdown file (tags, aliases, dates…) stay in the file when you edit the note in Kerno, and their tags count as tags of the note.

### Fixed
- Android keyboards: Enter in the middle of a word, deleting at the start of a line and the words the keyboard suggests no longer lose or repeat letters.
- Closing the keyboard with the back gesture also puts away the buttons that sit on it, when Kerno is open inside another app.
- `/divider` keeps the text of its line, and `/bold` on an empty line leaves no loose marks.
- With larger letters in Android, checkboxes, folding arrows, tips and the numbers of bar charts stay level with their text.
- Names in the first column of a table are no longer broken word by word.
- `Escape` leaves Review and the views without hiding the side bar.
- With two linked computers, a note changed on both before they met kept only the newest text. Now both versions are kept, side by side. The last change also wins when the clock of one computer is wrong, and a note brought back from the trash no longer goes back to it.
- Left open for days, Kerno kept showing the day it was opened. Now Home, the calendar and the dates in your notes move to the new day by themselves.
- In the browser, Kerno open in two tabs could write one over the other. Now the last one you open is in use, and the other one waits with a button to go on there.
- With a Markdown folder: writing in a note, closing Kerno and then changing the file with another program made a second copy of the note. Now the note takes the change.
- Changing the theme several times in a row could close the window.
- The first letters typed right after the welcome screen were lost if you were quick.
- If Kerno could not save when closing or locking, an empty note that was open stopped responding.
- The number next to Home counted appointments that were already over.
- The `/` menu could cover the line being written near the bottom of the window.
- In a narrow window, the logo was drawn over the search button; in Settings, long choices ran under their arrow.
- `Escape` closes the chart panel, wherever you touched last.

### For contributors
- The source is now in one file per topic, instead of one very long file, so that it is easier to read and to change. The app is the same: one file, with nothing to install.
- Styles and functions that nothing used are gone.

## [0.5.8] - Unreleased

Charts you make and change by touching them.

- `/chart` puts a chart in the note, ready to write in: a name, a number, Enter. The drawing moves while you type.
- Touch a bar, a slice, a point or a number to change it. Titles, names and colours too. A sum such as `120+28` is worked out, and the unit of the others is added.
- New look for the seven types: the figure that sums them up on top, thin axes, colours that can be told apart with colour blindness, and their own tones in the dark theme.
- Several series in the same chart, in columns or in lines: income and spending, or three years. Long series are drawn as lines.
- A target line that you write on the chart, or a line for the average.
- A chart made from a table of expenses, hours or grades adds up the rows of each category (or averages them, for grades, weights and prices). Dates are put in order, and a month without data is no longer a zero.
- Charts are the same in the PDF, and as a picture: with the font, the background and a margin.

## [0.5.7] - Unreleased

240 icons for your notes and your folders.

- 184 new icons, and the 56 there were, redrawn: true curves, the same weight and centred, sharp at any size.
- They are in eleven themes and there is a search box that knows several words for each one, in English and Spanish. The last ones you used come first, and everything can be done with the keyboard.
- Folders have icons too: when you create one, when you rename it, or from its menu.
- The icon of a note shows in the list and in the search. To add one, move the mouse over the title, or type `/icon`.
- Folder icons are kept in the backups and travel between linked computers.

## [0.5.6] - Unreleased

Speak in any language, and ask for anything.

### Dictation (desktop)
- New voice engine: 99 languages, recognised by themselves, with punctuation. It replaces the 60 MB model.
- `Ctrl+D` or the microphone at the top: the text appears where the cursor is while you speak, also in the search box and in the AI panel. A long pause starts a new line, and a sentence cut by a short one is joined again.
- "New task", "new bullet", "new line" and "scratch that" are orders, in eight languages.
- Two sizes: Precise (574 MB, for computers with a graphics card) and Light (190 MB). The installer recommends one, and both can be deleted in Settings › Dictation.
- Recorded audio stays as audio until you ask to transcribe it. If something fails, the recording is kept in the note.

### Local AI (desktop)
- Questions about how Kerno works, what is on today or this week and what your tables add up to are answered by the program itself: at once and exactly. The first two also work without any model.
- Ask for changes to a result: "shorter", "in Spanish", "with an example". Questions to your notes can be followed up too.
- Translate a whole note into a new one that keeps its headings, tasks, tables and charts. Twenty languages.
- It writes in the language of the text in more than thirty languages, or in the one you ask for.
- In long notes it reads the parts that talk about your question instead of only the beginning.
- A result can become a new note.

### Tables and charts
- Lines inside a cell, columns you can resize, rows that move with Alt and the arrows, and arrow keys that walk from cell to cell. Pasting from a spreadsheet makes a table.
- Undo goes back cell by cell and never empties the table.
- Charts: negative values, percentages above 100 %, long names and many categories are drawn properly. Paste data straight into a chart, and it starts with the type that suits it best.
- Tables line up with the text on both sides.
- The total of a donut always fits inside it, and amounts keep the sign where the table has it: €640.00 or 640.00 €.

### Everything else
- PDF in every language: Chinese, Arabic, Russian, Greek… and arrows and emoji, which used to come out as question marks.
- Arabic and Hebrew start on the right, with their checkboxes and bullets.
- Notes no longer have covers.
- In the calendar, ticking a task no longer makes it disappear for a second.
- Dates like 2026-12-23 are recognised in the text, and in English the order of day and month follows the region: 12/01 is 12 January in London and 1 December in New York, in the text and in the tables.
- "The launch is on Friday" and "it moves to Friday" are dates, not definitions.

## [0.5.5] - 2026-12-23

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
