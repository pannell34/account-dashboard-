# Working notes: where we are

Last updated: Dec 7, 2026. **PRs #1–#24 are merged and live** (#22 = Magic Trip, the free Disney vacation planner at https://pannell34.github.io/account-dashboard-/disney/; #23 = hotel nights stepper + Disney World resorts link; #24 = food days stepper).
In progress (on `claude/affectionate-fermat-59aq85`, not merged yet): Tickets tab **Who needs tickets** (adults and kids steppers; user's ask, Dec 7, 2026: "On the ticket page I need a toggle the amount of adults and kids"; they chose "only park tickets", not a second copy of Who's going), and the Disney World Food links to Disney's dining pages (user said yes to that offer).
User's asks for Magic Trip (their words): estimators for "Tickets / Driving cost / Flying airplane cost / Hotel both Disney property and off property", pick the Disney resort, "Disney dining plan or Disney restaurants"; "Disney uses dynamic pricing. I want the app to search the criteria and estimate everything for up to date pricing estimates"; "Parks should include all international parks"; "I'm not concerned with the app working offline. I would want it to default to the most up-to-date pricing information available."; then (Dec 6, 2026) **"I don't want this app to cost anything"**.
Decision: a paid automatic price search (Anthropic API + a Cloudflare Worker, `prices-worker/`) was built, then **removed** because it cost money. Free AI search options (e.g. Google's free tier) have tiny, unpublished, changing limits, so they weren't used. Instead: built-in estimates + free "Check today's prices" links, and the user types what they find. Don't add anything that costs money without asking.
Next step: ask "Should I open the pull request so you can merge it?" Earlier, the user was told to add Magic Trip to the home screen and tap each "Check today's prices" button once to confirm it opens the right page (links couldn't be opened from the cloud container).
Note: GitHub deletes the dev branch after each merge. Always `git fetch origin main` on its own first (a fetch that names the deleted branch fails and leaves `origin/main` stale), then recreate the branch from `origin/main` and push normally.

## The project
- **Net Worth** is a personal-finance PWA. The user runs it from their iPhone home screen. They aren't technical, so explain things in plain language with short steps.
- Repo: `pannell34/account-dashboard-`. Live site (GitHub Pages, deployed on each push to `main`): https://pannell34.github.io/account-dashboard-/
- Development branch: now `claude/affectionate-fermat-59aq85` (earlier: `claude/iphone-account-monitor-app-09cezz`). After each merged PR, reset it from `origin/main`.
- Plain HTML/CSS/JS. There is no build step and no dependencies.

## Files
| File | What it holds |
|---|---|
| `index.html` | App shell, home sections (`[data-fold]`), header buttons (`#btnCash`, `#btnBiz`, ...) |
| `app.js` (~2,800 lines, one IIFE) | Everything: state (`localStorage` key `networth.v1`), rendering, sheets, charts, Plaid client, cash check, goals, business, Face ID |
| `styles.css` | Dark, vibrant theme. New CSS is appended at the end. |
| `celebrate.js` | Four rotating 16-bit celebrations: coins + duck (slot-machine sound), thunder god, rocket, sumo |
| `sw.js` | Cache-first service worker. **Bump `CACHE` (now `networth-v26`) on every release** or phones keep the old version. It skips everything under `/disney/`. |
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
- **Ticket people**: `p.tickets.adults` / `p.tickets.kids` (null = everyone going, follows Who's going; `normalize` clamps to 0…party and turns "everyone" back into null). `tixWho(p)` feeds `calcTickets` (tickets and per-person line-skip) and the Tickets tab. Hotel, food, travel and the per-person total still use the whole party (`who(p)`).
- **Prices**: each number is `pick(typed, built-in)` → "✓ Your price" or "Estimate". `links(p, tab)` builds the "Check today's prices" buttons (`HTML.check`): official ticket pages (`TIX_URL`; Hong Kong uses a Google search), Disney World resorts → https://disneyworld.disney.go.com/resorts/ (user's choice, for every WDW Disney hotel), Disney World food → https://disneyworld.disney.go.com/dining/ (pay as you go) or https://disneyworld.disney.go.com/dining/plans/ (dining plan), Google Maps directions, AAA gas, Google searches for flights/resort/transfers/plans/menus, Booking.com (hotels) and Airbnb (`home`) with dates and party.
- `disney/sw.js` caches nothing (the user doesn't want offline); it just keeps Net Worth's cache out of `/disney/`.
- Testing: Playwright iPhone 14 Pro against `python3 -m http.server 8765`; check that no request leaves localhost.

## Rules the user cares about
- Never ask for secrets (Plaid keys, Cloudflare token, APP_TOKEN) in chat. They go only into GitHub Secrets. Remind the user not to screenshot secrets.
- No model names in commits or PRs.
- Keep the vibrant 16-bit style for animations. The user likes being shown exact labels and numbers that match their examples.
