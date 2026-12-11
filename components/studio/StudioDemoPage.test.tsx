import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioDemoPage } from "./StudioDemoPage"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }))

const demo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: { primary: "#6d28d9" }, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 0, sites: [],
}

afterEach(() => vi.unstubAllGlobals())

describe("StudioDemoPage", () => {
  // One click on "Back to" once dropped a demo's colours from every link without asking.
  it("asks before dropping the demo's own colours", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === "PATCH" ? { ...demo, tokens: null } : { demo, links: [] }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    render(<StudioDemoPage id="acme" />)

    fireEvent.click(await screen.findByRole("button", { name: /Back to White label/ }))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false)

    fireEvent.click(screen.getByRole("button", { name: "Use White label" }))
    await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(true))
  })
})
