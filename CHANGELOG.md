# Changelog: RNF Listener Archive

What changed, what's live, and what still has to happen before the festival (12/11–12/13).
For the file map and how things fit together, see `README.md`. For working rules, see `CLAUDE.md`.

## Quick start

| | |
|---|---|
| Live screen | https://festivaltwinsbywhnvr.co/ |
| Live phone page (QR code target) | https://festivaltwinsbywhnvr.co/submit.html |
| Run locally | `python3 build.py`, then `python3 -m http.server 8000`, then open http://localhost:8000 and `/submit.html` |
| Test without the real database | add `?bus=local` to both URLs |
| Deploy | merge to `main`; GitHub Actions rebuilds and publishes in 1–2 minutes |
| Database | Firebase project `rnf-festivaltwin`, Realtime Database (asia-southeast1) |

Edit only `src/`, `data/` and `assets/`, then run `python3 build.py`. `index.html` and `submit.html` are generated, so never edit them by hand.

---

## 12/12: new SOURROOM menu

- New menu photo (`assets/drinks/menu-reference.jpg`, yellow): drink 1 is now **辛香超經典**, cold/hot **160**, + yogurt foam **180** (iced only). `BAR` / `FLAVOURS` in `config.js` updated.
- Re-cut every menu crop at the same positions: phone drink card (`assets/drinks/menu/`) and top marquee (`assets/marquee/`). `cold.jpg` / `hot.jpg` are composited from the 冷飲/熱飲 (ICED/HOT) row as 冷飲 (ICED) and 熱飲 (HOT).
- Phone drink card: the yogurt-foam row shows only on cold drinks (foam is iced only).

## 12/12: match % varies a little (branch `score-variety`)

Every match used to read 78%. Matching is unchanged (still needs a shared song, `MATCH_MIN` 78); the shown % now adds a small bonus (`bonus()` in `shared/rules.js`): same city +3, same sign +3 (else same element +1), age within 3 years +2 (within 6 +1), another band in common +2. Capped per tier so they never overlap: 1 listed song **78–86**, 1 typed-in song **88–96**, 2 songs **98–99**. The screen also prefers the partner with the higher % when several share the song. Marquee hearts follow the tier (3 / 4 / 5). Shared file changed: `rules.js`.

## 12/12 — Nicknames and listener search

- The phone form asks for a name or nickname first. Instagram stays optional. The footer links to @5our_room and @whnvr.co.
- Search by name, listener number or mutually shared Instagram handle. Result cards show the pair, shared songs and score. Matching thresholds are unchanged.
- Screen cards, announcements and the live log use nicknames. Older entries and demos without names keep their numbers. Clear Fake preserves real entries.
- Added the adult listener directory and optional nickname field in Firebase rules. The operator reported publishing the rules on 12/12. Existing matches need no migration.
- Added local sample matches for both pages. See README for preview links. Live two-phone verification is still pending.

## Live: 12/11 updates (merged to `main`)

### Big screen
- **Background:** grainy misty space (2px mist grain + a few drifting 1–2px stars, `tickStars` in `director.js`). **Off by default** since PR #4 (`STARS=false`, "too distracting"); set it to `true` to bring it back.
- **Sky (PR #4):** follows the real Taiwan time (`SKY_TIMES`), visits a dusk sky every `SKY_VISIT` s, dimmed by `SKY_DIM`. Ops button "sky" or the **B** key switches to a plain black background (remembered on the machine).
- **Real matches only (PR #4):** ops button "clear fake" removes every auto-crowd / demo listener and turns auto crowd off; auto crowd adds one listener every 20 s only when the queue is short; cluster view lasts 16 s; demo matches never show handles.
- **Marquees:** the top one (SOURROOM menu) runs slower than the bottom one (`PROMO_MARQ` / `MARQ` in `ticker.js`). Live log: tighter spacing between band · song and between the two picks.
- **Trace line** (top left) now reads 有N位聽眾在聽〇〇, in a translucent "notification" pill.
- **Match card:** 速配程度 above the %, "festival twins" removed, bottom line 你們都喜歡 band - song in a black pill. The cards morph through a few random shapes before settling (the right card a bit later). Bold #number. City / age / star sign as tags: city white, age black, star sign yellow or blue (one colour per match, never the same as a card).
- **QR code** bottom right, pointing at the phone page (`assets/qr/submit.svg`; print file `assets/qr/submit-print.png`).

### Phone page
- Headings: 推薦一首歌吧 / 再來一首（選填）/ 你從哪裡來.
- Drink card rebuilt from crops of the menu photo.

### Lineup
- Up to 10 songs per band from Spotify, most popular first (see README → Before the show for the exceptions).

## Live: branch `two-picks` (12/07–12/09, merged 12/11)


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
- **Removed:** the QR placeholder (a real QR was added 12/11), the "Listener Archive" page name, and 同頻旅人.
- **Match reason:** "both like [band] - [song]".

### Phone page (PR #1)
- **Look:** pure black background. Yellow is used only for the active question, the chosen day and submit.
- **Drink card:** the "why this one" block is removed.

### Hosting (PR #2)
- **GitHub Pages:** `.github/workflows/pages.yml` runs `build.py` and publishes the site on every push to `main`. The Pages source is set to "GitHub Actions".

---

## Before the show (owner needed)

Done: two-picks merged, top-10 songs, `PROMO` intro, QR code on the screen.
Decided not to do: printed QR (the screen shows it), blocklist, drink card from the design file, font system.

- [ ] **Firebase plan:** the free plan allows **100 phones connected at once**. If more people will have the page open at the same time, upgrade to the pay-as-you-go plan; at this size it costs very little.
- [ ] **Console access:** the whnvr Google account has no access to `rnf-festivaltwin`. Add it as Editor (Project settings → Users and permissions) or do the console steps yourself.
- [ ] **End-to-end test:** sign in on the live screen, submit from 2 real phones with the same song, and check that the match shows on the screen and on both phones.
- [ ] **Show machine test:** projector/LED resolution, and tune `MAXP` and the pixel ratio if it stutters.
- [ ] **Songs for 荒鳴 Wild Cry and 船山哲** (day 3, still "任何一首").

## Good to know

- **Only one screen at a time.** Each screen hands out #numbers, so two would clash.
- **Screen account password:** change it in the Firebase console under Authentication → Users → Reset password. Don't delete and recreate the account: its ID is written into `database.rules.json`.
- **The 留言板 (group board) idea is not built.** The advice was to skip free-text chat (no moderation, strangers, age can't be verified). If you want something, use preset buttons ("meet at 酸室 bar") instead.
- **Easy settings to change:** match threshold `MATCH_MIN` (`rules.js`) · marquee speed `MARQ` (`ticker.js`) · marquee height `--top` / `--board` (`screen.css`) · festival dates `FEST_START` / `DAY_ZH` (`phone.js`).
