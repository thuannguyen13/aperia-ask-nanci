import { StrictMode } from "react"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { ThemeGenerator } from "./ThemeGenerator"

// A demo's saved colours: primary is distinctive, every other token white.
const saved = new Proxy({} as Record<string, string>, { get: (_, k) => (k === "primary" ? "#123456" : "#ffffff") })

describe("ThemeGenerator", () => {
  // Development runs every effect twice. The editor once skipped seeding only on the
  // first run, so the second run replaced the saved colours with the built-in theme.
  it("opens on a demo's saved colours, even when effects run twice", async () => {
    render(
      <StrictMode>
        <ThemeGenerator name="acme" preset="tib" tokens={saved} logo={null} onSave={async () => {}} />
      </StrictMode>,
    )
    await waitFor(() => expect(screen.getAllByText("#123456").length).toBeGreaterThan(0))
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.getAllByText("#123456").length).toBeGreaterThan(0)
  })
  it("resets an edit back to the saved colours", async () => {
    const { container } = render(<ThemeGenerator name="acme" preset="tib" tokens={saved} logo={null} onSave={async () => {}} />)
    const primary = container.querySelector<HTMLInputElement>('input[type="color"]')!
    fireEvent.change(primary, { target: { value: "#abcdef" } })
    await waitFor(() => expect(screen.getAllByText("#abcdef").length).toBeGreaterThan(0))
    fireEvent.click(screen.getByRole("button", { name: "Reset" }))
    await waitFor(() => expect(screen.getAllByText("#123456").length).toBeGreaterThan(0))
  })
})
