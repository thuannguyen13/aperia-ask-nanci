import type { DemoLinkOptions } from "../ask-nanci/demo-link"

// Shapes the studio API sends and receives. Safe to import on the client.

/**
 * A link's playout. The demo supplies the brand, so `target` is not stored per link.
 * `autoplay` decides only what the plain address does, the one with no `?for` on it.
 */
export type LinkOptions = Omit<DemoLinkOptions, "target">

/** Who a page is for. The address names the audience and the demo says what each one gets, so a change never needs a new address. */
export const AUDIENCES = ["sales", "leave-behind"] as const
export type Audience = (typeof AUDIENCES)[number]

export interface StudioDemo {
  id: string
  name: string
  /** A DEMO_TARGETS id: the mode and flows the demo plays, and the theme under its own colours. Not shown in the studio. */
  target: string
  /** Overrides on the built-in theme's colours; null keeps them as they are. */
  tokens: Record<string, string> | null
  /** A data URL. Null keeps the built-in logo. */
  logo: string | null
  /** Whether each audience's links play their flow by themselves. */
  autoplay: Record<Audience, boolean>
  createdAt: string
  updatedAt: string
  linkCount: number
  /** Every site any of its links was opened from. */
  sites: string[]
}

/** What a demo's editor can change. `id` is its URL. */
export type DemoPatch = Partial<Pick<StudioDemo, "id" | "name" | "tokens" | "logo">> & { autoplay?: Partial<Record<Audience, boolean>> }

export interface StudioLinkRecord {
  id: string
  demoId: string
  alias: string
  name: string
  options: LinkOptions
  placedOn: string
  createdAt: string
  updatedAt: string
  sightings: { origin: string; firstSeen: string; lastSeen: string }[]
}

export const DEFAULT_LINK_OPTIONS: LinkOptions = {
  layout: "page",
  flow: null,
  autoplay: false,
  skipOnboarding: true,
  partnerBranding: false,
}

/** How long an old address keeps redirecting, after a link's alias or a demo's id changes. */
export const REDIRECT_DAYS = 30

/** Lowercase words joined by hyphens: "TIB Cash flow!" becomes "tib-cash-flow". */
export function toAlias(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48)
}

/** What an alias field shows while someone types. It keeps a trailing hyphen, which `toAlias` would drop before the next word. */
export function cleanAliasInput(typed: string): string {
  return typed.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 48)
}

export function isValidAlias(alias: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(alias) && alias.length <= 48
}

/** Demo ids that would hide one of the studio's own pages, such as /studio/login. */
export const RESERVED_DEMO_IDS = ["login"]

/** The address of a link, relative to the site. Without an audience it is the plain address, which follows the link's own setting. */
export const linkPath = (demoId: string, alias: string, audience?: Audience) =>
  `/d/${demoId}/${alias}${audience ? `?for=${audience}` : ""}`

export const countLinks = (n: number) => `${n} ${n === 1 ? "link" : "links"}`

export type DemoTab = "theme" | "links"

/** A demo's page in the studio, open on one of its tabs. */
export const demoPath = (demoId: string, tab: DemoTab) => `/studio/${demoId}${tab === "links" ? "?tab=links" : ""}`

/** A recorded origin as people read it. */
export const nameSite = (origin: string) => origin.replace(/^https?:\/\//, "")

/** The sites among a link's recorded origins, as people read them. "direct" is a link someone typed or pasted, which names no place. */
export const listSites = (origins: string[]) => origins.filter((o) => o !== "direct").map(nameSite)

/** Where a link is known to be: the team's own note, then the sites it was opened from. */
export const listPlaces = (l: Pick<StudioLinkRecord, "placedOn" | "sightings">) =>
  [...new Set([l.placedOn, ...listSites(l.sightings.map((s) => s.origin))])].filter(Boolean)
