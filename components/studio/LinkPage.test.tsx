import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { LinkPage } from "./LinkPage"
import { StudioDemoPage } from "./StudioDemoPage"

const router = { push: vi.fn(), replace: vi.fn() }
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams() }))

const demo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: null, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 1, sites: [],
}
const link = {
  id: "l1", demoId: "acme", name: "Home", alias: "home", placedOn: "", sightings: [],
  options: { layout: "page", flow: null, autoplay: false, skipOnboarding: false, partnerBranding: true },
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z",
}

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })

describe("a link's own page", () => {
  // A link once opened in a side sheet; it has its own page so the preview gets the full width.
  it("is where a link row on the demo page goes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ demo, links: [link] }))))
    render(<StudioDemoPage id="acme" />)
    expect((await screen.findByRole("link", { name: /Home/ })).getAttribute("href")).toBe("/studio/acme/home")
  })

  it("moves to the new address when the alias changes", async () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === "PATCH" ? { ...link, alias: "start" } : { demo, links: [link] })),
    ))
    render(<LinkPage demoId="acme" alias="home" />)
    fireEvent.change(await screen.findByLabelText("Alias"), { target: { value: "start" } })
    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    fireEvent.click(await screen.findByRole("button", { name: "Change alias" }))
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/studio/acme/start"))
  })
})
