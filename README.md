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
- **Progress** includes a calendar, submission history, achievements and JSON backup controls. On the hosted site, progress saves to the signed-in account and follows it across devices. Locally it lives in IndexedDB for the current browser and site address, so export a backup before clearing site data or changing addresses or ports. Import replaces the current profile after confirmation.

## Verify

```sh
python tests/course.test.py
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Run the build before `npm run e2e`. The account tests serve `dist/` behind a local stand-in for Cloudflare Access. The Python check uses Python 3.11 or later. The Node tests run all reference solutions through Pyodide and exercise the scheduler. Playwright starts a local preview of the production build. Set `PW_CHANNEL=msedge` to use an installed Edge browser, or `PW_DEV=1` to exercise the development server.

## Accounts

Cloudflare Access signs people in before the site loads. Its policy lists who may enter. `functions/api/progress.ts` checks the signed Access token on every request and stores one row per email in D1 (`schema.sql`).

The Pages production environment needs a D1 binding named `DB` and these variables. Without all three, the endpoint returns 501 and the app saves in the browser only. Leave them unset for previews so they never touch real progress.

| Name          | Value                                              |
| ------------- | -------------------------------------------------- |
| `ACCESS_TEAM` | `https://<team>.cloudflareaccess.com`              |
| `ACCESS_AUD`  | Application Audience tag of the Access application |

The browser keeps a copy of each account for lost connections. If another device saved first, `merge` in `src/progress.ts` combines both sets of changes. When both edited the same draft, the device saving last wins.

## Project layout

- `course/` contains the 15 numbered JSON stages and linked list helpers. Each group shares input cases across three exercises. Keep stage, group and exercise order stable because saved progress uses those positions as IDs.
- `src/progress.ts` and `src/storage.ts` handle scheduling, rewards and backups. `src/sync.ts` saves them to the account.
- `src/Practice.tsx`, `src/Editor.tsx`, `src/python.worker.ts` and `src/judge.py` provide the editor, test runner and execution trace.
- `scripts/assets.mjs` copies the local Pyodide files before development and builds. The static build in `dist/` expects to be served at the root of a site.
