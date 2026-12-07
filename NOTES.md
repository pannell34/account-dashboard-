# Working notes: where we are

Last updated: Dec 7, 2026. **PRs #1–#25 are merged and live** (#22 = Magic Trip, the free Disney vacation planner at https://pannell34.github.io/account-dashboard-/disney/; #23 = hotel nights stepper + Disney World resorts link; #24 = Food tab **Days of eating** stepper; #25 = **Seed Scout**, a free Minecraft seed map in `minecraft/` at https://pannell34.github.io/account-dashboard-/minecraft/, see its section below).
In progress (on `claude/intelligent-einstein-pzpiv6`, **PR #26 open**, user said yes Dec 7, 2026): Seed Scout **Biomes tab** and **+/− buttons** on My spot.
Later asks (their words): "Ok add a feature that you can search for biomes. Needs to be separate from structures" (done: Biomes tab); "On the place where you select your coordinates. Add negative signs." (done: +/− button on X, Y, Z, because the iPhone number pad has no minus key).
User's asks for Seed Scout (their words): "Build an app that lives on my iPhone like the ones we have done. Make sure it doesn't cost anything to run. I want to be able to input a Minecraft seed, and then put in a set of coordinates then a structure... shows me the nearest XYZ coordinate of that village... a map that I can search and scroll through... The website that does this currently is chunk base, but we want a version that we can use on our own at our home. That's a little easier to navigate"; edition: "Both"; "We want more than just villages we want to be able to search all Minecraft structures."; "Also include finding the nearest diamond, iron, copper, gold vein."
Decisions: ores = "Java ore spots + guide" (Java 1.18+ predicted spots and big veins, clearly labeled as not checked in the game; Bedrock gets the mining guide only). Testing with Mojang's official servers = **No** (don't download them or accept Mojang's EULA for the user). Ore spots stay unconfirmed until the user checks one in their own world.
Next step: wait for "I merged it" on PR #26, then check the Pages run and tell the user to close and reopen Seed Scout. Still open from #25: ask the user to dig at one predicted diamond or iron vein spot in a Java world and say whether it was there.
Earlier (Magic Trip): a paid automatic price search was built, then **removed** because it cost money. **"I don't want this app to cost anything"**: don't add anything that costs money without asking.
Note: GitHub deletes the dev branch after each merge. Always `git fetch origin main` on its own first (a fetch that names the deleted branch fails and leaves `origin/main` stale), then recreate the branch from `origin/main` and push normally.

## The project
- **Net Worth** is a personal-finance PWA. The user runs it from their iPhone home screen. They aren't technical, so explain things in plain language with short steps.
- Repo: `pannell34/account-dashboard-`. Live site (GitHub Pages, deployed on each push to `main`): https://pannell34.github.io/account-dashboard-/
- Development branch: now `claude/intelligent-einstein-pzpiv6` (earlier: `claude/affectionate-fermat-59aq85`, `claude/iphone-account-monitor-app-09cezz`). After each merged PR, reset it from `origin/main`.
- Plain HTML/CSS/JS. There is no build step and no dependencies.

## Files
| File | What it holds |
|---|---|
| `index.html` | App shell, home sections (`[data-fold]`), header buttons (`#btnCash`, `#btnBiz`, ...) |
| `app.js` (~2,800 lines, one IIFE) | Everything: state (`localStorage` key `networth.v1`), rendering, sheets, charts, Plaid client, cash check, goals, business, Face ID |
| `styles.css` | Dark, vibrant theme. New CSS is appended at the end. |
| `celebrate.js` | Four rotating 16-bit celebrations: coins + duck (slot-machine sound), thunder god, rocket, sumo |
| `sw.js` | Cache-first service worker. **Bump `CACHE` (now `networth-v27`) on every release** or phones keep the old version. It skips everything under `/disney/` and `/minecraft/`. |
| `worker/src/index.js` + `worker/wrangler.toml` | Cloudflare Worker for Plaid: `/ping`, `/link-token`, `/exchange`, `/accounts`, `/transactions`, `/remove`. Access tokens are sealed with AES-GCM. |
| `.github/workflows/pages.yml` | Deploys the site from `main` |
| `.github/workflows/deploy-plaid-worker.yml` | Deploys the worker (`PLAID_ENV` = production). Secrets live only in GitHub Secrets. |
| `README.md` | User-facing feature list. Add a line for every feature. |

### Landmarks in `app.js`
- Data and helpers: `load`/`save`, `balanceAt` (fills in the first balance for dates before the first entry, so percentages start from the first entry), `netAt`, `netSeries`
- Charts (hand-made SVG): `areaChart`, `sparkline`, `donut`, `barChart`
- Home: `render`, `applyFolds` (fold state in `settings.collapsed` as `fold:<key>`), `renderGrowth`, `renderForecast`
- Sheets: `openSheet(html, onMount)`. The sheet body is reused, so **attach listeners to `.sheet-body` or inner elements, not to the root** (otherwise they stack up).
- Cash check (rebuilt): `ccSettings` (runs `migrateCash`: old `cc.income` → `cc.extras`, `cc.v = 3`), `cashCycle` (a month window, start day `cycleStartDay` = 10), `defaultWin` (the window starting in today's calendar month), `monthlyDates`, `paydays`, **`cashPlan(win)`** (the day-by-day timeline from today's balance: bills from the current window start, plus paper checks from the previous window; extras; paychecks after today; running balance; `need` = what checking needs on the card date `T`; `atT`; **`margin` = atT − need** (the headline: Margin/Short at the card payment, `answerHTML`/`pointText`); `transfer`/`shortDate`; `spare`), `applyCashTx` (Plaid: each payment goes to the bill date in [date−10, date+25], used once. Automatic matches are redone each sync; your own marks and Undo/skip marks are kept), `answerHTML`, `renderCashMini`, `cashSheet(view)` (`ccView` = the month on screen), `updateCash`, `rowHTML`/`dayRowsHTML`, `extraSheet`, `cashEditSheet`.
  - Marks live in `cc.cleared[key][id]`: `key` = the month window the date falls in, or `'once'` for one-time extras. The card amount for a month is in `cc.amounts[windowKey][id]`.
  - A bill whose date passed counts today until marked paid. Income whose date passed is **not** counted.
  - Amount boxes don't redraw the rows the moment you leave them. Redrawing then would swallow a tap on "Mark paid".
- Goals (stored as `budget`, shown as "Goals"): `budgetState`, `renderBudget`, `budgetItemSheet`
- Business: `bizState`, `bizSeason`/`inSeason`/`amountOn`/`avgAmount`, `bizOccurrences`, `bizProject`, `bizSheet` (drop-downs `bsec`, open state in `biz.open`), `updateBiz`, `bizItemSheet`
- Settings: `settingsSheet` (iOS-style drop-downs `.set-sec`; summary IDs `ssum-*`, separate from the home `sum-*` IDs)
- Plaid: `loadPlaidLink`, `openLink`, `applyPlaidAccounts`, `plaidSettings`
- Face ID (WebAuthn passkey): `lock`, `unlock`, `offerFaceId`

## Features shipped (PRs #1–#20, all merged)
Accounts with graphs; liabilities; drag to reorder; collapsible groups; Face ID lock; Plaid (real accounts are connected, including Robinhood); swipe down to close sheets; celebrations; chart toggle (Net worth/Assets/Liabilities); Growth section; tap-through lists; Growth estimator (1–30 years); reorganized Settings with drop-downs; collapsible home sections; Settings → Home screen show/hide switches; **Monthly Cash Check** (Plaid available balance; Apple Card estimate labeled "Estimate - update from Wallet"; auto-clear by name for Rocket Mortgage/Allstate and by amount for paper checks; biweekly paycheck; worst/best case; **Additional income** with Expected/Maybe and "Mark received"); **Goals** (short/medium/long term; monthly/yearly/one-time; check off); **Monthly Cash Check rebuilt** (#18–#20: month windows 10th–9th, need-by-card-date answer, day-by-day with paychecks, Extras); **Business cash flow** (Huntington business checking; income/expenses; horizons 1M–5Y; lowest point; minimum balance; growth; Plaid 90-day averages; **seasonal amounts** with a growing season, default Apr–Oct; collapsible Money in/Money out/Assumptions).

## How each feature goes
1. Implement, then test with Playwright on an emulated iPhone 14 Pro (`devices['iPhone 14 Pro']`, fixed clock with `page.clock.install`, local server `python3 -m http.server 8765` from the repo). Check money math against a separate Python calculation where it matters, and look at screenshots.
2. Bump `sw.js` CACHE, add a README line, commit (with the attribution lines), and push to the dev branch.
3. Summarize in plain language, then ask **"Should I open the pull request so you can merge it?"** Only open it after the user says yes. Use `gh api repos/pannell34/account-dashboard-/pulls -X POST -f title=... -f head=<dev branch> -f base=main -F body=@file --jq .html_url`. GitHub MCP and `gh pr` don't work here; use `gh api` REST only.
4. When the user says "I merged it", wait for the Pages run (`gh api 'repos/pannell34/account-dashboard-/actions/runs?per_page=1'`) to finish successfully. Then tell them to fully close and reopen the app (twice if needed). This container can't reach github.io, so verify the deploy through the API or the `main` contents instead. If the deploy step fails with "No artifacts named github-pages were found" (a temporary GitHub problem, seen after #23), re-run it: `gh api -X POST repos/pannell34/account-dashboard-/actions/runs/<run id>/rerun-failed-jobs`.
5. Before the next feature, reset the dev branch from `origin/main`.

## Magic Trip (`disney/`)
- Live at https://pannell34.github.io/account-dashboard-/disney/ once merged. Plain HTML/CSS/JS, no build step, **free: no server, no keys**. Six resorts: `wdw`, `dl`, `dlp`, `tdr`, `hkdl`, `shdr`.
- `disney/data.js`: `window.MT_DATA` with built-in prices (Dec 2026) per resort: tickets, line-skip, hotels (by category), off-property presets, transfers, dining plans, restaurants (`REST`), seasons (`seasonOf`).
- `disney/app.js` (one IIFE): trips in `localStorage` `magictrip.v1` (`{v:1, plans, cur, tab}`). `normalize` fills defaults per resort. Math: `calcTickets`, `calcDrive`, `calcFly`, `calcStay(p,'disney'|'off')`, `calcFood(p,'plan'|'own')`, `calcExtras`, `calc`. `render()` builds a tab; `refresh()` updates `[data-out]`/`[data-html]` (registry `HTML`) without redrawing inputs, so taps aren't swallowed.
- **Hotel nights**: `p.hotel.nights` (null = the whole trip, follows the trip's length; `normalize` clamps it to 1…trip nights and turns "all nights" back into null). `hotelNights(p)` feeds `nightly()` (built-in average over those nights from arrival), `calcStay`, the Hotel tab and the hotel links' checkout date. Ticket days and rides to the parks still use the whole trip.
- **Food days**: `p.dining.days` (null = whole trip = nights + 1, follows the trip; `normalize` clamps to 1…nights+1). `foodDays(p)` = everyday food days and "meals the plan doesn't cover"; `planNights(p)` = max(1, foodDays − 1) for the dining plan price and its tips. Restaurants you add are counted as entered.
- **Prices**: each number is `pick(typed, built-in)` → "✓ Your price" or "Estimate". `links(p, tab)` builds the "Check today's prices" buttons (`HTML.check`): official ticket pages (`TIX_URL`; Hong Kong uses a Google search), Disney World resorts → https://disneyworld.disney.go.com/resorts/ (user's choice, for every WDW Disney hotel), Google Maps directions, AAA gas, Google searches for flights/resort/transfers/plans/menus, Booking.com (hotels) and Airbnb (`home`) with dates and party.
- `disney/sw.js` caches nothing (the user doesn't want offline); it just keeps Net Worth's cache out of `/disney/`.
- Testing: Playwright iPhone 14 Pro against `python3 -m http.server 8765`; check that no request leaves localhost.

## Seed Scout (`minecraft/`)
- Live at https://pannell34.github.io/account-dashboard-/minecraft/ once merged. Free, offline (own `minecraft/sw.js`: network first, saved copy after 4 s or offline; bump its `CACHE` (now `seedscout-v2`) on each release). The root `sw.js` skips `/minecraft/`.
- **Engine**: cubiomes (MIT, `minecraft/engine/cubiomes/`, commit in `VERSION`) + `engine/seedmap.c` (exports `sm_*`) + `engine/ores.c`, built to `minecraft/engine.wasm` with plain `clang --target=wasm32` by `engine/build.sh` (no Emscripten; tiny libc in `engine/libc/`, sin/cos/pow come from JS `Math`). `engine/tools/native.c` + `tools/wasm.mjs` compare native vs wasm (always identical so far). `engine/tools/dump.c` writes `data.js`. See `engine/README.md`.
- **Bedrock structures**: own MT19937 placement in `seedmap.c` (`be_conf` table of salt/spacing/range, `be_viable`). Checked against recorded in-game positions: seed 6666 villages (exact, 1.18 to newest; nearest to 0,0 = −168, 56), seed 4294972605 villages/desert temple/igloo/jungle temple/witch hut (exact), trial chambers (within 12 blocks). Bedrock strongholds are left out (rules unconfirmed); Nether/End Bedrock rules are unchecked.
- **Ores** (`ores.c`, Java 1.18+ Overworld only, unverified): big veins from the ore_veininess/vein_a/vein_b/gap noises (4×8×4 cell interpolation, positional random "minecraft:ore"); blobs = the FIRST attempt of each ore feature per chunk (WorldgenRandom over Xoroshiro, decoration seed, `setFeatureSeed(deco + index + 60000)`). Indices: iron_middle 12, iron_small 13, gold 14, gold_lower 15, diamond 18; 1.20+ (assumed 1.20.2+) adds diamond_medium 19 so large/buried = 20/21, copper_large/copper = 24/25 (else 19/20, 23/24). Later blobs depend on terrain and can't be predicted.
- **App**: `app.js` (one IIFE; state in `localStorage` `seedscout.v1`; `Engine` worker wrapper, 2 tile workers + 1 finder; map tiles 128 px; `findNearest`, `findBiome`, panel states home/results/info; home tabs Structures/Biomes/Ores in `S.homeTab`; `window.SeedScout` API for `ores.js`). My spot boxes are `type=text inputmode=numeric` with a +/− button each (keeps the keyboard open).
- **Biomes**: `findBiome` (worker) scans 1:16 in rings of 512-block squares, keeps going a little past the first hit (+1024 to 2048 blocks), floods each patch (8 neighbours) for its size, lists up to 5 patches at least 320 blocks apart (one-cell slivers only if nothing bigger), refines each spot at 1:4. Cave biomes (1.18+): searched at a fixed height (`CAVE_Y`: lush and dripstone Y 0, deep dark Y −52, where each is most common), and the spot's column is read with `sm_biome3d` for the Y range. "Show only this biome": `S.hl = {wid, dim, id, y}`, tile op takes `hl` and `y` (other biomes greyed), tile keys include the highlight, chip `#hlChip` turns it off. `surface_y` in `seedmap.c` was fixed: cubiomes reads heights in 1:4 units at every scale but 1, so 1:16 and coarser now also read the surface at Y 320 (before, the zoomed-out map read underground and could show cave biomes). `worker.js` ops: `avail`, `tile`, `structs`, `nearest`, `biomeAt`, `heights`, `findBiome`, `slime`, `oreArea`, `oreNearest`.
- Testing: Playwright iPhone 14 Pro against `python3 -m http.server 8765` (open `/minecraft/`); check no request leaves localhost. Compare answers with the native engine build.

## Rules the user cares about
- Never ask for secrets (Plaid keys, Cloudflare token, APP_TOKEN) in chat. They go only into GitHub Secrets. Remind the user not to screenshot secrets.
- No model names in commits or PRs.
- Keep the vibrant 16-bit style for animations. The user likes being shown exact labels and numbers that match their examples.
