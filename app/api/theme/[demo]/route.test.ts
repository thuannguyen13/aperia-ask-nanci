// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/studio/db", () => ({ getStudioDb: () => ({}), StudioStorageMissing: class extends Error {} }))
vi.mock("@/lib/studio/repo", () => ({
  getDemo: async () => ({ tokens: { primary: "#e100ff" }, logo: null }),
  StudioError: class extends Error {},
}))

const { GET } = await import("./route")

describe("GET /api/theme/<demo>", () => {
  it("is never cached, so a saved theme shows on the next reload", async () => {
    const res = await GET(new Request("http://x/api/theme/test"), { params: Promise.resolve({ demo: "test" }) })
    expect(res.headers.get("cache-control")).toBe("no-store")
    expect(await res.json()).toEqual({ tokens: { primary: "#e100ff" }, logo: null })
  })
})
