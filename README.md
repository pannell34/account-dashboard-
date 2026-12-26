# Net Worth — account dashboard for iPhone

A dark, colorful app for keeping track of all your accounts (Robinhood, banks, 401k, crypto, credit cards, loans) in one place. It runs as a **Progressive Web App**: you add it to your iPhone home screen, it gets its own **$** icon, and it opens full screen like a native app, even offline.

This repo also holds two more home-screen apps: **Magic Trip**, a Disney vacation cost planner (see [Magic Trip](#magic-trip--disney-vacation-planner)), and **Seed Scout**, a Minecraft seed map and structure finder (see [Seed Scout](#seed-scout--minecraft-seed-map)).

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
- **Automatic balances with Plaid** (optional): connect banks, cards, loans and brokerages so balances refresh on their own. Manual accounts still work side by side. Some banks (First Financial, early in the morning) report $0 while they run their overnight update. When a bank, savings or investment account that had money suddenly comes back as exactly $0, the app keeps its last real balance and says so (*First Financial sent $0, kept last balance*) until the bank sends a real one. If the $0 lasts 12 hours, or you type 0 yourself, it counts. Cards and loans can drop to $0 right away, because a paid-off card really is $0.
- **Update balances** fills in every account on one screen. It's quick to do weekly while you look at Robinhood.
- **Face ID lock** (optional): offered the first time you open the app, and switchable in Settings → Require Face ID. It locks on launch and again after the app has been in the background for a minute. It works by saving a passkey on the iPhone, and iOS uses Face ID (or your passcode) to unlock it.
- **Monthly Cash Check**: answers *how much has to be in checking at the end of the month to cover the credit card payment and the bills that come out right after it*. A month runs from the 10th to the 9th (adjustable), named after the month it starts in. December = Dec 10 – Jan 9: Allstate Dec 23, Apple Card Dec 30, Rocket Mortgage Jan 3, paper checks Jan 5 and 9. Switch months with ‹ ›; it opens on the current month. The big tile shows your **Margin** (or how much you're **Short**) *at the Apple Card payment*: estimated checking that day − the card payment − any bills through the end of the window the paychecks don't cover (− your cushion). Below it: *Covered · no transfer needed* or *Transfer $X by <date>*, plus a warning if checking runs short earlier in the month. The home card's summary reads e.g. "Dec: margin $4,246.29". **Day by day** starts from today's checking balance (Plaid available balance, or typed in) and lists every paycheck, bill and extra in date order with the balance after each, so paychecks count on the day they land. Bills still to come out before the month starts (e.g. paper checks not cashed yet) are counted too. Bills whose date passed count until they're marked paid. Income whose date passed isn't counted (it's already in the balance if it came in). **Extras** are one-time or monthly bills or income on top of the regular ones. With Plaid, bills (by name; paper checks by "Check …" + exact amount) and extras (by match words) are marked paid automatically, each payment matched to the bill date it belongs to. The Apple Card amount is entered from Wallet each month (or estimated from the last payment, labeled *Estimate - update from Wallet*). There's also an optional cushion, a transfer-from account with its balance after the move, and a "How it adds up" summary.
- **Business cash flow**: start from the business checking balance (e.g. Huntington via Plaid, or typed in), add expected income and expenses (weekly, every 2 weeks, monthly, quarterly, yearly or one time, with optional end dates) and see the projected balance in 1, 2, 3 and 6 months and 1, 2 and 5 years, with a chart, the lowest point along the way, an optional minimum-balance warning, optional yearly growth for income and expenses, and "use my actual averages" from the last 90 days of Plaid transactions. Income or expenses that change by season (e.g. a client paying $1,860/month April–October and $400/month November–March) can be set to **Changes by season** once and are used every year; the growing-season months are set under Assumptions. Money in, Money out and Assumptions are drop-down sections that remember whether they are open.
- **Goals**: short, medium and long term goals, each monthly, yearly or one-time, with an optional target date (shows how much to save per month), saved-so-far progress and a note. The home card shows per-month, per-year and one-time totals, how much is attained, filters by term, and a checklist. One-time goals stay checked (with a celebration); monthly items reset each month and yearly items each year.
- **Business goals**: a second list that works exactly like Goals, for the business. It has its own home card (right under Business), totals, filters and checklist, and is kept completely apart from the personal goals. Turn it off in Settings → Home screen if it isn't needed.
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

**It's free.** No accounts, no keys, no servers and nothing to pay for. Your trips stay on your phone.

### What it does
- **Trip**: where, when, how many nights and who's going (adults, kids and babies, who get in free). A countdown with a 16-bit castle and fireworks, a ticket-stub total with the cost per person, **Where the money goes**, and **Saving for it** (how much to put aside each month). Save several trips, copy one to try a change, and share a summary.
- **Tickets**: **Who needs tickets** sets how many adults and kids need park tickets (it starts at everyone going; tap − for anyone who won't need one, like an annual passholder). Park days, ticket type (for example Park Hopper), kids' prices, **Skip the lines** (Lightning Lane or Premier Access, depending on the resort) and photos. **Special parties**: Disney's evening events with their own ticket (at Disney World: Mickey's Not-So-Scary Halloween Party, Mickey's Very Merry Christmas Party, Disney Jollywood Nights, Disney After Hours and H2O Glow After Hours; at Disneyland: Oogie Boogie Bash and Disneyland After Dark). The ones in season during your dates get a **Nights going** button, a price box and a link to Disney's page for dates and prices. The other four resorts' holiday events come with a regular park ticket.
- **Travel**: **Drive**: gas, tolls, overnight stops, food on the road and wear on the car. **Fly**: fares for each person, checked bags, parking at your home airport and **Airport to hotel**. **Drive or fly?** shows both side by side.
- **Hotel**: **Nights at the hotel** sets how many nights the hotel estimate covers (from the night you arrive; it starts at your whole trip). **Pick the exact Disney resort** and room type, or stay **Off property** (budget, mid-range or upscale hotel, or a vacation home) with resort fees, parking and getting to the parks. **Disney hotel or nearby?** compares the two.
- **Food**: **Days of eating** sets how many days the food estimate covers (from the day you arrive; it starts at your whole trip, counting the days you arrive and leave). The **Disney Dining Plan** (where one is offered, priced per night: 6 days of eating = 5 nights), or **Pay as you go** with the actual Disney restaurants you plan to eat at, plus tax and tips. **Dining plan or pay as you go?** compares the two.

### Where the prices come from
Every price starts as a **built-in estimate** (from December 2026), adjusted for your dates, the season, weekends and your party size.

Disney changes prices by date and demand, so each tab has a **Check today's prices** card. Its buttons open the real price pages for your trip, with your dates and party filled in where the site allows it:
- **Tickets**: the official Disney ticket page for that resort, and the line-skip prices.
- **Travel**: Google Maps driving directions from your home city (miles and tolls) and AAA gas prices, or a flight search from your home airport for your dates, and the airport-to-hotel ride.
- **Hotel**: for Disney World resorts, Disney's official resorts page (https://disneyworld.disney.go.com/resorts/); for other Disney resorts, a search for that hotel on your hotel dates; off property, Booking.com (hotels) or Airbnb (vacation homes) near the parks for your hotel dates.
- **Food**: for Disney World, Disney's official dining pages (restaurants and menus at https://disneyworld.disney.go.com/dining/, dining plans at https://disneyworld.disney.go.com/dining/plans/); for other resorts, a search for the dining plan's price or restaurant menus. Each restaurant you add also gets its own **Menu and prices** link.

Type what you find into the price box. It's marked **✓ Your price** and used everywhere instead of the estimate. Tap **Use the estimate** to go back.

### Put Magic Trip on your iPhone
1. In **Safari**, open **https://pannell34.github.io/account-dashboard-/disney/**
2. Tap **Share → Add to Home Screen → Add**.

Magic Trip doesn't work offline. It always loads the newest version.

## Seed Scout — Minecraft seed map

Seed Scout is an easier, home-made alternative to Chunkbase. Type in a Minecraft seed and where you're standing, pick a structure, and it lists the nearest ones with their **X Y Z**, how far they are and which way to go. It lives in the `minecraft/` folder and gets its own pixel-map icon.

**It's free.** No accounts, no keys, no servers and no ads. The whole map is worked out on the phone, so it **works offline** after the first visit and your seeds go nowhere.

### What it does
- **Java and Bedrock**, with a version picker (Java 1.12 to 1.21.4 or newer, Bedrock 1.18 to 1.21.50 or newer). Save several worlds and switch between them.
- **My spot**: type your X Y Z from the game. The iPhone number pad has no minus key, so each box has a **+/−** button for negative numbers. It's saved for each world and each dimension, and shows the matching Nether (or Overworld) X and Z for lining up portals (÷8 or ×8). If you haven't typed a Nether spot, it's worked out from your Overworld spot (÷8), and the other way round, so Nether searches start from the right place.
- **Three tabs** under My spot: **Structures**, **Biomes** and **Ores**.
- **Find the nearest…** any structure: village, pillager outpost, desert temple, jungle temple, witch hut, igloo, woodland mansion, ocean monument, shipwreck, ocean ruins, buried treasure, ruined portal, trail ruins, ancient city, trial chambers, stronghold (Java), mineshaft, geode, desert well and world spawn (Java). Each result shows X Y Z, the distance, the direction with an arrow, and how far up or down. Buttons copy the X Y Z or a `/tp` command, or make the spot your new "my spot".
- **Biomes** (its own tab): every biome of your version, in groups (caves, oceans, mountains, snowy, deserts, jungles, forests, plains), with a box to type a name. Tap one to get the **5 nearest separate places** with it: X Y Z, distance, direction and roughly how big each patch is. **Cave biomes** (lush caves, dripstone caves, deep dark; 1.18 and newer) are found underground, with how deep to dig. The map greys out every other biome so the one you picked stands out (tap ✕ on the label to show all biomes again).
- **Slime chunks** (in the Structures tab): the 5 nearest slime chunks, each with the exact blocks it covers, and the 3 best spots for a slime farm within 1,000 blocks (the most slime chunks in range: 128 blocks in Java, 44 in Bedrock). Slime chunks also show in green on the map.
- **Nether and End**: a switch at the top. Nether fortresses, bastions and Nether ruined portals; End cities (Java says which ones have a ship with elytra), with the End's islands drawn on the map.
- **The map**: biome colors from Minecraft's own world generation. Drag, pinch to zoom, double-tap, and tap anything for details. Layers for every structure, slime chunks and a coordinate grid.
- **Search box**: type a structure, an ore, a biome (e.g. "cherry grove" finds the nearest one), or coordinates ("100 -250" goes there).
- **Ores**: every ore in the game, with a mining guide for both editions (best Y level and tips): diamonds, iron, gold, copper, coal, redstone, lapis lazuli and emeralds in the Overworld, and ancient debris, nether quartz and nether gold in the Nether. For **Java 1.18 and newer** it also predicts **diamond, gold, iron, copper, coal, redstone and lapis spots and big iron and copper veins** near you, and can show them on the map (emeralds and the Nether ores get the guide only). These predictions **haven't been checked in the game yet**, and the app says so: dig at one spot first. Bedrock hides where ores go, so it gets the guide only.
- Bedrock strongholds aren't shown, because their rules couldn't be confirmed. The app suggests following an Eye of Ender instead.
- **Commands** (tap **/** at the top): every Minecraft command, made for kids learning to type them. Pick **Java** or **Bedrock**, then a group (⭐ Best ones, Game & rules, Time & weather, Items, Players, Mobs, Building, Finding things, Chat, Sounds & screen, Tricky ones, Servers, All), or type a word like "fly", "night" or "pig". Each command shows what it does in plain words, **how to type it** (white words exactly as shown, purple words swapped for your own, dashed words optional, with what each purple word means), and examples to copy, each part labelled. **🔊 Read it to me** and **🔤 Spell it** say it out loud ("slash, g, i, v, e"). It says when a command needs cheats, when it's careful (like /kill or /fill), and when it's only in Java or only in Bedrock (with a tip for the other one). "How to type commands" explains turning cheats on, the chat, @s and ~ ~ ~. You can also type "/give" in the map's search box.

### How exact is it?
- Java structures and biomes come from cubiomes, a widely used open-source library that copies Minecraft's own world generation.
- Bedrock villages, temples, igloos and witch huts matched positions recorded in the real game exactly, and trial chambers came within a few blocks. Other Bedrock structures follow the same rules but haven't been checked one by one.
- Heights are estimates (marked ≈). Ore spots are predictions (see above).
- Biomes are checked every 16 blocks, so a biome's edges can be a few blocks off and very small patches can be missed.
- For versions newer than 1.21.4, Seed Scout uses the 1.21.4 rules.
- Commands: every **Java** example was checked against Java's own list of commands (version 26.1, plus 1.21.6 for the older game-rule names) and its lists of items, blocks, mobs, effects, enchantments, particles and sounds. **Bedrock** examples were checked against Bedrock's lists of items, blocks, mobs, biomes and enchantments, and against the patterns on each page; Bedrock's command rules aren't published in a form that could be checked, so those were written by hand. A few Bedrock commands for map makers (aimassist, controlscheme, volumearea, changesetting, reloadconfig, permission) are left out because their spelling couldn't be confirmed. The Java version where game rules switched to names like `keep_inventory` isn't known exactly, so the app shows both spellings ("Java 1.21.6 and older").

### Put Seed Scout on your iPhone
1. In **Safari**, open **https://pannell34.github.io/account-dashboard-/minecraft/**
2. Tap **Share → Add to Home Screen → Add**.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.

## Local development
```sh
python3 -m http.server 8000   # then open http://localhost:8000 (Magic Trip: /disney/)
```
Files: `index.html`, `styles.css`, `app.js` (all logic and hand-built SVG charts, no dependencies), `sw.js` (offline cache), `manifest.webmanifest`, `icons/`.

Magic Trip: `disney/index.html`, `disney/app.js` (logic, screens and the price-check links), `disney/data.js` (built-in prices for all six resorts), `disney/styles.css`, `disney/sw.js` (no cache).

Seed Scout: `minecraft/index.html`, `minecraft/app.js` (map, finding, worlds, screens), `minecraft/ores.js` (ore spots), `minecraft/commands.js` (the Commands page) and `minecraft/commands-data.js` (every command, in kid-friendly words), `minecraft/worker.js` (runs the engine off the main thread), `minecraft/engine.wasm` (world generation, built from `minecraft/engine/`; see `minecraft/engine/README.md`), `minecraft/data.js` (versions, structures, biome names and colors), `minecraft/sw.js` (offline cache).

After changing `minecraft/commands-data.js`, check every example (needs Node 18+ and the free [minecraft-data](https://www.npmjs.com/package/minecraft-data) package, MIT):
```sh
npm pack minecraft-data && tar xzf minecraft-data-*.tgz
node minecraft/tools/check-commands.mjs package/minecraft-data/data   # "All good." or a list of problems
```
