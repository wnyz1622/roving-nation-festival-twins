# RNF Listener Archive

Interactive main-screen visual for Roving Nation Festival (12/11–12/13, Taichung).
Audience scan a QR, pick one or two songs (band + song from its top-10 list, or type in another), city, star sign and age. Each answer becomes a diamond in a 3D archive. Taste-based matching finds "festival twins", and every submission gets a drink pairing.

## Run

```bash
python3 build.py              # src/ + lineup -> index.html (screen) and submit.html (phone)
python3 -m http.server 8000   # screen: http://localhost:8000   phone: http://localhost:8000/submit.html
```
Or use the VS Code **Live Server** extension (remember to re-run `build.py` after edits in `src/` or `data/`).

To test phone → screen locally: open the screen and use its phone panel, or open `submit.html` in another tab of the **same browser**. They talk through `src/shared/bus.js` (local mode, BroadcastChannel). Real phones need Firebase (see below).

## Two pages

| page | built from | who sees it |
|---|---|---|
| `index.html` | `src/screen/index.html` | the big screen. Its "phone view" panel is `submit.html` in an iframe |
| `submit.html` | `src/phone/submit.html` | audience phones (Chinese only, except band and song names). Shows only today's bands: "today" is Taiwan time, a day runs 06:00–06:00, before 12/11 = day 1, after 12/13 = day 3. One link / one QR for all three days. `?day=1|2|3` forces a day for testing. One submission per phone. |

Both are built outputs: don't edit them by hand. `build.py` inlines every `/*#include path*/` and pastes `data/lineup.json` at `/*LINEUP_JSON*/`, so each page is one self-contained file.

## Files in `src/`

All JS files of one page share one scope (they are pasted into one `<script>` block in the order the page lists them), so a file can use anything defined in a file above it.

```
shared/                     used by both pages
  util.js     rng, lerp, clamp, esc, who (#0042)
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
| `function score(` / `reasons(` / `MATCH_MIN` | rules.js | match % rules: 2 shared songs 98, 1 shared typed-in song 88, 1 shared listed song 78 (= MATCH_MIN); no shared song is no match (2 shared bands 66, 1 shared band 55). Match shown at ≥65 |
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
| `crowdT+=dt)>11` | director.js | auto-crowd interval (fake arrivals so the screen never sits idle) |
| `const DUR=` | director.js | state machine timing: drift / arrival / match / next-up / overview. Overview runs every 3rd break |
| `const HUB=` + layout block | scene.js | network layout: bands on a disc around the hub (each day a third of the circle, random distance), listeners around their band |
| `sMat.opacity` | director.js | hub → listener spoke brightness (faint normally, bright in overview) |
| `const DRIFT=` | scene.js | how far each diamond wanders around its spot |

Ops buttons (top right): diamond look, phone view, drift, up next, overview, demo match, auto crowd. Right arrow key = advance.

`lineup.json` format: `{ data: [[bandKey, [songs…]], …], lineup: [[day1 keys], [day2 keys], [day3 keys]], disp: { bandKey: "display name" } }`

## Rules baked in
- Select-only input (no free text except age number and optional IG handle, validated `^[a-z0-9._]{2,30}$`).
- Under 18: joins the archive, never matches, never shares socials.
- Handles only shown when **both** matched listeners opted in. The screen strips handles from a match before sending it to phones.
- Phone submissions are `real`: bigger diamond, and retired last when the screen passes `MAXP`.
- Runs with zero audience input (auto crowd) and fully offline except Google Fonts (see below).

## Before the show
- [x] **Backend**: `src/shared/bus.js` talks to Firebase (`?bus=local` for offline testing); rules in `database.rules.json`.
- [ ] Publish the latest `database.rules.json` in the Firebase console (Realtime Database → Rules). Only run one screen at a time (each screen hands out #numbers).
- [ ] Test phone → screen on a real phone; clear test data in the console before 12/11.
- [x] Live link: https://wnyz1622.github.io/roving-nation-festival-twins/ (screen) and `/submit.html` (phone). Rebuilt automatically on every push to `main` (`.github/workflows/pages.yml`).
- [ ] Print one QR code for the phone link `.../submit.html` (no `?day=`: the page shows today's bands by Taiwan time, so the same QR works all 3 days).
- [ ] **Font system (consistency + branding):** pick one type system for the screen and phone that fits 酸室 / wv branding, then apply it everywhere. Today it's a mix set in ~30 places: Noto Sans TC (Google Fonts, 200–900), Arial, Arial Black (`--num`, prices and numbers) and the system monospace (live log). Plan:
  1. Choose: one Chinese family + one Latin/number face (+ optional mono for the log), checking licences for screen/web use.
  2. Put the font files in `lib/fonts/` (also makes the pages work offline) and replace the Google Fonts `<link>` in both pages.
  3. Define them once as CSS variables in `src/shared/base.css` (e.g. `--f-zh`, `--f-num`, `--f-mono`) plus `FONT` in `scene.js` / `matchcard.js` for canvas text, and remove the hard-coded `Arial` / `Arial Black` everywhere.
- [ ] **Recommended drink card from 酸室's design file:** get the original design file (and its fonts) from 酸室 and rebuild the phone drink card (`drinkCard` in `src/phone/phone.js`, `.pdrink` styles in `phone.css`) to match it: layout, colours, character art and the correct font. Swap in the original art in `assets/drinks/` (same names, transparent PNG) and confirm the genre → flavour split with them.
- [ ] Fill in the SOURROOM intro and team names: `PROMO` in `src/shared/config.js` (top marquee on the screen).
- [ ] **Top 10 songs per band** from Spotify into `data/lineup.json` (each band's song list, most popular first; the phone adds "其他 other" itself). Includes 荒鳴 Wild Cry and 船山哲 (currently "任何一首 any song").
- [ ] Re-publish `database.rules.json` after the two-song change (new fields `band2`, `song2`, `other`, `other2`). Clear old test submissions.
- [ ] Moderation (blocklist) for IG handles and typed-in "other" song names before they hit the big screen.
- [ ] Test on the actual show machine + projector/LED resolution; tune `MAXP` and pixel ratio (`setPixelRatio(Math.min(1.5,…))`).
