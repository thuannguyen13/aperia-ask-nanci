import { test, expect } from "@playwright/test"

// An embed about 780px wide gives a panel half of that. Four tiles across once cut every
// amount in half there, because the row followed the screen's width and not the panel's.
test("a panel's figures stay inside their tiles in a narrow embed", async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 600 })
  await page.goto("/?mode=tib&flow=13&autoplay")
  const tiles = page.locator('[data-slot="stat-card"]')
  await expect(tiles.filter({ hasText: "$8,435.00" })).toBeVisible({ timeout: 40_000 })
  // Retried, because the panel is still widening when it first shows.
  await expect(async () => {
    const spilling = await tiles.evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.textContent))
    expect(await tiles.count()).toBe(4)
    expect(spilling).toEqual([])
  }).toPass({ timeout: 5_000 })
})
