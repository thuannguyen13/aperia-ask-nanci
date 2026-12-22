import { StrictMode } from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { ThemeGenerator } from "./ThemeGenerator"

// A demo's saved colours: primary is distinctive, every other token white.
const saved = new Proxy({} as Record<string, string>, { get: (_, k) => (k === "primary" ? "#123456" : "#ffffff") })

const editor = (props: Partial<React.ComponentProps<typeof ThemeGenerator>> = {}) => (
  <ThemeGenerator name="acme" preset="tib" tokens={saved} logo={null} onSave={async () => {}} onClose={() => {}} {...props} />
)
const pickPrimary = (value: string) => fireEvent.change(document.querySelector('input[type="color"]')!, { target: { value } })

describe("ThemeGenerator", () => {
  // Development runs every effect twice. The editor once skipped seeding only on the
  // first run, so the second run replaced the saved colours with the built-in theme.
  it("opens on a demo's saved colours, even when effects run twice", async () => {
    render(<StrictMode>{editor()}</StrictMode>)
    await waitFor(() => expect(screen.getAllByText("#123456").length).toBeGreaterThan(0))
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.getAllByText("#123456").length).toBeGreaterThan(0)
  })

  it("goes back to the built-in theme on Reset, only once saved", async () => {
    const onSave = vi.fn(async () => {})
    render(editor({ onSave }))
    fireEvent.click(screen.getByRole("button", { name: "Reset" }))
    await waitFor(() => expect(screen.queryAllByText("#123456")).toEqual([]))
    expect(onSave).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }))
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ tokens: null, logo: null }))
  })

  // Such a demo once showed blank swatches and "undefined" in its CSS.
  it("fills the colours a demo was saved without, and counts no edit", async () => {
    const onClose = vi.fn()
    render(editor({ tokens: { primary: "#123456" }, onClose }))
    fireEvent.click(await screen.findByRole("radio", { name: "CSS" }))
    const css = document.querySelector("#wall pre")!.textContent
    expect(css).toContain("--primary: #123456;")
    expect(css).not.toContain("undefined")
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onClose).toHaveBeenCalled()
  })

  it("keeps an edit made after going back to the built-in theme", async () => {
    const onSave = vi.fn(async (_: { tokens: Record<string, string> | null; logo: string | null }) => {})
    render(editor({ onSave }))
    fireEvent.click(screen.getByRole("button", { name: "Reset" }))
    pickPrimary("#abcdef")
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }))
    await waitFor(() => expect(onSave).toHaveBeenCalled())
    expect(onSave.mock.calls[0][0].tokens?.primary).toBe("#abcdef")
  })

  // The preview holds sample buttons, which would submit a form around them.
  it("does not save when a sample button in the preview is pressed", () => {
    const onSave = vi.fn(async () => {})
    render(editor({ onSave }))
    document.querySelectorAll<HTMLButtonElement>("#wall button:not([role])").forEach((b) => fireEvent.click(b))
    expect(onSave).not.toHaveBeenCalled()
  })

  // A message under the logo buttons once grew the toolbar and pushed the editor down.
  it("shows why a logo was refused outside the toolbar's layout", async () => {
    render(editor())
    const file = new File(["x".repeat(300_001)], "logo.png", { type: "image/png" })
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } })
    const note = await screen.findByText(/over 300 KB/)
    expect(screen.getByRole("dialog", { name: "Edit Theme", hidden: true }).contains(note)).toBe(false)
  })

  it("asks before closing with unsaved colours", async () => {
    const onClose = vi.fn()
    render(editor({ onClose }))
    pickPrimary("#abcdef")
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    fireEvent.click(await screen.findByRole("button", { name: "Continue Editing" }))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getAllByText("#abcdef").length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    fireEvent.click(await screen.findByRole("button", { name: "Discard Changes" }))
    expect(onClose).toHaveBeenCalled()
  })
})
