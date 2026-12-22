# Plan: one demo site, editable short links, themes as data

**Read when:** changing themes, modes, demo links, or where the demo is deployed

Status: proposed, 2026-12-09. Nothing below is built yet.

## Problems

- **Two deploys disagree.** `ask-nanci.vercel.app` serves `main`, which is 239 commits behind `embed`. Features such as `?onboarded` work on one URL and not the other. Links on the old one are being watched, so it cannot jump forward in one go.
- **A new brand needs a code change and a deploy.** A theme is spread across `theme-logos.ts`, a `[data-theme]` block in `globals.css`, `sources.ts` and a `case` in `parseMode`.
- **Modes mix brand with layout.** `tib`, `carrier-embed` and `talus-embed` each hard-code a brand and a surface together, so every new combination is a new mode.
- **A link is its settings.** Changing a demo means making a new URL, then finding and replacing every copy of the old one.
- **Nobody knows where links are displayed.** The only record is the hand-kept `EXPLICIT_EMBEDS` list in `scripts/demo-urls.ts` and the Webflow `Demo URL` overrides.

## Goals

1. `ask-nanci.vercel.app` is the only demo URL. Links move to the new system one at a time, and a link already out does not change until it is replaced.
2. A password-protected studio lists every demo, its theme and its links.
3. A theme is created and edited in the UI, with no deploy.
4. A demo is a set of options, and presets cover the common shapes.
5. A short link such as `/d/tib/cash-flow` never changes. Editing its settings updates every place it is shown.
6. Each link records the sites it is displayed on.

Flows stay hand-authored in code. Scopes (carrier, resy) stay in code, because they decide which flows exist.

## Step 1: new links beside old ones

Switching `ask-nanci.vercel.app` to new code in one go changes every link already out, the Webflow embeds included, while people are watching them. Leave the old code serving old links, and add the new system next to it on the same domain.

- **Old links:** `ask-nanci.vercel.app` keeps serving the current `main` build. Every existing URL behaves exactly as it does today.
- **New links:** the new code deploys from `embed` through the existing `aperia-ask-nanci-embed` project. The `ask-nanci` project sends `/d/*`, the studio and `/api/demos/*` to it with rewrites in `vercel.json`. This is the Next.js multi-zone setup, and the new app sets `assetPrefix` so its scripts and styles load from its own deployment.
- **The one change to the old side** is that `vercel.json`. Its redeploy rebuilds the same code from `efa60c8`. Note the current production deployment first, so a rollback is one click with no rebuild.
- **Moving a link:** create a short link with the same settings as an old one, check it, then swap it into its Webflow component. Each swap is one link and can be undone by putting the old URL back.
- **Retiring the old code** happens last, when no old link is left in the inventory from step 2. That is step 7.

Do this on a day with no demo scheduled, and ask before the push.

Check: a smoke test that loads every **live** URL from the list `npm run demo:urls` generates, and fails on a page error. Run it against production after the `vercel.json` deploy, and in CI on every push to the new project.

## Step 2: storage, "seen on", and an inventory of old links

Old links cannot be replaced until each one is found. The old code is not touched to record them, so the inventory comes from where they are placed.

- **Storage:** Neon Postgres from the Vercel Marketplace, set by `DATABASE_URL`. Without it, local dev and tests run PGlite, the same Postgres in-process. Logos are stored as data URLs up to 300 KB; Vercel Blob replaces that if logos grow.
- **Beacon:** on load, a short link sends one `POST /api/seen` with its ID, `location.ancestorOrigins`, and `document.referrer`. The server stores each displaying site once per link, with first-seen and last-seen dates. No IP address is stored.
- **Limit:** browsers send only the site's origin across sites, not the page path. `sales.tib.com` is recorded; `sales.tib.com/products` usually is not. A load with no referrer is recorded as "direct".
- **Old links:** read the `Demo URL` overrides through the Webflow API, with the page each one sits on. Add anything placed outside Webflow by hand. This list is the inventory of old links still to replace.

Check: a test that the beacon payload holds no IP and no user agent. A test that a repeat sighting updates last-seen without adding a row.

## Step 3: a demo is a set of options

Replace `ParsedMode` with one `DemoConfig` object. Every entry point produces a `DemoConfig`, and `AppShell` reads only that.

| Option | Values |
|---|---|
| `theme` | a theme ID |
| `layout` | `page` / `widget` |
| `sidebar` | `full` / `brand` / `hidden` |
| `start` | `welcome` / `catalog` / `flow` |
| `flow` | a flow slug; required when `start` is `flow` |
| `otherFlows` | `allowed` / `blocked` |
| `input` | `free` / `flow-steps` / `hidden` |
| `end` | `stop` / `loop` / `replay` |
| `autoplay` | boolean |
| `startWhen` | `load` / `visible` |
| `frameBar` | `shown` / `hidden` |
| `onboarding` | `show` / `skip` / `force` |
| `partnerBranding` | boolean (today's `brand=generic`) |
| `scope` | a scope ID or none |

- **Presets:** `full-app`, `single-flow`, `widget`, `card`. The `card` preset is the widget with the frame bar hidden, other flows blocked, input hidden, `end: loop` and `startWhen: visible`. A preset fills in options, and each option can still be changed.
- **Old modes:** each `case` in `parseMode` becomes a preset plus a theme. `?mode=tib&flow=13&autoplay&onboarded` resolves to the same `DemoConfig` it means today.
- **Invalid combinations:** one `validateDemoConfig` function rejects them, such as `sidebar: hidden` with `input: free` and `otherFlows: blocked`. The builder and the server both call it.
- **New behaviour:** `sidebar: brand`, `input: flow-steps`, `end: replay`, `startWhen: visible`, `frameBar: hidden` and blocking typed prompts for other flows do not exist yet. Build them here.
- **`startWhen: visible`:** today every autoplay embed starts on page load, so a card below the fold has finished or looped before anyone scrolls to it. The app watches its own frame with an `IntersectionObserver`, which measures against the top page even across origins. It starts the flow when the card comes into view and pauses it when the card leaves.

Check: a table test that every old mode URL in the demo URL list resolves to the expected `DemoConfig`. A test for each new option. A test for each rule in `validateDemoConfig`.

## Step 4: short links and shared storage

- **Route:** `/d/[demo]/[alias]` loads the stored `DemoConfig` on the server and renders the app with it. An unknown alias shows a "demo moved" page. Step 6 sets out how demos and aliases relate.
- **Editing:** a link follows edits by default. **Freeze** copies the current theme into the link, so later theme edits do not reach it.
- **Studio data:** the step 6 studio reads and writes demos and links here instead of localStorage. Each link shows the **seen on** sites from step 2.
- **Old links:** a tab lists the inventory from step 2, with how many are left. A **Convert** button creates a short link with the same settings. Mark an old link replaced once its Webflow component points at the short link.
- **Password:** `proxy.ts` guards the studio and every write under `/api/demos` with one shared password from the `DEMOS_PASSWORD` env var, held in a signed cookie. Short links and the app stay public.

Check: a test that `/api/demos` writes return 401 without the cookie. A test that `/d/[demo]/[alias]` renders the stored config, and that an unknown alias renders the "moved" page.

## Step 5: themes as data

- **Record:** `{ id, name, logos: { frame, sidebar?, sidebarCollapsed? }, logoOn: "dark" | "light", primary, gradientFrom, gradientTo, accounts? }`.
- **Runtime:** `useAppTheme` sets the CSS variables from the record on `<html>`, so the `[data-theme]` colour blocks in `globals.css` go away. Theme-specific CSS rules (the Talus logo whitening) become the `logoOn` setting.
- **No flash:** `/d/[demo]/[alias]` renders on the server with the theme's variables inline, so the first paint is already branded.
- **Built-in themes:** the 12 current themes stay in code as records. They load when storage is empty or down, and the editor shows them read-only, with a **Duplicate** button.
- **Editor:** start from the theme editor in `/studio` (formerly `/generator`), which already edits the `[data-theme]` values and previews them on DS5 components, but ends in a CSS block to paste by hand. Change it to save a theme record instead. Add a logo upload, colours picked from the logo, and the `logoOn` setting.

Check: a screenshot test of each built-in theme before and after the change; they must match. A contrast test that rejects a primary colour failing WCAG AA against white text.

## Step 6: Demo Studio, an index and a page per demo

The prototype at `/studio` (branch `demo-studio`; `/generator` redirects there) puts themes, the editor and links on three separate tabs. A demo is a theme plus the links made from it, so splitting them makes you hold that relationship in your head. Organise the studio by demo instead.

### Model

- **Demo:** one brand or prospect, such as "TIB". It owns one theme (colours, logo, `logoOn`) and the defaults its links start from (layout, onboarding, partner branding, scope).
- **Link:** one way of playing that demo, such as "cash flow, autoplay, widget". It holds an alias, the step 3 options that differ from the demo's defaults, and a **placed on** note.
- **Theme edits reach every link in the demo.** The theme editor shows "used by 5 links" before you save, so the reach is visible. A frozen link keeps the theme it had when it was frozen.
- **Built-in brands are demos from the start.** The 12 current themes appear as demos, with one link per mode already in use, so the studio is useful on day one.

### Alias

- **The alias is the address.** A link's URL is `ask-nanci.vercel.app/d/<demo>/<alias>`, such as `/d/tib/cash-flow`.
- **Aliases are unique within a demo**, so two demos can both have `cash-flow`.
- **The alias is filled in from the name, then kept.** Renaming a link does not change its alias, so fixing a typo in the name breaks nothing.
- **Changing an alias warns first.** The link's form says that the old address stops working after 30 days, and lists the **placed on** and **seen on** sites. Until then the old alias redirects to the new one.
- **A demo's URL works the same way.** `<demo>` changes only when someone edits the URL in Edit Demo, which says what happens to shared links before it saves. Links under the old URL redirect for 30 days. No other demo can take the old URL during that time.

### Page 1: the index

One row per demo: logo, name, number of links, sites seen on, last edited. Search filters by name or by site. **New demo** copies the theme of any demo in the list, the white-label one unless another is picked. The copy also plays the same flows. After that the two demos are separate. Select a row to open its page. Each row has **Edit** and **Delete** buttons, which open the same dialogs as the demo page.

### Page 2: the demo page

The page shows a demo and never holds a form. Every edit opens in a dialog over the page, with its own Save Changes and a prompt before unsaved edits are lost.

- **Header:** a breadcrumb to the index, the logo on the frame colours, the name, the URL and the number of links. **Edit** changes the name and URL. **Delete** asks first.
- **Theme tab:** the live app in the demo's theme, inside the browser window that the downloaded image shows and in the same proportions. **Edit Theme** opens the token editor. **Download Image** saves a PNG of the welcome screen in the demo's theme, inside a drawn browser window, at twice its size (2088 by 1528 pixels). It captures the app at `?still`, which shows the standard welcome screen and questions with no sidebar, for every demo. **Reset** goes back to the built-in theme, and saves with Save Changes like any other edit.
- **Links tab:** two switches, then a table with one row per link: name, address, layout and flow. **Add Link** and the row's name open the same form: name, alias, the step 3 options, and a live preview. The warning before an address changes also names the sites the link was opened from. The address has a button that opens the link in a new tab. Each row copies a sales link (`?for=sales`) or a leave-behind link (`?for=leave-behind`), as a full URL. The address only names the audience. The switches say whether each audience's links autoplay, for every link of the demo, so a change reaches every page with no new address. `?autoplay=0` and `?autoplay=1` are earlier addresses that read as sales and leave-behind. An address with neither follows **Autoplay Plain Address** in the link's form. A link that does not autoplay asks the first question on load, then waits for a click before each next one. In the widget layout it waits for the **Ask** button first. A flow with no steps plays to its end either way. A short link ignores every other setting in its query string. Its menu holds activity, duplicate and delete. **View Activity** opens a sheet with the sites that opened the link, and the first and last date for each. The form shows **Partner Branding in Offers** only when the flow, or a flow the welcome screen leads to, opens a financing offer. A new link starts with it off.
- **Addresses:** `/studio/<demo>?tab=links` opens the Links tab, and `&link=<alias>` opens that link's form.
- **Not built yet:** defaults for new links, freezing a link.

Check: a test that a duplicate alias within a demo is rejected. A test that renaming a link keeps its alias. A test that a changed alias redirects from the old one. An end-to-end test that creates a demo, adds a link, opens `/d/<demo>/<alias>` and sees the chosen theme and flow.

### Cards on a marketing page

A marketing page shows several demos as cards, one iframe per card, each playing one flow. The Merchant Money group in Webflow works this way today, with one `concept-embed` URL per card.

- **A card is a link.** Use the `card` preset, so each card plays only its own flow and nothing in it leads elsewhere.
- **A collection is one placement of cards**, such as "Merchant Money group on the storybrand page". It lists links from any demo, in card order. The studio index gets a **Collections** tab beside the demos.
- **Embed code per collection.** Each collection gives its card iframes ready to paste, with `loading="lazy"` and the card size set. A later option is one `<script>` that renders the whole collection, so adding or reordering cards needs no Webflow edit. That trades away Webflow control of the card design, so it stays a choice per collection.
- **Weight.** Every card is a full copy of the app. Six cards load six copies, which is slow on a phone. `loading="lazy"` and `startWhen: visible` keep that to the cards in view. Measure a six-card page on a mid-range phone before adding more.

Check: a test that a `card` link blocks typed prompts for other flows. An end-to-end test that a card below the fold has not started until it is scrolled into view.

### Status

Built on branch `demo-studio`: the index, the demo page, the theme editor, link rows, aliases with redirects, `/d/<demo>/<alias>` with "seen on" from the Referer header, and the `STUDIO_PASSWORD` guard. A demo with its own theme adds `?studio=<demo>`, and the app paints that theme after it loads, so the built-in theme shows for a moment first; step 5 removes that. Collections, the `card` preset and the step 3 options beyond today's query strings are not built yet.

To go live on the `aperia-ask-nanci-embed` project: add a Neon database (sets `DATABASE_URL`), set `STUDIO_PASSWORD`, and redeploy. Until then the deployed studio answers that it is locked.

## Step 7: retire the old code

When the inventory shows no old link left, fast-forward `main` to `embed` and drop the rewrites. `main` then becomes the working branch, and the working-style rule "never touch `main`" changes to match. Keep old query URLs working there through the old-mode presets from step 3, for any copy nobody found.

Check: the step 3 table test already covers old URLs on the new code.

## Order and size

| Step | Depends on | Size |
|---|---|---|
| 1. New links beside old ones | none | small; one config file on the old side |
| 2. Storage, "seen on", old-link inventory | 1 | small |
| 3. `DemoConfig` and options | none | large; touches `AppShell` and `AskNanciContext` |
| 4. Short links and shared storage | 2, 3 | medium |
| 5. Themes as data | 2, 3 | medium |
| 6. Demo Studio | prototype: none; shared: 4, 5 | medium |
| 7. Retire the old code | every old link replaced | small |

Steps 4 and 5 can run in parallel.

## Open questions

1. At the end of a single-flow demo, should the default be stop, loop or a Replay button?
2. Should a link be able to play several flows in order, such as 13 then 41?
3. One shared password, or one per person so the studio can show who changed a link?
4. Should a collection's cards be pasted into Webflow one by one, or rendered by one script the studio controls?
