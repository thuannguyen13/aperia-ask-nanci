import { randomUUID } from "node:crypto"
import { expect, test, type APIRequestContext, type Page } from "@playwright/test"

const FIRST = "When's my money from the weekend hitting?"
const SECOND = "Why's Sunday held?"
const pill = (page: Page, text: string) => page.getByRole("button", { name: text, exact: true })

const makeLink = async (request: APIRequestContext, autoplay: boolean) => {
  const alias = `autoplay-${randomUUID().slice(0, 8)}`
  await request.get("/api/studio/demos")
  const created = await request.post("/api/studio/demos/tib/links", { data: { name: "Autoplay check", alias, options: { flow: "13", autoplay, skipOnboarding: false } } })
  expect(created.ok()).toBe(true)
  return { id: (await created.json()).id as string, alias }
}

test("a manual short link asks the first question, then waits for each click, and a renamed link stays manual", async ({ page, request }) => {
  const { id, alias } = await makeLink(request, true)
  try {
    expect((await request.patch(`/api/studio/links/${id}`, { data: { alias: `${alias}-new` } })).ok()).toBe(true)
    await page.goto(`/d/tib/${alias}?autoplay=0`)
    await expect(page).toHaveURL(new RegExp(`/d/tib/${alias}-new\\?autoplay=0$`))
    await expect(page.getByText(FIRST)).toBeVisible()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(pill(page, SECOND)).toBeVisible()
    // Longer than autoplay takes to ask it.
    await page.waitForTimeout(5_000)
    await pill(page, SECOND).click()
    await expect(pill(page, SECOND)).toHaveCount(0)
    await expect(page.getByText(SECOND)).toBeVisible()
  } finally {
    await request.delete(`/api/studio/links/${id}`)
  }
})

// The plain address follows the setting saved with the link.
for (const { query, saved } of [{ query: "?autoplay=1", saved: false }, { query: "", saved: true }]) {
  test(`a short link plays by itself with "${query}" when its saved setting is ${saved}`, async ({ page, request }) => {
    const { id, alias } = await makeLink(request, saved)
    try {
      await page.goto(`/d/tib/${alias}${query}`)
      await expect(page.getByText(SECOND)).toBeVisible()
      await expect(page.getByText("Yes, do that", { exact: true })).toBeVisible({ timeout: 25_000 })
    } finally {
      await request.delete(`/api/studio/links/${id}`)
    }
  })
}

test("a compact widget without autoplay still waits for its Ask button", async ({ page }) => {
  await page.goto("/?mode=concept-embed&flow=13")
  await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeVisible()
  await page.waitForTimeout(3_000)
  await expect(page.getByText(SECOND)).toHaveCount(0)
  await page.getByRole("button", { name: "Ask", exact: true }).click()
  await expect(pill(page, SECOND)).toBeVisible()
})
