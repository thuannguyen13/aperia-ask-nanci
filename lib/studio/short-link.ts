import { buildDemoQuery } from "../ask-nanci/demo-link"
import type { LinkOptions } from "./types"

// What a short link does when opened: where it sends the browser, and which site to
// record it was opened from.

/** The app URL a link opens. Adds `studio=<demo>` only when the demo changes the built-in theme. */
export function buildLinkDestination(demo: { id: string; target: string; tokens: unknown; logo: string | null }, options: LinkOptions): string {
  const q = buildDemoQuery({ ...options, target: demo.target })
  const studio = demo.tokens || demo.logo ? `studio=${encodeURIComponent(demo.id)}` : ""
  const query = [q, studio].filter(Boolean).join("&")
  return query ? `/?${query}` : "/"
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
