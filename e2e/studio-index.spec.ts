import { expect, test } from "@playwright/test"

const SITE = "ask-nanci-marketing.canva.site"
const demo = (id: string, sites: string[]) => ({
  id, name: `Demo ${id}`, target: "placeholder", tokens: null, logo: null,
  createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-10T00:00:00Z", linkCount: 11, sites,
})

test("the demo list keeps a site on one line, and a row opens its demo except on its buttons", async ({ page }) => {
  await page.route("**/api/studio/demos", (route) => route.fulfill({ json: [demo("one", [`https://${SITE}`]), demo("two", [])] }))
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/studio")
  const rows = page.locator("tbody tr")
  await expect(rows).toHaveCount(2)

  const site = page.getByText(SITE)
  expect(await site.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  const heights = await rows.evaluateAll((all) => all.map((r) => Math.round(r.getBoundingClientRect().height)))
  expect(Math.abs(heights[0] - heights[1])).toBeLessThanOrEqual(1)

  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.locator('[data-slot="table-container"]').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    expect(await page.getByRole("link", { name: "Demo one" }).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.getByRole("button", { name: "Delete Demo one" }).click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await expect(page).toHaveURL(/\/studio$/)
  await page.getByRole("button", { name: "Cancel" }).click()

  const box = (await rows.nth(1).boundingBox())!
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height / 2)
  await expect(page).toHaveURL(/\/studio\/two$/)
})
