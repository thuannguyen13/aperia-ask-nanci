import { expect, test } from "@playwright/test"

test("flow 13's notify button asks the flow's own last question and offers no other flow", async ({ page }) => {
  await page.goto("/?mode=tib&flow=13")
  await page.getByRole("button", { name: "Why's Sunday held?", exact: true }).click()
  await expect(page.getByRole("button", { name: "Yes, do that", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Notify me when it funds" }).click()

  await expect(page.getByText(/Friday and Saturday total \$4,860, landing tomorrow/)).toBeVisible()
  await expect(page.getByText("Yes, do that", { exact: true })).toHaveCount(1)
  await expect(page.getByRole("button", { name: "You'll be notified when it funds" })).toBeDisabled()
  await expect(page.getByRole("button", { name: "Investigate payout discrepancy" })).toBeVisible()
  await expect(page.getByRole("button", { name: /slow day|When am I busiest|Change my business address/ })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Restart demo" })).toBeVisible()
})
