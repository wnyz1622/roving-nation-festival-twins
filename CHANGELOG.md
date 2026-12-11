# Changelog: RNF Listener Archive

What changed, what's live, and what still has to happen before the festival (12/11–12/13).
For the file map and how things fit together, see `README.md`. For working rules, see `CLAUDE.md`.

## Quick start

| | |
|---|---|
| Live screen | https://festivaltwinsbywhnvr.co/ |
| Live phone page (QR code target) | https://festivaltwinsbywhnvr.co/submit.html (QR: `assets/qr/submit.svg`, print `submit-print.png`) |
| Domain | `festivaltwinsbywhnvr.co` (GoDaddy DNS → GitHub Pages; old `github.io` links redirect here) |
| Run locally | `python3 build.py`, then `python3 -m http.server 8000`, then open http://localhost:8000 and `/submit.html` |
| Test without the real database | add `?bus=local` to both URLs |
| Deploy | merge to `main`; GitHub Actions rebuilds and publishes in 1–2 minutes |
| Database | Firebase project `rnf-festivaltwin`, Realtime Database (asia-southeast1) |

Edit only `src/`, `data/` and `assets/`, then run `python3 build.py`. `index.html` and `submit.html` are generated, so never edit them by hand.

---

## Live: big screen update (PR #4, 12/11)

- **Fakes never pair with real people,** and fake matches never reach phones or Firebase.
- **Fakes are anonymous,** with no Instagram handles.
- **The clear fake button** removes all fakes from the screen and turns auto crowd off. After a screen reload, auto crowd comes back on, so press it again.
- **The sky follows Taiwan time,** is darker, and has no stars. Press **B** for a pure black sky.
- **The floating diamond view stays longer** (16 s), the stray squares are gone, the lines to the center are easier to see, and the match card corners are sharp.
- **Operator buttons** are hidden; press **H** to show them (or add `?ops=1`).

## Live: two picks (12/07–12/09)

**Check:** the latest `database.rules.json` must be published in the Firebase console. Without it, phones can't send the second song or a typed-in song (they show 請稍候幾秒再試).

### Phone page
- **Two picks:** band + song, plus an optional second band + song. Each song list ends with **其他（自己輸入）**, which opens a box to type a song that isn't listed (max 40 characters).
- **Chinese only**, except band and song names.
- **Today's bands only.** "Today" is **Taiwan time** (UTC+8). A festival day runs **06:00–06:00**, so a 2am set still counts as the previous day. Before 12/11 the page shows Day 1; after 12/13 it shows Day 3. **One link and one QR code for all three days.** `?day=1|2|3` forces a day for testing.
- **One submission per phone per festival day.** The "submit again" button is gone. This also fixes a bug where a second submission still showed the first one's matches.
- **Header:** 酸室 logo (`assets/sourroom.png`) × wv logo, at the same height.

### Matching (`src/shared/rules.js`)
A match needs at least one **shared song**. City, age and star sign never count.

| Shared | Score | Match? |
|---|---|---|
| both songs | 98% | yes |
| one typed-in song | 88% | yes |
| one listed song | 78% | yes (`MATCH_MIN`) |
| both bands, no song | 66% | no |
| one band, no song | 55% | no |

Typed-in songs are compared ignoring capitals, spaces and punctuation. Under-18s still join and appear on screen, but never match and never share socials.

### Big screen
- **Match card:** shows both songs, with smaller song text and more margin inside the shape.
- **Bottom marquee:** match announcements only. A new match goes to the front of the queue. When there are no matches it shows "waiting for the first match".
- **Both marquees:** same speed (`MARQ` in `ticker.js`) and taller: 38px, with 17px text.
- **Live log (bottom left):** shows both picks, with city, age and sign in Chinese.
- **Top marquee:** uses the 酸室 logo; the English "SOURROOM" name is gone.

### Database rules
- New fields: `band2`, `song2`, `other`, `other2`. `song` may now be `-1`, meaning "typed in".

---

## Live: merged to `main` (12/06)

### Phone ↔ screen over Firebase (PR #1)
- **`src/shared/bus.js`:** talks to Firebase Realtime Database. It falls back to a local test mode with `?bus=local`, or when there's no internet.
- **Phone sign-in:** phones sign in anonymously, so nobody needs an account.
- **Screen sign-in:** the big screen signs in with the **screen account** (login box on first load), and only that account can read submissions.
- **Restarts:** when the screen restarts it restores tonight's listeners with their old #numbers. Phone listeners are #0001 and up; the auto crowd is #9001 and up.
- **`database.rules.json`:** checks every field, allows handles only for 18+, and limits each phone to one send every 15 seconds.

### Big screen (PR #1)
- **Top marquee:** SOURROOM menu (both drinks, cold/hot 180, yogurt foam 200), an intro placeholder, and the credit "created by [wv logo] @whnvr.co". The text lives in `PROMO` in `src/shared/config.js`.
- **Live log, bottom left:** one line per new listener. Phone entries are bright; auto-crowd entries are dim.
- **Overview mode:** the camera pulls back to show the whole network.
- **Removed:** the QR placeholder, the "Listener Archive" page name, and 同頻旅人.
- **Match reason:** "both like [band] - [song]".

### Phone page (PR #1)
- **Look:** pure black background. Yellow is used only for the active question, the chosen day and submit.
- **Drink card:** the "why this one" block is removed.

### Hosting (PR #2)
- **GitHub Pages:** `.github/workflows/pages.yml` runs `build.py` and publishes the site on every push to `main`. The Pages source is set to "GitHub Actions".

---

## Before the show (owner needed)

- [ ] **Merge `two-picks`** into `main` and **publish `database.rules.json`** in the Firebase console (Realtime Database → Rules → Publish).
- [ ] **Firebase plan:** the free plan allows **100 phones connected at once**. If more people will have the page open at the same time, upgrade to the pay-as-you-go plan before 12/11; at this size it costs very little.
- [ ] **Top-10 songs per band** (Spotify, most popular first) into `data/lineup.json`. This includes 荒鳴 Wild Cry and 船山哲, which currently say "任何一首".
- [ ] **End-to-end test:** sign in on the live screen, submit from 2 real phones with the same song, and check that the match shows on the screen and on both phones.
- [ ] **Clear test data** in the Firebase console before doors open on 12/11.
- [ ] **Fill in `PROMO`** in `src/shared/config.js`: the SOURROOM intro and team names.
- [ ] **Print one QR code** for `.../submit.html`, with no `?day=`.
- [ ] **Blocklist** for IG handles and typed-in song names, since both appear on the big screen.
- [ ] **Recommended drink card from 酸室's design file:** get the original design file (and its fonts) from 酸室 and rebuild the phone drink card (`drinkCard` in `src/phone/phone.js`, `.pdrink` styles in `phone.css`) to match it: layout, colours, character art and the correct font. Swap in the original art in `assets/drinks/` (same names, transparent PNG) and confirm the genre → flavour split with them.
- [ ] **Show machine test:** projector/LED resolution, and tune `MAXP` and the pixel ratio if it stutters.
- [ ] **Font system (consistency + branding):** pick one type system for the screen and phone that fits 酸室 / wv branding, then apply it everywhere. Today it's a mix set in ~30 places: Noto Sans TC (Google Fonts, 200–900), Arial, Arial Black (`--num`, prices and numbers) and the system monospace (live log). Plan:
  1. Choose: one Chinese family + one Latin/number face (+ optional mono for the log), checking licences for screen/web use.
  2. Put the font files in `lib/fonts/` (also makes the pages work offline) and replace the Google Fonts `<link>` in both pages.
  3. Define them once as CSS variables in `src/shared/base.css` (e.g. `--f-zh`, `--f-num`, `--f-mono`) plus `FONT` in `scene.js` / `matchcard.js` for canvas text, and remove the hard-coded `Arial` / `Arial Black` everywhere.

## Good to know

- **Only one screen at a time.** Each screen hands out #numbers, so two would clash.
- **Screen account password:** change it in the Firebase console under Authentication → Users → Reset password. Don't delete and recreate the account: its ID is written into `database.rules.json`.
- **The 留言板 (group board) idea is not built.** The advice was to skip free-text chat (no moderation, strangers, age can't be verified). If you want something, use preset buttons ("meet at 酸室 bar") instead.
- **Easy settings to change:** match threshold `MATCH_MIN` (`rules.js`) · marquee speed `MARQ` (`ticker.js`) · marquee height `--top` / `--board` (`screen.css`) · festival dates `FEST_START` / `DAY_ZH` (`phone.js`).
