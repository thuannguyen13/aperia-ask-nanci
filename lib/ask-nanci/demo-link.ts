import { CONCEPT_SCRIPTED_CONVERSATIONS, FLOW_DEFS, type FlowDef } from "./data/flows.concept"
import type { FlowScope } from "./data/flow-scopes"
import type { ThemeId } from "./data/theme-logos"

// The demo link builder in /studio. It writes the URLs today's app already reads
// (`mode`, `flow`, `autoplay`, `onboarded`, `brand`), so every link it makes works
// without a backend. The plan Read-when **changing themes, modes, demo links, or where the demo is deployed** replaces
// these query strings with short links later.

export type DemoLayout = "page" | "widget"

/** A brand the builder can link to, and the mode that shows it in each layout. */
export interface DemoTarget {
  id: string
  label: string
  theme: ThemeId
  scope: FlowScope | null
  /** `mode` for the full page; "" is the default app. */
  page: string
  /** `mode` for the compact widget, or null when the brand has no widget mode. */
  widget: string | null
}

export const DEMO_TARGETS: DemoTarget[] = [
  { id: "aperia", label: "ABC Bank", theme: "aperia", scope: null, page: "", widget: "concept-embed" },
  { id: "titan", label: "Titan", theme: "titan", scope: null, page: "titan", widget: "titan-embed" },
  { id: "talus", label: "Talus (ReadyPoint)", theme: "talus", scope: null, page: "talus", widget: "talus-embed" },
  { id: "amex", label: "American Express", theme: "amex", scope: null, page: "amex", widget: null },
  { id: "resy", label: "Resy (AMEX)", theme: "amex", scope: "resy", page: "resy", widget: "resy-embed" },
  { id: "carrier", label: "ABC Carrier", theme: "carrier", scope: "carrier", page: "carrier", widget: "carrier-embed" },
  { id: "tib", label: "TIB", theme: "tib", scope: null, page: "tib", widget: null },
  { id: "woodforest", label: "Woodforest", theme: "woodforest", scope: null, page: "woodforest", widget: null },
  { id: "placeholder", label: "White label", theme: "placeholder", scope: null, page: "placeholder", widget: null },
]

/** Where a link can point. Production still serves `main`, which predates `?onboarded`. */
export const DEMO_BASES = [
  { id: "production", label: "ask-nanci.vercel.app", url: "https://ask-nanci.vercel.app", note: "Serves main. Newer flows and Skip onboarding may not work here yet." },
  { id: "embed", label: "aperia-ask-nanci-embed.vercel.app", url: "https://aperia-ask-nanci-embed.vercel.app", note: "Serves embed, the current work." },
] as const

export type DemoBaseId = (typeof DEMO_BASES)[number]["id"]

export interface DemoLinkOptions {
  target: string
  layout: DemoLayout
  /** A flow slug, or null to open on the welcome screen. */
  flow: string | null
  autoplay: boolean
  skipOnboarding: boolean
  partnerBranding: boolean
}

export function findDemoTarget(id: string): DemoTarget {
  return DEMO_TARGETS.find((t) => t.id === id) ?? DEMO_TARGETS[0]
}

/** The flows a link to this brand can open on: a scoped brand shows only its own. */
export function listDemoFlows(target: DemoTarget): FlowDef[] {
  return FLOW_DEFS.filter((f) => f.slug && (f.scope ?? null) === target.scope)
}

/** The panels that read `?brand=generic`. */
const PARTNER_OFFER_PANELS = new Set(["credit-card-offer", "business-loan-offer"])

function opensPartnerOffer(flow: FlowDef): boolean {
  const keys = [flow.key, ...(flow.followups ?? []), ...(flow.altEntries ?? []).map((e) => e.key)]
  return keys.some((k) => CONCEPT_SCRIPTED_CONVERSATIONS[k]?.some((turn) => turn.panel && PARTNER_OFFER_PANELS.has(turn.panel)))
}

/** Whether partner branding changes anything on a link. The welcome screen leads to every flow of the brand. */
export function hasPartnerOffer(target: DemoTarget, flow: string | null): boolean {
  return listDemoFlows(target).some((f) => (flow === null || f.slug === flow) && opensPartnerOffer(f))
}

/** The query string for a link, without the leading `?`. */
export function buildDemoQuery(o: DemoLinkOptions): string {
  const target = findDemoTarget(o.target)
  const mode = o.layout === "widget" && target.widget ? target.widget : target.page
  const parts: string[] = []
  if (mode) parts.push(`mode=${mode}`)
  if (o.flow) parts.push(`flow=${encodeURIComponent(o.flow)}`)
  // Autoplay needs a flow to play, so it is dropped without one.
  if (o.flow && o.autoplay) parts.push("autoplay")
  // Autoplay already skips onboarding, so the flag only matters without it.
  if (o.skipOnboarding && !(o.flow && o.autoplay)) parts.push("onboarded")
  if (!o.partnerBranding) parts.push("brand=generic")
  return parts.join("&")
}

export function buildDemoUrl(base: string, o: DemoLinkOptions): string {
  const q = buildDemoQuery(o)
  return q ? `${base}/?${q}` : `${base}/`
}
