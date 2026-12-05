# Working notes: where we are

Last updated: Dec 5, 2026. **PR #20 (Monthly Cash Check rebuilt) is merged and live.**
In progress: **the headline is now margin/short at the Apple Card payment** (the user asked for this; they said "the math and the build are good so far"). **PR #21 is open** and waiting for the user to merge it.
User's goal for the cash check (their words): "How much do I need at the end of the month in my first financial account to cover my credit card bill and any bills that come out of that account. Sometimes I have additional bills or income." Their choices: December = **card bill + bills right after** (Dec 10 – Jan 9), and **count paychecks**.
Next step: when the user says they merged it, follow step 4 below (fetch `main` on its own first; the dev branch gets deleted on merge).
Note: GitHub deletes the dev branch after each merge. Always `git fetch origin main` on its own first (a fetch that names the deleted branch fails and leaves `origin/main` stale), then recreate the branch from `origin/main` and push normally.

## The project
- **Net Worth** is a personal-finance PWA. The user runs it from their iPhone home screen. They aren't technical, so explain things in plain language with short steps.
- Repo: `pannell34/account-dashboard-`. Live site (GitHub Pages, deployed on each push to `main`): https://pannell34.github.io/account-dashboard-/
- Development branch: `claude/iphone-account-monitor-app-09cezz`. After each merged PR it was reset from `origin/main`.
- Plain HTML/CSS/JS. There is no build step and no dependencies.

## Files
| File | What it holds |
|---|---|
| `index.html` | App shell, home sections (`[data-fold]`), header buttons (`#btnCash`, `#btnBiz`, ...) |
| `app.js` (~2,800 lines, one IIFE) | Everything: state (`localStorage` key `networth.v1`), rendering, sheets, charts, Plaid client, cash check, goals, business, Face ID |
| `styles.css` | Dark, vibrant theme. New CSS is appended at the end. |
| `celebrate.js` | Four rotating 16-bit celebrations: coins + duck (slot-machine sound), thunder god, rocket, sumo |
| `sw.js` | Cache-first service worker. **Bump `CACHE` (now `networth-v25`) on every release** or phones keep the old version. |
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
3. Summarize in plain language, then ask **"Should I open the pull request so you can merge it?"** Only open it after the user says yes. Use `gh api repos/pannell34/account-dashboard-/pulls -X POST -f title=... -f head=claude/iphone-account-monitor-app-09cezz -f base=main -F body=@file --jq .html_url`. GitHub MCP and `gh pr` don't work here; use `gh api` REST only.
4. When the user says "I merged it", wait for the Pages run (`gh api 'repos/pannell34/account-dashboard-/actions/runs?per_page=1'`) to finish successfully. Then tell them to fully close and reopen the app (twice if needed). This container can't reach github.io, so verify the deploy through the API or the `main` contents instead.
5. Before the next feature, reset the dev branch from `origin/main`.

## Rules the user cares about
- Never ask for secrets (Plaid keys, Cloudflare token, APP_TOKEN) in chat. They go only into GitHub Secrets. Remind the user not to screenshot secrets.
- No model names in commits or PRs.
- Keep the vibrant 16-bit style for animations. The user likes being shown exact labels and numbers that match their examples.
