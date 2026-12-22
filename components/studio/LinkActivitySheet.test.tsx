import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { DEFAULT_LINK_OPTIONS, type StudioLinkRecord } from "@/lib/studio/types"
import { LinkActivitySheet } from "./LinkActivitySheet"

const see = (origin: string, first: string, last: string) => ({ origin, firstSeen: `${first}T18:00:00Z`, lastSeen: `${last}T18:00:00Z` })
const link: StudioLinkRecord = {
  id: "l1", demoId: "acme", name: "Home", alias: "home", placedOn: "", options: DEFAULT_LINK_OPTIONS, sightings: [],
  createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z",
}

describe("LinkActivitySheet", () => {
  it("lists each site with its first and last date, the latest first", () => {
    const sightings = [see("https://old.com", "2026-12-02", "2026-12-03"), see("direct", "2026-12-01", "2026-12-09")]
    render(<LinkActivitySheet link={{ ...link, sightings }} onClose={() => {}} />)
    const rows = screen.getAllByRole("row").slice(1).map((r) => r.textContent)
    expect(rows[0]).toMatch(/^Direct.*12\/01\/202612\/09\/2026$/)
    expect(rows[1]).toBe("old.com12/02/202612/03/2026")
  })

  it("says when a link has not been opened", () => {
    render(<LinkActivitySheet link={link} onClose={() => {}} />)
    expect(screen.getByText("This link has not been opened.")).toBeTruthy()
    expect(screen.queryByRole("table")).toBeNull()
  })
})
