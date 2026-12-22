import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Toaster } from "sonner"
import { StudioDemoPage } from "./StudioDemoPage"

const router = { push: vi.fn(), replace: vi.fn() }
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams() }))

const demo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: { primary: "#6d28d9" }, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 0, sites: [],
}

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })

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

    expect(await screen.findByTitle("Preview of Acme")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Back to White label/ })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Edit theme" }))
    fireEvent.click(await screen.findByRole("button", { name: /Back to White label/ }))
    await waitFor(() => expect(patches(fetchMock)).toEqual([{ tokens: null, logo: null }]))

    fireEvent.click(await screen.findByRole("button", { name: "Undo" }))
    await waitFor(() => expect(patches(fetchMock)[1]).toEqual({ tokens: demo.tokens, logo: null }))
  })

  const stubDemo = () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === "PATCH" ? { ...demo, ...JSON.parse(String(init.body)) } : { demo, links: [] })),
    )
    vi.stubGlobal("fetch", fetchMock)
    return fetchMock
  }

  it("saves a new name only on Save, without asking", async () => {
    const fetchMock = stubDemo()
    render(<StudioDemoPage id="acme" />)
    const name = await screen.findByLabelText("Name")
    fireEvent.change(name, { target: { value: "Acme Bank" } })
    fireEvent.blur(name)
    expect(patches(fetchMock)).toEqual([])
    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    await waitFor(() => expect(patches(fetchMock)).toEqual([{ name: "Acme Bank", id: "acme" }]))
  })

  // A new URL reaches every link already shared, so it asks first.
  it("asks before changing the URL, then moves to the new address", async () => {
    const fetchMock = stubDemo()
    render(<StudioDemoPage id="acme" />)
    fireEvent.change(await screen.findByLabelText("URL"), { target: { value: "zenith" } })
    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    expect(patches(fetchMock)).toEqual([])
    fireEvent.click(await screen.findByRole("button", { name: "Change URL" }))
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/studio/zenith"))
    expect(patches(fetchMock)).toEqual([{ name: "Acme", id: "zenith" }])
  })

  it("asks before leaving with an unsaved name", async () => {
    stubDemo()
    render(<StudioDemoPage id="acme" />)
    fireEvent.change(await screen.findByLabelText("Name"), { target: { value: "Acme Bank" } })
    fireEvent.click(screen.getByRole("button", { name: "All demos" }))
    fireEvent.click(await screen.findByRole("button", { name: "Discard" }))
    expect(router.push).toHaveBeenCalledWith("/studio")
  })

  // Theme edits live in the editor, and once went with it unasked when the page moved on.
  it("keeps unsaved theme colours when the editor closes or the URL changes", async () => {
    const fetchMock = stubDemo()
    const { container } = render(<StudioDemoPage id="acme" />)
    fireEvent.click(await screen.findByRole("button", { name: "Edit theme" }))
    fireEvent.change(container.querySelector('input[type="color"]')!, { target: { value: "#abcdef" } })

    fireEvent.click(screen.getByRole("button", { name: "Close editor" }))
    fireEvent.click(await screen.findByRole("button", { name: "Keep editing" }))
    expect(screen.getAllByText("#abcdef").length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText("URL"), { target: { value: "zenith" } })
    fireEvent.click(screen.getByRole("button", { name: "Save" }))
    expect(await screen.findByText("Save or reset the theme before you change the URL.")).toBeTruthy()
    expect(patches(fetchMock)).toEqual([])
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
