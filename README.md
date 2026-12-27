# Python Quest

A daily Python practice course for programmers working towards interview problems.

## Start the app

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The app bundles its own Python runtime. No server account, Python installation or API key is needed to practise.

## Learn

- Start on **Today** for a mix of reviews and new work. Finish five different drills, a stage boss or one interview challenge to earn a 50 XP daily bonus. Days use your device’s local date.
- **Roadmap** covers six Python foundations stages and nine interview stages. Solve a boss without hints to skip ahead. The earlier tasks stay available in **Practice**.
- Write a function named `solve` with the supplied parameters. **Run** (Ctrl or Cmd + Enter) checks two examples. **Submit** checks every case and saves the attempt. The judge checks output and types. It does not enforce a particular algorithm or complexity.
- **Solution** shows reference code, complexity estimates and a walkthrough of the first example. Hints and solutions flag the exercise as assisted. **Review** schedules related tasks at intervals of 1, 3, 7, 14 and 30 days.
- **Playground** runs standalone Python scripts. Use `print()` for output. Each run gets a fresh Pyodide worker and a five-second execution limit. Only run code you trust.
- **Progress** includes a calendar, submission history, achievements and JSON backup controls. Drafts and progress live in IndexedDB for the current browser and site address. Export a backup before clearing site data or changing devices, addresses or ports. Import replaces the current profile after confirmation.

## Verify

```sh
python tests/course.test.py
npm test
npm run build
npx playwright install chromium
npm run e2e
```

The Python check uses Python 3.11 or later. The Node tests run all reference solutions through Pyodide and exercise the scheduler. Playwright starts a local preview of the production build. Set `PW_CHANNEL=msedge` to use an installed Edge browser, or `PW_DEV=1` to exercise the development server.

## Project layout

- `course/` contains the 15 numbered JSON stages and linked list helpers. Each group shares input cases across three exercises. Keep stage, group and exercise order stable because saved progress uses those positions as IDs.
- `src/progress.ts` and `src/storage.ts` handle scheduling, rewards and backups.
- `src/Practice.tsx`, `src/Editor.tsx`, `src/python.worker.ts` and `src/judge.py` provide the editor, test runner and execution trace.
- `scripts/assets.mjs` copies the local Pyodide files before development and builds. The static build in `dist/` expects to be served at the root of a site.
