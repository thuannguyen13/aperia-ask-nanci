import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Toaster } from "sonner"
import { StudioDemoPage } from "./StudioDemoPage"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams() }))

const demo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: { primary: "#6d28d9" }, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 0, sites: [],
}

afterEach(() => vi.unstubAllGlobals())

const patches = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === "PATCH").map(([, init]) => JSON.parse(String((init as RequestInit).body)))

describe("StudioDemoPage", () => {
  // Going back to the built-in theme can be taken back, so it saves at once with Undo.
  // A one-way confirmation here once hid that the colours could be restored.
  it("drops the demo's own colours at once and restores them on Undo", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === "PATCH" ? { ...demo, ...JSON.parse(String(init.body)) } : { demo, links: [] }), { status: 200 }),
    )
    vi.stubGlobal("fetch", fetchMock)
    render(<><StudioDemoPage id="acme" /><Toaster /></>)

    fireEvent.click(await screen.findByRole("button", { name: /Back to White label/ }))
    await waitFor(() => expect(patches(fetchMock)).toEqual([{ tokens: null, logo: null }]))

    fireEvent.click(await screen.findByRole("button", { name: "Undo" }))
    await waitFor(() => expect(patches(fetchMock)[1]).toEqual({ tokens: demo.tokens, logo: null }))
  })

  it("asks before deleting the demo", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ demo, links: [] }), { status: 200 }))
    vi.stubGlobal("fetch", fetchMock)
    render(<StudioDemoPage id="acme" />)

    fireEvent.click(await screen.findByRole("button", { name: /Delete demo/ }))
    expect(await screen.findByRole("alertdialog")).toBeTruthy()
    expect(fetchMock.mock.calls.some(([, init]) => (init as RequestInit | undefined)?.method === "DELETE")).toBe(false)
  })
})
