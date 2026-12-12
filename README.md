# RNF Listener Archive

Interactive main-screen visual for Roving Nation Festival (12/11–12/13, Taichung).
Listeners scan a QR code, enter a name or nickname, then pick one or two songs (band + song from its top-10 list, or type in another), city, star sign and age. Each answer becomes a diamond in a 3D archive. Taste-based matching finds "festival twins", and every submission gets a drink pairing.

## Run

```bash
python3 build.py              # src/ + lineup -> index.html (screen) and submit.html (phone)
python3 -m http.server 8000   # screen: http://localhost:8000   phone: http://localhost:8000/submit.html
```
Or use the VS Code **Live Server** extension (remember to re-run `build.py` after edits in `src/` or `data/`).

Use these local links to keep test submissions out of Firebase.

- [Screen with controls](http://localhost:8000/?bus=local&ops=1) and [phone form](http://localhost:8000/submit.html?bus=local) communicate in two tabs of the same browser. Open the screen first. Reloading it clears local match history.
- [Sample screen match](http://localhost:8000/?bus=local&preview=1&ops=1) and [standalone phone results](http://localhost:8000/submit.html?bus=local&preview=1) show a 78% match without a submission.

## Names and search

The phone form requires a name or nickname of up to 20 characters. Names appear on the screen and in search. Named listeners keep their internal number. Older profiles and demo listeners without a name display their number instead.

Search accepts partial names, shared Instagram handles and exact numbers such as `42`, `0042` or `#0042`. Duplicate names can return multiple results. Published matches remain searchable across festival days. Only matches where both adults opted in display handles. Older unmatched entries have no directory record.

The screen writes an ID and nickname to `listeners/{id}` for newly numbered adults with names. Phones read this directory and `matches` to filter results locally. Anyone signed in, including anonymous phone sessions, can read both collections. Keep raw `submissions` restricted to the screen account.

## Deployment

Publish `database.rules.json` separately in Firebase Realtime Database before rolling out the pages. The rules accept older submissions without a nickname. No migration or database reset is needed. GitHub Pages rebuilds on pushes to `main`. Refresh the single operator screen after deployment. Press **H** to show controls and **Clear Fake** to remove demos and stop auto crowd until reload.

## Two pages

| page | built from | who sees it |
|---|---|---|
| `index.html` | `src/screen/index.html` | the big screen. Its "phone view" panel is `submit.html` in an iframe |
| `submit.html` | `src/phone/submit.html` | audience phones (Chinese only, except band and song names). Shows only today's bands: "today" is Taiwan time, a day runs 06:00–06:00, before 12/11 = day 1, after 12/13 = day 3. One link / one QR for all three days. `?day=1|2|3` forces a day for testing. One submission per phone per festival day. |

Both are built outputs: don't edit them by hand. `build.py` inlines every `/*#include path*/` and pastes `data/lineup.json` at `/*LINEUP_JSON*/`, so each page is one self-contained file.

## Files in `src/`

All JS files of one page share one scope (they are pasted into one `<script>` block in the order the page lists them), so a file can use anything defined in a file above it.

```
shared/                     used by both pages
  util.js     rng, lerp, clamp, esc, listenerLabel
  config.js   DAYS, SIGNS, CITIES, GENRE, DRINKS / PAIR, NEON / INK band colours
  lineup.js   bands[] from lineup.json (+ bandByKey)
  rules.js    score / reasons / MATCH_MIN, drinkOf, bothReveal, cleanSubmission (input rules)
  bus.js      phone ↔ screen transport. ← the only file to change for Firebase
  base.css    colour tokens, type, buttons
screen/
  index.html  markup + include list
  screen.css
  scene.js    three.js: band positions, renderer, diamond shader, makeDiamond, lines
  archive.js  profiles[], addProfile, retire (MAXP), demo crowd, bestMatch
  ticker.js   跑馬燈 marquees (bottom announcements, top SOURROOM menu) and the live log
  matchcard.js  match overlay card, detection-box labels, sends matches to phones
  director.js   state machine, phone input, operator buttons, render loop
phone/
  submit.html markup + include list
  phone.css
  phone.js    form (day lock / tabs) → submit → portal (you, drink, matches)
_legacy/      the single-file version from before the split (reference, safe to delete)
```

## Data flow

```
phone.js  cleanSubmission → BUS.submit ──────────► director.js  BUS.onSubmission → cleanSubmission again → arrive()
          BUS.onJoined(sid)  ◄── {sid, id} ─────── BUS.joined  (the screen gives each listener its #number)
                                                    arrival → bestMatch ≥ MATCH_MIN → showMatch
          BUS.onMatch        ◄── public match ──── BUS.publishMatch (handles only when both opted in)
```
Message shapes are documented at the top of `bus.js`.

## Where to change things

| search | file | controls |
|---|---|---|
| `const GENRE=` | config.js | band → genre bucket (used for matching + drinks) |
| `function score(` / `reasons(` / `MATCH_MIN` | rules.js | match % rules: 2 shared songs 98, 1 shared typed-in song 88, 1 shared listed song 78 (= MATCH_MIN), plus a small bonus for same city / sign / close age / another shared band (`bonus(`): 78–86, 88–96, 98–99; no shared song is no match (2 shared bands 66, 1 shared band 55). Match shown at ≥78 |
| `cleanSubmission` | rules.js | input rules (ranges, age, handle format) — phone and screen both use it |
| `BAR` / `FLAVOURS` / `TEMPS` | config.js | SOURROOM 酸室 menu: 2 flavours × cold/hot = 4 drinks, prices, yogurt-foam add-on, character art |
| `FLAVOUR_OF` / `TEMP_OF` | config.js | pairing: band genre → flavour (classic or juniper), star-sign element → cold or hot |
| `function drinkCard(` | phone.js | the drink card on the phone (menu-style blocks + character) |
| `const SIGNCOL=` / `AGECOL=` / `cityCol` | scene.js | diamond gradient colours (top sign / middle age / bottom city). Only matched diamonds show it |
| `const GLASS=` + shader in `glassMat` | scene.js | diamond looks (button cycles; default `gradient`) |
| `--bg` / `const BG=` | screen.css / director.js | background colour (#29282B) and matching fog — keep both the same |
| `const NEON=` / `INK=` | config.js | band colours for detection boxes and match card |
| `function drawCard(` / `cardShape(` | matchcard.js | stepped fill-shape match card + decode text animation |
| `function labelOf(` | matchcard.js | cached detection-box tag (song / band / city / age / sign) |
| `function filler(` | ticker.js | 跑馬燈 rotating lines (on stage / up next / archive / bar / info) |
| `function showForm(` / `renderPortal(` | phone.js | phone form and portal (you / matches) |
| `const MAXP=` | archive.js | max listeners on screen before oldest demo ones retire (perf) |
| `crowdT+=dt)>20` | director.js | auto-crowd interval (fake arrivals so the screen never sits idle) |
| `const DUR=` | director.js | state machine timing: drift / arrival / match / next-up / overview. Overview runs every 3rd break |
| `const HUB=` + layout block | scene.js | network layout: bands on a disc around the hub (each day a third of the circle, random distance), listeners around their band |
| `sMat.opacity` | director.js | hub → listener spoke brightness (faint normally, bright in overview) |
| `const DRIFT=` | scene.js | how far each diamond wanders around its spot |

Ops buttons (top right): diamond look, phone view, drift, up next, overview, demo match, auto crowd. Right arrow key = advance.

`lineup.json` format: `{ data: [[bandKey, [songs…]], …], lineup: [[day1 keys], [day2 keys], [day3 keys]], disp: { bandKey: "display name" } }`

## Rules baked in
- Free text includes the nickname, custom song titles and an optional Instagram handle. Both pages validate submissions.
- Under 18: joins the archive, never matches, never shares socials.
- Handles only shown when **both** matched listeners opted in. The screen strips handles from a match before sending it to phones.
- Phone submissions are `real`: bigger diamond, and retired last when the screen passes `MAXP`.
- Runs with zero audience input (auto crowd) and fully offline except Google Fonts (see below).

## Before the show
- [x] **Backend**: `src/shared/bus.js` talks to Firebase (`?bus=local` for offline testing); rules in `database.rules.json`.
- [x] Live link: https://festivaltwinsbywhnvr.co/ (screen) and `/submit.html` (phone). Rebuilt automatically on every push to `main` (`.github/workflows/pages.yml`).
- [x] Two picks (`two-picks`) merged to `main`.
- [x] **Top 10 songs per band** from Spotify in `data/lineup.json` (most popular first, notes like "feat." / "Live" / "Remastered" stripped). Exceptions: 荒鳴 Wild Cry and 船山哲 still say "任何一首 any song"; THE EON, Hernia, Leerix, 逐火 and Lane 140. kept their old lists (not found on Spotify); Soul Sorry has only 2 songs there.
- [x] QR code for the phone link `https://festivaltwinsbywhnvr.co/submit.html` (no `?day=`, the same QR works all 3 days): on the screen bottom right (`assets/qr/submit.svg`), print file `assets/qr/submit-print.png`.
- [x] `PROMO` intro filled in (`src/shared/config.js`, top marquee).
- [x] Nickname and directory rules published by the operator on 12/12.
- [ ] Verify anonymous phone login and screen login on the live site.
- [ ] Verify an older match by number and a new match by nickname. Preserve festival data.
- [ ] Test phone → screen on the live site with 2 real phones and the same song: the match shows on the screen and on both phones.
- [ ] Test on the actual show machine + projector/LED resolution; tune `MAXP` and pixel ratio (`setPixelRatio(Math.min(1.5,…))`).
- [ ] Songs for 荒鳴 Wild Cry and 船山哲 (day 3), if someone has their lists.
