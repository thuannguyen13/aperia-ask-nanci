import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { StudioIndex } from "./StudioIndex"

const router = { push: vi.fn() }
vi.mock("next/navigation", () => ({ useRouter: () => router }))
afterEach(() => vi.unstubAllGlobals())

const demo = (id: string, name: string) => ({ id, name, target: "aperia", tokens: { primary: "#111111" }, logo: null, createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 1, sites: [] })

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
