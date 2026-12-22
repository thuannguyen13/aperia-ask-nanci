import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { StudioIndex } from "./StudioIndex"

const router = { push: vi.fn() }
vi.mock("next/navigation", () => ({ useRouter: () => router }))
afterEach(() => vi.unstubAllGlobals())

const demo = (id: string, name: string) => ({ id, name, target: "aperia", tokens: { primary: "#111111" }, logo: null, autoplay: { sales: false, "leave-behind": true }, createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 1, sites: [] })

it("shows a demo by its own address, and copies the white-label demo unless another is picked", async () => {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => new Response(JSON.stringify(init?.method === "POST" ? demo("acme", "Acme") : [demo("generic", "Generic"), demo("placeholder", "White label")])))
  vi.stubGlobal("fetch", fetchMock)
  render(<StudioIndex />)
  expect(await screen.findByText("/d/generic")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "New demo" }))
  expect(screen.getByRole("combobox", { name: "Copy From" }).textContent).toBe("White label")
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Acme" } })
  fireEvent.click(screen.getByRole("button", { name: "Create demo" }))
  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/studio/acme"))
  const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST")!
  expect(JSON.parse(String(post[1]!.body))).toEqual({ name: "Acme", from: "placeholder" })
})

const link = { id: "l1", demoId: "acme", name: "Home", alias: "home", placedOn: "acme.com", sightings: [], options: {}, createdAt: "", updatedAt: "" }

const stubList = () => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "DELETE") return new Response(null, { status: 204 })
    if (init?.method === "PATCH") return new Response(JSON.stringify({ ...demo("acme", "Acme"), ...JSON.parse(String(init.body)) }))
    return new Response(JSON.stringify(url.endsWith("/demos") ? [demo("generic", "Generic"), demo("acme", "Acme")] : { demo: demo("acme", "Acme"), links: [link] }))
  })
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}
const listNames = () => screen.getAllByRole("link").map((l) => l.textContent)

it("edits a demo from its row, and names where its links are placed before the URL changes", async () => {
  stubList()
  render(<StudioIndex />)
  fireEvent.click(await screen.findByRole("button", { name: "Edit Acme" }))
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Zenith" } })
  fireEvent.change(screen.getByLabelText("URL"), { target: { value: "zenith" } })
  expect(await screen.findByText(/Update them on acme\.com before then/)).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Save Changes" }))
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull())
  expect(listNames()).toEqual(["Zenith", "Generic"])
  expect(screen.getByRole("link", { name: "Zenith" }).getAttribute("href")).toBe("/studio/zenith")
})

it("deletes a demo from its row only after the confirmation", async () => {
  const fetchMock = stubList()
  render(<StudioIndex />)
  fireEvent.click(await screen.findByRole("button", { name: "Delete Acme" }))
  expect(await screen.findByText(/permanently deletes Acme and its 1 link\./)).toBeTruthy()
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false)
  fireEvent.click(screen.getByRole("button", { name: "Delete" }))
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull())
  expect(fetchMock.mock.calls.find(([, init]) => init?.method === "DELETE")![0]).toMatch(/\/demos\/acme$/)
  expect(listNames()).toEqual(["Generic"])
})
