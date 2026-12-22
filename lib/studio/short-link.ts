import { buildDemoQuery } from "../ask-nanci/demo-link"
import { AUDIENCES, type Audience, type LinkOptions } from "./types"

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

/**
 * The audience a short link's address names. `?autoplay=0` and `?autoplay=1` are the
 * addresses the studio copied before `?for`, for sales and leave-behind pages. They read
 * as those audiences, so the pages that use them follow the studio too.
 */
export function readAudience(query: { for?: string | string[]; autoplay?: string | string[] }): Audience | undefined {
  const named = AUDIENCES.find((a) => a === query.for)
  if (named) return named
  if (query.autoplay === "0") return "sales"
  if (query.autoplay === "1") return "leave-behind"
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
