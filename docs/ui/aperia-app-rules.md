# Aperia app rules

**Read when:** building Aperia app UI, or a part aperia-ds5 has no component for

These rules come from the aperia-ds5 owners, written for DS 0.5. This repo runs DS 0.1.6, so some named components do not exist yet. Each rule below says what to use on 0.1.6.

## Scope

The rules apply to Demo Studio (`/studio` and the short links under `/d`). The demo screens predate them and break them in many places. Leave the demo screens alone until they are migrated, so a live demo never changes because of a sweep.

ESLint enforces the rules on the Demo Studio files listed in `eslint.aperia-app.mjs`. CI runs lint on every push.

## Use the DS part

| Need | On DS 0.5 | On DS 0.1.6 |
|---|---|---|
| A list of records, one acted on at a time | `Item` | `StudioRow`, a local component that follows the Item page |
| Editing a record | `Sheet` with `SheetForm` | `Sheet`, with a discard prompt when there are unsaved changes |
| A setting that flips | `Field` horizontal with a `Switch` | the same. The switch saves as it flips, with no Save |
| A file on a form | `FilePicker` | `LogoPicker`, a local component |
| A logo or identity image | `Avatar` with `AvatarImage` and an `AvatarFallback` of initials | the same |
| A change users cannot undo | `AlertDialog`, action `variant="destructive"` | the same |
| A change users can take back | save at once, with Undo in a toast | the same |
| Nothing to show, or a dead link | `Empty` with one action | the same |

## Type

Arbitrary sizes such as `text-[11px]` fall outside the scale. Use a scale step; `text-xs` is the smallest. The DS shows text in the case it is written in, so drop `uppercase` and wide tracking. A section title is `text-sm font-medium`, or `CardTitle` inside a card.

DS 0.5.0-beta.3 ships `aperia-ds5/type-scale`, which checks this. Until the app upgrades, the first two rules in `eslint.aperia-app.mjs` do the same job. Delete them when the DS rule is on.

## Local components

A local component fills a gap when the DS has no part. Without rules, each one invents its own sizes and colours, and it cannot move into the DS later.

- Keep it in `components/<feature>/`.
- Start the file with a comment naming the closest DS page it follows.
- Build it from DS parts: `Button`, not `<button>`. Where it needs a native element the DS does not wrap, disable the lint rule on that line and give the reason.
- Use tokens only, never raw colours. Use the spacing steps: `gap-5` between the parts of a layout, and the padding of the container it is most like (`p-4` like a card, `p-3` like a popover).
- Meet the touch targets: 36px to look at and 40px to tap on a touch screen.
- Raise the gap as an issue on the aperia-ds5 repo, so the component can move into the DS.
