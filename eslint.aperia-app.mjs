// Aperia app rules from the aperia-ds5 guidance, for code built on DS 0.1.6. They apply
// to Demo Studio (STUDIO_FILES) only. The demo screens predate the guidance and break
// these rules in many places; they stay as they are until they are migrated, so a live
// demo never changes because of a lint sweep.

export const STUDIO_FILES = ["components/studio/**/*.tsx", "app/studio/**/*.tsx", "app/d/**/*.tsx"]

const CLASS_STRING = 'JSXAttribute[name.name="className"] :matches(Literal, TemplateElement)'

/**
 * Each entry is one no-restricted-syntax rule. The message says what to use instead.
 * Type scale: temporary. aperia-ds5/type-scale ships in DS 0.5.0-beta.3 and replaces
 * the first two entries once the app upgrades.
 */
export const APERIA_APP_SYNTAX = [
  {
    selector: `${CLASS_STRING}[value=/\\btext-\\[\\d/], JSXAttribute[name.name="className"] TemplateElement[value.raw=/\\btext-\\[\\d/]`,
    message: "Arbitrary text size. Use a step of the type scale (text-xs, text-sm, text-base…); text-xs is the smallest.",
  },
  {
    selector: `${CLASS_STRING}[value=/\\b(uppercase|tracking-wide|tracking-wider|tracking-widest)\\b/], JSXAttribute[name.name="className"] TemplateElement[value.raw=/\\b(uppercase|tracking-wide|tracking-wider|tracking-widest)\\b/]`,
    message: "The DS shows text in the case it is written in. Drop uppercase and wide tracking; a section title is text-sm font-medium.",
  },
  {
    selector: 'JSXOpeningElement[name.name="button"]',
    message: "Use the DS Button. A local component that needs a native button may disable this on that line, with the reason.",
  },
  {
    selector: 'JSXOpeningElement[name.name="input"]:has(JSXAttribute[name.name="type"][value.value="file"])',
    message: "Use LogoPicker (components/studio) for a file on a form; DS 0.5 has FilePicker. Do not hand-build a hidden file input.",
  },
  {
    selector: 'JSXElement[openingElement.name.name=/Row$/] JSXOpeningElement[name.name="img"]',
    message: "A logo in a row is an identity: use Avatar with AvatarImage and an AvatarFallback of initials.",
  },
]
