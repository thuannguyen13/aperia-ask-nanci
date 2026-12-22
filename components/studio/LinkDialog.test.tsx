import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_LINK_OPTIONS, type LinkOptions, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"
import { LinkDialog } from "./LinkDialog"

const demo: StudioDemo = {
  id: "acme", name: "Acme", target: "placeholder", tokens: null, logo: null, autoplay: { sales: false, "leave-behind": true },
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 1, sites: [],
}
const options: LinkOptions = { layout: "page", flow: null, autoplay: false, skipOnboarding: false, partnerBranding: true }
const link: StudioLinkRecord = {
  id: "l1", demoId: "acme", name: "Home", alias: "home", placedOn: "acme.com", sightings: [], options,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z",
}

const stubFetch = (respond: () => Response = () => new Response(JSON.stringify(link))) => {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => respond())
  vi.stubGlobal("fetch", fetchMock)
  return () => fetchMock.mock.calls.map(([url, init]) => ({ url, method: init?.method, body: JSON.parse(String(init?.body)) }))
}
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }))

afterEach(() => vi.unstubAllGlobals())

describe("LinkDialog", () => {
  it("adds a link only when Add Link is pressed, with an alias from its name", async () => {
    const calls = stubFetch()
    const onClose = vi.fn()
    render(<LinkDialog demo={demo} onSaved={() => {}} onClose={onClose} />)
    press("Add Link")
    expect(await screen.findByText("Enter a name.")).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Name")))
    expect(calls()).toEqual([])
    type("Name", "Cash Flow")
    press("Add Link")
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls()).toMatchObject([{ url: "/api/studio/demos/acme/links", method: "POST", body: { name: "Cash Flow", alias: "cash-flow" } }])
  })

  // An address already shared must not move because someone fixed a typo in the name.
  it("keeps a saved alias when the name changes", async () => {
    const calls = stubFetch()
    render(<LinkDialog demo={demo} link={link} onSaved={() => {}} onClose={() => {}} />)
    type("Name", "Start")
    press("Save Changes")
    // The form has no field for the saved note on where a link is, so it must not send one.
    await waitFor(() => expect(calls()).toEqual([{ url: "/api/studio/links/l1", method: "PATCH", body: { name: "Start", alias: "home", options } }]))
  })

  it("says what a new alias does to the shared link, before it is saved", () => {
    stubFetch()
    render(<LinkDialog demo={demo} link={link} onSaved={() => {}} onClose={() => {}} />)
    expect(screen.queryByText(/redirects for 30 days/)).toBeNull()
    type("Alias", "start")
    expect(screen.getByText(/\/d\/acme\/home redirects for 30 days, then stops working\. Update it on acme\.com/)).toBeTruthy()
  })

  it("saves its options with the form, not as they are ticked", async () => {
    const calls = stubFetch()
    render(<LinkDialog demo={demo} link={link} onSaved={() => {}} onClose={() => {}} />)
    fireEvent.click(screen.getByLabelText("Skip Onboarding"))
    expect(calls()).toEqual([])
    press("Save Changes")
    await waitFor(() => expect(calls()).toMatchObject([{ body: { options: { ...options, skipOnboarding: true } } }]))
  })

  it("offers autoplay for the plain address only when there is a flow to play", async () => {
    const calls = stubFetch()
    const { unmount } = render(<LinkDialog demo={demo} link={link} onSaved={() => {}} onClose={() => {}} />)
    expect(screen.queryByRole("checkbox", { name: "Autoplay Plain Address" })).toBeNull()
    unmount()
    const old = { ...options, flow: "13", autoplay: true }
    render(<LinkDialog demo={demo} link={{ ...link, options: old }} onSaved={() => {}} onClose={() => {}} />)
    expect(screen.getByRole("checkbox", { name: "Skip Onboarding" }).hasAttribute("disabled")).toBe(true)
    fireEvent.click(screen.getByRole("checkbox", { name: "Autoplay Plain Address" }))
    press("Save Changes")
    await waitFor(() => expect(calls()).toMatchObject([{ body: { options: { ...old, autoplay: false } } }]))
  })

  it("offers partner branding only where an offer shows it, and starts it unticked", () => {
    stubFetch()
    const on = (flow: string | null) => ({ name: "Offer", alias: "offer", options: { ...DEFAULT_LINK_OPTIONS, flow } })
    const { unmount } = render(<LinkDialog demo={demo} start={on("20")} onSaved={() => {}} onClose={() => {}} />)
    const branding = screen.getByRole("checkbox", { name: "Partner Branding in Offers" })
    expect(branding.getAttribute("aria-checked")).toBe("false")
    expect(screen.getByText(/Citi or Mastercard name and logo/)).toBeTruthy()
    unmount()
    render(<LinkDialog demo={demo} start={on("13")} onSaved={() => {}} onClose={() => {}} />)
    expect(screen.queryByRole("checkbox", { name: "Partner Branding in Offers" })).toBeNull()
  })

  it("stays open with what was typed when the save is refused", async () => {
    stubFetch(() => new Response(JSON.stringify({ error: "start is already used in this demo. Pick another alias." }), { status: 409 }))
    const onClose = vi.fn()
    render(<LinkDialog demo={demo} link={link} onSaved={() => {}} onClose={onClose} />)
    type("Alias", "start")
    press("Save Changes")
    expect(await screen.findByText(/already used in this demo/)).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText<HTMLInputElement>("Alias").value).toBe("start")
  })
})
