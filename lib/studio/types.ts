import type { DemoLinkOptions } from "../ask-nanci/demo-link"

// Shapes the studio API sends and receives. Safe to import on the client.

/** A link's playout. The demo supplies the brand, so `target` is not stored per link. */
export type LinkOptions = Omit<DemoLinkOptions, "target">

export interface StudioDemo {
  id: string
  name: string
  /** A DEMO_TARGETS id: the mode, built-in theme and flow scope. */
  target: string
  /** Overrides on the built-in theme's colours; null keeps them as they are. */
  tokens: Record<string, string> | null
  /** A data URL. Null keeps the built-in logo. */
  logo: string | null
  createdAt: string
  updatedAt: string
  linkCount: number
  /** Every site any of its links was opened from. */
  sites: string[]
}

/** What a demo's editor can change. `id` is its URL. */
export type DemoPatch = Partial<Pick<StudioDemo, "id" | "name" | "tokens" | "logo">>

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
  autoplay: true,
  skipOnboarding: true,
  partnerBranding: true,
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

/** The address of a link, relative to the site. */
export const linkPath = (demoId: string, alias: string) => `/d/${demoId}/${alias}`

/** Where a link's editor lives in the studio. It mirrors the short link's own path. */
export const editorPath = (demoId: string, alias: string) => `/studio/${demoId}/${alias}`

/** A sighting origin as people read it: the host alone, or "direct". */
export const formatOrigin = (origin: string) => (origin === "direct" ? "Direct (typed or pasted)" : origin.replace(/^https?:\/\//, ""))
