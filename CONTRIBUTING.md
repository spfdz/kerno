# Contributing to Kerno

Thanks for wanting to help. Kerno aims to stay fast, private and minimal, so every change is weighed against those three goals.

*¿Prefieres español? Puedes abrir issues y pull requests en español sin problema.*

## Before you start

- **Bugs:** open an issue with the steps to reproduce it, what you expected and what happened. Include your browser and operating system.
- **Ideas:** open an issue first so we can talk about it before you write code. Small, focused proposals are easier to accept.
- **Security issues:** do not open a public issue. See [SECURITY.md](SECURITY.md).

## Project rules

1. **No network.** Kerno must work fully offline. Do not add requests to external servers, CDNs, analytics or fonts loaded from the internet.
2. **No runtime dependencies.** The app is a single HTML file with no libraries. Development tools (tests, build scripts) are fine.
3. **Minimal interface.** New features should not add permanent clutter. Prefer the `/` menu, keyboard shortcuts and settings.
4. **Both languages.** Every visible text must be in Spanish and English: with `LX('español', 'English')`, or in the `I18N` dictionary in `src/app/i18n.js`.
5. **Light and dark mode.** Check every visual change in both.

## Development

```bash
npm install
npx playwright install chromium
npm run check   # checks that the JavaScript parses
npm run build   # writes dist/index.html and docs/app/index.html
npm test        # builds and runs the browser tests
```

The source is plain HTML, CSS and JavaScript, in one file per topic:

- `src/kerno.html` is the page. Each `/*@ file */` line is replaced by that file, so it also says in which order everything goes.
- `src/app/` is the app: the editor, tables, search, review, settings…
- `src/styles/` is how it looks.
- `src/*.js` are the larger pieces: Home, dates, charts, templates, icons, and what only the desktop app has (`desktop.js`, `dictation.js`, `know.js`).

Everything ends up in one scope, as if it were a single file: there are no imports. Edit what you need, run `npm run build` and open `dist/index.html` in your browser.

Commit the rebuilt `docs/app/index.html` together with your change, so the web demo stays up to date.

## Pull requests

- One change per pull request.
- Describe what changes for the user and how you tested it.
- Make sure `npm run check` and `npm test` pass.

By contributing, you agree that your contribution is released under the [GPL-3.0](LICENSE) license.
