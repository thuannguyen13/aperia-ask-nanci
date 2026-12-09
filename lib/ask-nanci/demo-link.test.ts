import { describe, expect, it } from "vitest"
import { buildDemoQuery, buildDemoUrl, DEMO_TARGETS, listDemoFlows, type DemoLinkOptions } from "./demo-link"
import { parseMode } from "./embed-demo-config"
import { CONCEPT_FLOW_SLUGS } from "./data/flows.concept"

const base: DemoLinkOptions = { target: "tib", layout: "page", flow: "13", autoplay: true, skipOnboarding: true, partnerBranding: true }

describe("buildDemoQuery", () => {
  it("writes the URL the TIB demo already uses", () => {
    expect(buildDemoQuery(base)).toBe("mode=tib&flow=13&autoplay")
  })

  it("adds onboarded only when autoplay is off, since autoplay skips onboarding already", () => {
    expect(buildDemoQuery({ ...base, autoplay: false })).toBe("mode=tib&flow=13&onboarded")
  })

  it("drops autoplay without a flow", () => {
    expect(buildDemoQuery({ ...base, flow: null })).toBe("mode=tib&onboarded")
  })

  it("uses the widget mode when the brand has one, and the page mode when it does not", () => {
    expect(buildDemoQuery({ ...base, target: "titan", layout: "widget" })).toBe("mode=titan-embed&flow=13&autoplay")
    expect(buildDemoQuery({ ...base, layout: "widget" })).toBe("mode=tib&flow=13&autoplay")
  })

  it("writes no mode for the default app", () => {
    expect(buildDemoUrl("https://x.app", { ...base, target: "aperia", flow: null, skipOnboarding: false })).toBe("https://x.app/")
  })

  it("turns partner branding off with brand=generic", () => {
    expect(buildDemoQuery({ ...base, partnerBranding: false })).toBe("mode=tib&flow=13&autoplay&brand=generic")
  })
})

describe("DEMO_TARGETS", () => {
  it.each(DEMO_TARGETS)("$id: every mode it writes is one parseMode knows, with the same theme and scope", (t) => {
    for (const mode of [t.page, t.widget]) {
      if (mode === null) continue
      const parsed = parseMode(mode || null)
      expect(parsed.theme).toBe(t.theme)
      expect(parsed.scope).toBe(t.scope)
      expect(parsed.isConceptVersion).toBe(true)
    }
  })

  it.each(DEMO_TARGETS)("$id: every flow it offers resolves to a playable flow", (t) => {
    const flows = listDemoFlows(t)
    expect(flows.length).toBeGreaterThan(0)
    for (const f of flows) expect(CONCEPT_FLOW_SLUGS[f.slug!]).toBe(f.key)
  })
})
