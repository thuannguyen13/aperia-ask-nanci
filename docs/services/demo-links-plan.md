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
2. A password-protected `/demos` page lists every theme and every demo link.
3. A theme is created and edited in the UI, with no deploy.
4. A demo is a set of options, and presets cover the common shapes.
5. A short link such as `/d/tib-cash-flow` never changes. Editing its settings updates every place it is shown.
6. Each link records the sites it is displayed on.

Flows stay hand-authored in code. Scopes (carrier, resy) stay in code, because they decide which flows exist.

## Step 1: new links beside old ones

Switching `ask-nanci.vercel.app` to new code in one go changes every link already out, the Webflow embeds included, while people are watching them. Leave the old code serving old links, and add the new system next to it on the same domain.

- **Old links:** `ask-nanci.vercel.app` keeps serving the current `main` build. Every existing URL behaves exactly as it does today.
- **New links:** the new code deploys from `embed` through the existing `aperia-ask-nanci-embed` project. The `ask-nanci` project sends `/d/*`, `/demos` and `/api/demos/*` to it with rewrites in `vercel.json`. This is the Next.js multi-zone setup, and the new app sets `assetPrefix` so its scripts and styles load from its own deployment.
- **The one change to the old side** is that `vercel.json`. Its redeploy rebuilds the same code from `efa60c8`. Note the current production deployment first, so a rollback is one click with no rebuild.
- **Moving a link:** create a short link with the same settings as an old one, check it, then swap it into its Webflow component. Each swap is one link and can be undone by putting the old URL back.
- **Retiring the old code** happens last, when no old link is left in the inventory from step 2. That is step 7.

Do this on a day with no demo scheduled, and ask before the push.

Check: a smoke test that loads every **live** URL from the list `npm run demo:urls` generates, and fails on a page error. Run it against production after the `vercel.json` deploy, and in CI on every push to the new project.

## Step 2: storage, "seen on", and an inventory of old links

Old links cannot be replaced until each one is found. The old code is not touched to record them, so the inventory comes from where they are placed.

- **Storage:** Upstash Redis from the Vercel Marketplace for themes, links and sightings. Vercel Blob for logo files.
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
| `onboarding` | `show` / `skip` / `force` |
| `partnerBranding` | boolean (today's `brand=generic`) |
| `scope` | a scope ID or none |

- **Presets:** `full-app`, `single-flow`, `widget`. A preset fills in options, and each option can still be changed.
- **Old modes:** each `case` in `parseMode` becomes a preset plus a theme. `?mode=tib&flow=13&autoplay&onboarded` resolves to the same `DemoConfig` it means today.
- **Invalid combinations:** one `validateDemoConfig` function rejects them, such as `sidebar: hidden` with `input: free` and `otherFlows: blocked`. The builder and the server both call it.
- **New behaviour:** `sidebar: brand`, `input: flow-steps`, `end: replay` and blocking typed prompts for other flows do not exist yet. Build them here.

Check: a table test that every old mode URL in the demo URL list resolves to the expected `DemoConfig`. A test for each new option. A test for each rule in `validateDemoConfig`.

## Step 4: short links and the `/demos` page

- **Route:** `/d/[slug]` loads the stored `DemoConfig` on the server and renders the app with it. A missing slug shows a "demo moved" page.
- **Editing:** a link follows edits by default. **Freeze** copies the current theme into the link, so later theme edits do not reach it.
- **`/demos`:** a list of links with name, theme, flow, a **placed on** note, and the **seen on** sites from step 2. Buttons to open, copy, edit, duplicate and delete. A search box finds every link seen on a given site.
- **Old links:** a tab lists the inventory from step 2, with how many are left. A **Convert** button creates a short link with the same settings. Mark an old link replaced once its Webflow component points at the short link.
- **Password:** `proxy.ts` guards `/demos` and every write under `/api/demos` with one shared password from the `DEMOS_PASSWORD` env var, held in a signed cookie. Short links and the app stay public.

Check: a test that `/api/demos` writes return 401 without the cookie. A test that `/d/[slug]` renders the stored config, and that an unknown slug renders the "moved" page.

## Step 5: themes as data

- **Record:** `{ id, name, logos: { frame, sidebar?, sidebarCollapsed? }, logoOn: "dark" | "light", primary, gradientFrom, gradientTo, accounts? }`.
- **Runtime:** `useAppTheme` sets the CSS variables from the record on `<html>`, so the `[data-theme]` colour blocks in `globals.css` go away. Theme-specific CSS rules (the Talus logo whitening) become the `logoOn` setting.
- **No flash:** `/d/[slug]` renders on the server with the theme's variables inline, so the first paint is already branded.
- **Built-in themes:** the 12 current themes stay in code as records. They load when storage is empty or down, and the editor shows them read-only, with a **Duplicate** button.
- **Editor:** start from `/generator`, which already edits the `[data-theme]` values and previews them on DS5 components, but ends in a CSS block to paste by hand. Change it to save a theme record instead. Add a logo upload, colours picked from the logo, and the `logoOn` setting.

Check: a screenshot test of each built-in theme before and after the change; they must match. A contrast test that rejects a primary colour failing WCAG AA against white text.

## Step 6: the link builder

- Pick a preset, then a theme and the options from step 3. Invalid choices are greyed out with the reason shown.
- A live preview in an iframe shows exactly what the link will do.
- **Save** asks for a slug and a **placed on** note, then shows the short link to copy.

Check: an end-to-end test that builds a link, opens it, and sees the chosen theme and flow.

## Step 7: retire the old code

When the inventory shows no old link left, fast-forward `main` to `embed` and drop the rewrites. `main` then becomes the working branch, and the working-style rule "never touch `main`" changes to match. Keep old query URLs working there through the old-mode presets from step 3, for any copy nobody found.

Check: the step 3 table test already covers old URLs on the new code.

## Order and size

| Step | Depends on | Size |
|---|---|---|
| 1. New links beside old ones | none | small; one config file on the old side |
| 2. Storage, "seen on", old-link inventory | 1 | small |
| 3. `DemoConfig` and options | none | large; touches `AppShell` and `AskNanciContext` |
| 4. Short links and `/demos` | 2, 3 | medium |
| 5. Themes as data | 2, 3 | medium |
| 6. Link builder | 4, 5 | medium |
| 7. Retire the old code | every old link replaced | small |

Steps 4 and 5 can run in parallel.

## Open questions

1. At the end of a single-flow demo, should the default be stop, loop or a Replay button?
2. Should a link be able to play several flows in order, such as 13 then 41?
3. One shared password, or one per person so `/demos` can show who changed a link?
