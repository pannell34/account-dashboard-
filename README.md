# Net Worth — account dashboard for iPhone

A dark, colorful app for keeping track of all your accounts (Robinhood, banks, 401k, crypto, credit cards, loans) in one place. It runs as a **Progressive Web App**: you add it to your iPhone home screen, it gets its own **$** icon, and it opens full screen like a native app, even offline.

This repo also holds **Magic Trip**, a Disney vacation cost planner. It's a separate home-screen app; see [Magic Trip](#magic-trip--disney-vacation-planner) below.

## Features
- **Net worth hero chart.** A glowing gradient area chart. Drag a finger across it to see the value on any date. Ranges: 1W · 1M · 3M · YTD · 1Y · ALL.
- **Assets / Liabilities / Top mover** tiles.
- **One big chart with a toggle**: switch between the net worth line graph and Assets / Liabilities circle charts (broken down by type).
- **Tap the Assets or Liabilities tile** to see every account in it, with its share of the total.
- **Growth** section: net worth change over 1 month, 3 months, 6 months, this year, 1 year and all time, plus your average monthly change.
- **Growth estimator**: projects your net worth 1, 5, 10, 15, 20, 25 or 30 years out from your average monthly change (editable) and a yearly growth rate you pick.
- **Monthly change** bar chart covering the last 12 months.
- **Collapsible Assets and Liabilities drop-downs** with totals. Tap **Reorder** and drag the ⋮⋮ handle to put accounts in any order you like.
- **Account cards** with sparklines and change over the selected range. Tap one for its own chart, its balance history and editing.
- **Automatic balances with Plaid** (optional): connect banks, cards, loans and brokerages so balances refresh on their own. Manual accounts still work side by side.
- **Update balances** fills in every account on one screen. It's quick to do weekly while you look at Robinhood.
- **Face ID lock** (optional): offered the first time you open the app, and switchable in Settings → Require Face ID. It locks on launch and again after the app has been in the background for a minute. It works by saving a passkey on the iPhone, and iOS uses Face ID (or your passcode) to unlock it.
- **Monthly Cash Check**: answers *how much has to be in checking at the end of the month to cover the credit card payment and the bills that come out right after it*. A month runs from the 10th to the 9th (adjustable), named after the month it starts in. December = Dec 10 – Jan 9: Allstate Dec 23, Apple Card Dec 30, Rocket Mortgage Jan 3, paper checks Jan 5 and 9. Switch months with ‹ ›; it opens on the current month. The big tile shows your **Margin** (or how much you're **Short**) *at the Apple Card payment*: estimated checking that day − the card payment − any bills through the end of the window the paychecks don't cover (− your cushion). Below it: *Covered · no transfer needed* or *Transfer $X by <date>*, plus a warning if checking runs short earlier in the month. The home card's summary reads e.g. "Dec: margin $4,246.29". **Day by day** starts from today's checking balance (Plaid available balance, or typed in) and lists every paycheck, bill and extra in date order with the balance after each, so paychecks count on the day they land. Bills still to come out before the month starts (e.g. paper checks not cashed yet) are counted too. Bills whose date passed count until they're marked paid. Income whose date passed isn't counted (it's already in the balance if it came in). **Extras** are one-time or monthly bills or income on top of the regular ones. With Plaid, bills (by name; paper checks by "Check …" + exact amount) and extras (by match words) are marked paid automatically, each payment matched to the bill date it belongs to. The Apple Card amount is entered from Wallet each month (or estimated from the last payment, labeled *Estimate - update from Wallet*). There's also an optional cushion, a transfer-from account with its balance after the move, and a "How it adds up" summary.
- **Business cash flow**: start from the business checking balance (e.g. Huntington via Plaid, or typed in), add expected income and expenses (weekly, every 2 weeks, monthly, quarterly, yearly or one time, with optional end dates) and see the projected balance in 1, 2, 3 and 6 months and 1, 2 and 5 years, with a chart, the lowest point along the way, an optional minimum-balance warning, optional yearly growth for income and expenses, and "use my actual averages" from the last 90 days of Plaid transactions. Income or expenses that change by season (e.g. a client paying $1,860/month April–October and $400/month November–March) can be set to **Changes by season** once and are used every year; the growing-season months are set under Assumptions. Money in, Money out and Assumptions are drop-down sections that remember whether they are open.
- **Goals**: short, medium and long term goals, each monthly, yearly or one-time, with an optional target date (shows how much to save per month), saved-so-far progress and a note. The home card shows per-month, per-year and one-time totals, how much is attained, filters by term, and a checklist. One-time goals stay checked (with a celebration); monthly items reset each month and yearly items each year.
- **Choose what's on the home screen**: Settings → Home screen has an on/off switch for Overview, Highlights, Cash check, Growth, Monthly change, Growth estimator and Accounts (plus Show all).
- **Celebrations**: when you add an account or update a balance, one of four 16-bit full-screen animations plays, taking turns: **gold coins** pouring down into a sea of gold while a rich duck with $ signs for eyes swims around in it, to a slot-machine climb up the major scale and a jackpot; a pocket-sized **thunder god** who lands with a thunderclap, shouts "OH YA!", puts on shades and rides off in a chariot pulled by rainbow unicorns; a **rocket to the moon**; and two **sumo wrestlers** who collide in an explosion, faint, and gush coins from their belly buttons. Tap to skip. Preview each one, or switch them off, in Settings. Sound plays when the ringer is on.
- **Privacy toggle** (eye icon) hides every dollar amount.
- **Backup / restore** as JSON and **CSV import** (`date,account,balance[,type]`).
- No servers and no logins. Data stays in the phone's local storage.

## Put it on your iPhone
1. Host the folder. The easiest option is GitHub Pages: merge this branch into `main`, then in the repo go to **Settings → Pages → Build and deployment → Source: GitHub Actions**. The included workflow (`.github/workflows/pages.yml`) publishes the app to `https://<your-username>.github.io/<repo>/`.
   (On a free GitHub plan, Pages requires the repository to be public. The code is public but **your balances are not**, because they never leave your phone. Any static host such as Netlify or Cloudflare Pages also works.)
2. On your iPhone, open that URL in **Safari**.
3. Tap **Share → Add to Home Screen → Add**.

## Automatic balances with Plaid

Plaid's secret keys can't live inside the app, because the app's code is public. So the repo includes a tiny server in `worker/`, a free **Cloudflare Worker**. GitHub deploys it for you, so you can do all of this from your phone. The server stores nothing. Each bank connection's Plaid key is encrypted, and only your server can decrypt it.

### 1. Get Plaid keys
1. Sign up at **dashboard.plaid.com**.
2. Open **Developers → Keys** and copy your **client_id** and **Sandbox secret**.
3. Sandbox uses Plaid's test banks (sign in with `user_good` / `pass_good`). To connect your real accounts, request **Production** access in the Plaid dashboard, then use the **Production secret** instead. Plaid may charge for each connected account in Production, so check Plaid's pricing first.

### 2. Get Cloudflare keys (free)
1. Sign up at **dash.cloudflare.com** and open **Workers & Pages** once, so Cloudflare sets up your `workers.dev` address.
2. Copy your **Account ID**. It's shown on the Workers & Pages overview page.
3. Go to **My Profile → API Tokens → Create Token**, use the **Edit Cloudflare Workers** template, and copy the token.

### 3. Choose an access code
Make up a long password, for example four random words. The app sends it to prove the request is coming from you.

### 4. Add the secrets to GitHub
In this repo, go to **Settings → Secrets and variables → Actions → New repository secret** and add these five secrets:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | the Cloudflare token |
| `CLOUDFLARE_ACCOUNT_ID` | the Cloudflare account ID |
| `PLAID_CLIENT_ID` | Plaid client_id |
| `PLAID_SECRET` | Plaid Sandbox (or Production) secret |
| `APP_TOKEN` | your access code |

For real accounts, also add a **variable** (on the **Variables** tab) named `PLAID_ENV` with the value `production`.

### 5. Deploy
Go to **Actions → Deploy Plaid server → Run workflow**. When it finishes, your server is at
`https://networth-plaid.<your-subdomain>.workers.dev`. The full address appears in the workflow's log and in Cloudflare.

### 6. Connect the app
In the app, go to **Settings → Bank connections**, enter the server address and your access code, then tap **Save & test**. After that, the **+** button offers **Connect automatically** as well as **Add manually**.

Connected accounts show a small link icon. They refresh when you open the app (at most every 30 minutes) or when you tap **Refresh**. If a bank asks you to sign in again, the app tells you, and **Settings → Bank connections → Reconnect** fixes it. Disconnecting a bank keeps its accounts and history as manual accounts.

If you change `PLAID_SECRET` later, existing connections stop working, so remove them and connect again.

## About Robinhood
Robinhood has no official public API for personal account data, and unofficial ones require handing your password and 2FA to third-party code. You can connect Robinhood through Plaid's investments connection (see above) if Plaid supports your account. Otherwise, open Robinhood, then tap **Update balances** here and type in the totals. Each update becomes a point on your charts.

## Backups
iOS keeps home-screen app data separate from Safari. Use **Settings (gear) → Back up data** now and then. The file can be saved to Files or iCloud Drive.

## Magic Trip — Disney vacation planner

Magic Trip estimates what a whole Disney vacation costs, for any of the six Disney resorts: **Walt Disney World, Disneyland, Disneyland Paris, Tokyo Disney Resort, Hong Kong Disneyland and Shanghai Disney Resort**. It lives in the `disney/` folder and gets its own castle icon on the home screen.

Disney changes prices by date and demand, so Magic Trip **looks up today's prices on the web for your exact trip, automatically**. The built-in prices are only a fallback, used until live prices are set up or while a search is running.

### What it does
- **Trip**: where, when, how many nights and who's going (adults, kids and babies, who get in free). A countdown with a 16-bit castle and fireworks, a ticket-stub total with the cost per person, **Where the money goes**, and **Saving for it** (how much to put aside each month). Save several trips, copy one to try a change, and share a summary.
- **Tickets**: park days, ticket type (for example Park Hopper), kids' prices, **Skip the lines** (Lightning Lane or Premier Access, depending on the resort) and photos.
- **Travel**: **Drive**: gas, tolls, overnight stops, food on the road and wear on the car. **Fly**: fares for each person, checked bags, parking at your home airport and **Airport to hotel**. **Drive or fly?** shows both side by side.
- **Hotel**: **pick the exact Disney resort** and room type, or stay **Off property** (budget, mid-range or upscale hotel, or a vacation home) with resort fees, parking and getting to the parks. **Disney hotel or nearby?** compares the two.
- **Food**: the **Disney Dining Plan** (where one is offered), or **Pay as you go** with the actual Disney restaurants you plan to eat at, plus tax and tips. **Dining plan or pay as you go?** compares the two.
- Every price can be typed over. The app shows where each number came from: **what you typed**, **today's price** or **built-in estimate**.

### How live prices work
The app sends your trip details (destination, dates, party size, resort and so on, nothing personal) to your own small server, a free **Cloudflare Worker** in `prices-worker/`. That server asks Claude to search the web for today's Disney prices and sends the results back. Your Anthropic API key stays on the server and never goes on your phone.

- It searches **on its own** when you open the app or change your trip. If you only change one thing, like the resort, it looks up just that part.
- Prices it found stay good for 12 hours, then it looks again.
- **Cost:** each search is billed to your Anthropic account. Expect about **$0.30–$1 for a full search**, and less when only one part of the trip changed. To keep this under control there's a limit of **15 automatic searches a day**, which you can change under **Price server settings**. Searches you start with **Check again** don't count toward it. Also set a **monthly spend limit** in the Anthropic Console (**Settings → Limits**).
- Tap **What it found** to see the websites the prices came from.
- Magic Trip doesn't work offline. It always loads the newest version.

### Set up live prices
You'll reuse the Cloudflare keys and access code from the Plaid setup above. You only need one new key.

1. **Get an Anthropic API key.** Sign in at **console.anthropic.com**, add some credit under **Billing**, set a monthly limit under **Settings → Limits**, then go to **API Keys → Create Key** and copy it.
2. **Add it to GitHub.** In this repo go to **Settings → Secrets and variables → Actions → New repository secret**. Name: `ANTHROPIC_API_KEY`. Value: the key. The server also needs `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `APP_TOKEN`, which you already added for Plaid.
3. **Deploy.** Go to **Actions → Deploy Magic Trip price server → Run workflow**. When it finishes, your server is at `https://magictrip-prices.<your-subdomain>.workers.dev`, the same subdomain as your Plaid server.
4. **Connect the app.** In Magic Trip, on the **Trip** tab, tap **Turn on live prices**. Enter the server address and your access code (the same `APP_TOKEN` you use for Net Worth). If Net Worth is set up on the same phone, these may already be filled in. Tap **Save & test**. The first search starts right away and takes 1–2 minutes.

Never paste any of these keys into a chat, and don't take screenshots of them. They belong only in GitHub Secrets. If a key gets out, delete it in the Anthropic Console and make a new one.

### Put Magic Trip on your iPhone
1. In **Safari**, open **https://pannell34.github.io/account-dashboard-/disney/**
2. Tap **Share → Add to Home Screen → Add**.

## Local development
```sh
python3 -m http.server 8000   # then open http://localhost:8000 (Magic Trip: /disney/)
```
Files: `index.html`, `styles.css`, `app.js` (all logic and hand-built SVG charts, no dependencies), `sw.js` (offline cache), `manifest.webmanifest`, `icons/`.

Magic Trip: `disney/index.html`, `disney/app.js` (logic and screens), `disney/data.js` (built-in prices for all six resorts), `disney/styles.css`, `disney/sw.js` (no cache). Price server: `prices-worker/` (`npm test` runs its tests).
