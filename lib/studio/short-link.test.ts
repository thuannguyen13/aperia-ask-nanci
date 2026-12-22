import { describe, expect, it } from "vitest"
import { buildLinkDestination, readAudience, readSightingOrigin } from "./short-link"
import { DEFAULT_LINK_OPTIONS } from "./types"

const demo = { id: "acme", target: "tib", tokens: null, logo: null }

describe("buildLinkDestination", () => {
  it("opens the brand's mode with the link's playout", () => {
    expect(buildLinkDestination(demo, { ...DEFAULT_LINK_OPTIONS, flow: "13", autoplay: true })).toBe("/?mode=tib&flow=13&autoplay&brand=generic")
  })

  it("adds the studio theme only when the demo changes the built-in one", () => {
    expect(buildLinkDestination({ ...demo, logo: "data:x" }, DEFAULT_LINK_OPTIONS)).toBe("/?mode=tib&onboarded&brand=generic&studio=acme")
    expect(buildLinkDestination(demo, DEFAULT_LINK_OPTIONS)).toBe("/?mode=tib&onboarded&brand=generic")
  })
})

describe("readAudience", () => {
  it.each([
    [{ for: "sales" }, "sales"], [{ for: "leave-behind" }, "leave-behind"], [{ for: "sales", autoplay: "1" }, "sales"],
    [{ autoplay: "0" }, "sales"], [{ autoplay: "1" }, "leave-behind"],
    [{}, undefined], [{ for: "nobody" }, undefined], [{ for: ["sales", "sales"] }, undefined],
  ])("reads %j as %j", (query, expected) => {
    expect(readAudience(query)).toBe(expected)
  })
})

describe("readSightingOrigin", () => {
  it("records the other site's origin, direct opens, and skips our own pages", () => {
    expect(readSightingOrigin("https://www.tib.com/products?x=1", "ask-nanci.vercel.app")).toBe("https://www.tib.com")
    expect(readSightingOrigin(null, "ask-nanci.vercel.app")).toBe("direct")
    expect(readSightingOrigin("https://ask-nanci.vercel.app/studio/tib", "ask-nanci.vercel.app")).toBeNull()
  })
})
