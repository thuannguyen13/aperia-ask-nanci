import { buildDemoQuery } from "../ask-nanci/demo-link"
import type { LinkOptions } from "./types"

// What a short link does when opened: which settings the app plays with, and which
// site to record it was opened from.

type LinkDemo = { id: string; target: string; tokens: unknown; logo: string | null }

/** The app settings a link plays with. Adds `studio=<demo>` only when the demo changes the built-in theme. */
export function buildLinkQuery(demo: LinkDemo, options: LinkOptions): string {
  const q = buildDemoQuery({ ...options, target: demo.target })
  const studio = demo.tokens || demo.logo ? `studio=${encodeURIComponent(demo.id)}` : ""
  return [q, studio].filter(Boolean).join("&")
}

/** The same settings as an app URL, for the studio preview of unsaved changes. */
export function buildLinkDestination(demo: LinkDemo, options: LinkOptions): string {
  const query = buildLinkQuery(demo, options)
  return query ? `/?${query}` : "/"
}

/** The version a short link's own `?autoplay` asks for. Undefined when it has none, or a value that is neither on nor off. */
export function readAutoplay(value: string | string[] | undefined): boolean | undefined {
  if (value === "" || value === "1" || value === "true") return true
  if (value === "0" || value === "false") return false
  return undefined
}

/**
 * The site a link was opened from, from the Referer header. Browsers send only the
 * origin across sites. Null for our own pages (the studio preview), which would
 * otherwise list the studio as a place the link is shown.
 */
export function readSightingOrigin(referer: string | null, ownHost: string): string | null {
  if (!referer) return "direct"
  try {
    const url = new URL(referer)
    return url.host === ownHost ? null : url.origin
  } catch {
    return "direct"
  }
}
