# Working rules for this repo (humans and AI assistants)

RNF Listener Archive: big-screen visual + audience phone page for Roving Nation Festival (12/11–12/13). See README.md for the full file map and data flow.

## Always
- **Edit only `src/`, `data/` and `assets/`.** `index.html` and `submit.html` are generated and gitignored.
- **After any edit run `python3 build.py`**, then check http://localhost:8000 (screen) and /submit.html (phone). Serve with `python3 -m http.server 8000`.
- All JS files of a page share one scope, in the include order listed in `src/screen/index.html` / `src/phone/submit.html`. A new file must be added to that list.
- No build tools, frameworks or npm. Plain JS, offline-capable (three.js is local in `lib/`).
- Keep the existing compact code style in each file; don't reformat files you aren't changing (it makes merges painful).

## Rules that must not break
- Under 18: joins the archive, never matches, never shares socials.
- Instagram handles are shown (screen and phones) only when **both** matched listeners opted in. The screen strips handles before sending a match to phones (`publicMatch` in `screen/matchcard.js`).
- Every submission is validated by `cleanSubmission` (`shared/rules.js`) on the phone and again on the screen.
- The screen must keep running with zero audience input (auto crowd).

## Who works where (to avoid merge conflicts)
| area | files |
|---|---|
| screen visuals, match card, ticker | `src/screen/*` |
| phone form + drink card | `src/phone/*` |
| phone ↔ screen transport (Firebase) | `src/shared/bus.js` |
| menu, genres, copy, colours | `src/shared/config.js`, `data/lineup.json` |
Shared files (`src/shared/*`) affect both pages: mention changes in the PR description.

## Git
- `main` always works. One short-lived branch per task (`firebase-bus`, `drink-art`…), merged by pull request.
- `git pull` before starting; commit small and often.
