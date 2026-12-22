import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudioDemoPage } from "./StudioDemoPage"

const router = { push: vi.fn(), replace: vi.fn() }
vi.mock("next/navigation", () => ({ useRouter: () => router }))

const demo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: { primary: "#6d28d9" }, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 1, sites: [],
}
const link = {
  id: "l1", demoId: "acme", name: "Home", alias: "home", placedOn: "acme.com",
  sightings: ["direct", "https://partner.com"].map((origin) => ({ origin, firstSeen: "2026-12-10T00:00:00Z", lastSeen: "2026-12-10T00:00:00Z" })),
  options: { layout: "page", flow: null, autoplay: false, skipOnboarding: false, partnerBranding: true },
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z",
}

const stubFetch = (deleteStatus = 204, links = [link] as object[]) => {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === "DELETE") return deleteStatus === 204 ? new Response(null, { status: 204 }) : new Response("{}", { status: deleteStatus })
    return new Response(JSON.stringify(init?.method === "PATCH" ? { ...demo, ...JSON.parse(String(init.body)) } : { demo, links }))
  })
  vi.stubGlobal("fetch", fetchMock)
  return (method: string) => fetchMock.mock.calls.filter(([, init]) => init?.method === method).map(([, init]) => init?.body && JSON.parse(String(init.body)))
}

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })

describe("StudioDemoPage", () => {
  it("shows the theme and the links on a tab each, with that tab's own action", async () => {
    stubFetch()
    render(<StudioDemoPage id="acme" />)
    expect(await screen.findByTitle("Preview of Acme")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Edit Theme" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Home" })).toBeNull()

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Links" }))
    expect(screen.getByRole("button", { name: "Home" })).toBeTruthy()
    expect(screen.getAllByRole("columnheader").slice(0, 5).map((h) => h.textContent)).toEqual(["Name", "Address", "Layout", "Flow", "Plain Address"])
    const cells = screen.getAllByRole("cell").slice(0, 5).map((c) => c.textContent)
    expect(cells).toEqual(["Home", "/d/acme/home", "Full page", "Welcome screen", "—"])
    expect(screen.getByRole("button", { name: "Add Link" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Edit Theme" })).toBeNull()
  })

  it("opens a link from its address and copies the full URL from the row's actions", async () => {
    stubFetch()
    const writeText = vi.fn(async () => {})
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }))
    render(<StudioDemoPage id="acme" tab="links" />)
    const open = await screen.findByRole("link", { name: "Open Home in a new tab" })
    expect(open.getAttribute("href")).toBe("/d/acme/home")
    expect(open.closest("td")?.textContent).toBe("/d/acme/home")
    fireEvent.click(screen.getByRole("button", { name: "Copy link to Home" }))
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/d/acme/home`)
  })

  it("copies a manual and an autoplay address for a link with a flow, and shows what its plain address does", async () => {
    stubFetch(204, [{ ...link, options: { ...link.options, flow: "13", autoplay: true } }])
    const writeText = vi.fn(async (_text: string) => {})
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }))
    render(<StudioDemoPage id="acme" tab="links" />)
    expect((await screen.findByRole("link", { name: "Open Home in a new tab" })).getAttribute("href")).toBe("/d/acme/home?autoplay=0")
    expect(screen.getByRole("cell", { name: "Autoplay" })).toBeTruthy()
    for (const item of ["Copy Manual Link", "Copy Autoplay Link"]) {
      fireEvent.pointerDown(screen.getByRole("button", { name: "Copy link to Home" }), { button: 0 })
      fireEvent.click(await screen.findByRole("menuitem", { name: item }))
    }
    expect(writeText.mock.calls.map(([text]) => text)).toEqual([0, 1].map((n) => `${window.location.origin}/d/acme/home?autoplay=${n}`))
  })

  it("opens a link in a dialog over the Links tab", async () => {
    stubFetch()
    render(<StudioDemoPage id="acme" tab="links" />)
    fireEvent.click(await screen.findByRole("button", { name: "Home" }))
    expect(await screen.findByRole("dialog", { name: "Edit Link" })).toBeTruthy()
  })

  it("opens the link an old bookmark points at", async () => {
    stubFetch()
    render(<StudioDemoPage id="acme" linkAlias="home" />)
    expect(await screen.findByRole("dialog", { name: "Edit Link" })).toBeTruthy()
  })

  // Next drops a page change that a later replaceState lands on, so the bookmark's part
  // of the address goes before any dialog can save. It once undid the change of URL.
  it("leaves the address alone after a save from an old bookmark", async () => {
    stubFetch()
    const replaceState = vi.spyOn(window.history, "replaceState")
    render(<StudioDemoPage id="acme" linkAlias="home" />)
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }))
    fireEvent.click(screen.getByRole("button", { name: "Edit" }))
    fireEvent.change(screen.getByLabelText("URL"), { target: { value: "zenith" } })
    replaceState.mockClear()
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
    expect(router.replace).toHaveBeenCalled()
    expect(replaceState).not.toHaveBeenCalled()
  })

  // A new URL reaches every link already shared, so the dialog says so before the save.
  it("warns about shared links before the URL is saved, then moves to the new address", async () => {
    const sent = stubFetch()
    render(<StudioDemoPage id="acme" />)
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }))
    expect(screen.queryByText(/redirect for 30 days/)).toBeNull()
    fireEvent.change(screen.getByLabelText("URL"), { target: { value: "zenith" } })
    expect(screen.getByText(/redirect for 30 days, then stop working\. Update them on acme\.com, partner\.com before/)).toBeTruthy()
    expect(sent("PATCH")).toEqual([])
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }))
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/studio/zenith"))
    expect(sent("PATCH")).toEqual([{ name: "Acme", id: "zenith" }])
  })

  // These dialogs have no trigger of their own, and once dropped focus to the page.
  it("gives focus back to the button that opened a dialog", async () => {
    stubFetch()
    render(<StudioDemoPage id="acme" />)
    const opener = await screen.findByRole("button", { name: "Edit" })
    opener.focus()
    fireEvent.click(opener)
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }))
    await waitFor(() => expect(document.activeElement).toBe(opener))
  })

  it("deletes the demo only after the confirmation, and keeps it open when that fails", async () => {
    const sent = stubFetch(500)
    render(<StudioDemoPage id="acme" />)
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }))
    expect(await screen.findByText(/permanently deletes Acme and its 1 link\./)).toBeTruthy()
    expect(sent("DELETE")).toEqual([])
    fireEvent.click(screen.getByRole("button", { name: "Delete" }))
    expect(await screen.findByText("Demo failed to delete. Try again.")).toBeTruthy()
    expect(router.push).not.toHaveBeenCalled()
  })
})
