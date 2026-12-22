import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { chromium, test, expect, type Page } from "@playwright/test"

const PURPLE = { primary: "#6d28d9", "gradient-start": "#4c1d95", "gradient-end": "#c4b5fd" }

/** Answers the demo here, so the test needs no studio database. */
async function answerDemo(page: Page, target: string, tokens: Record<string, string> | null = null) {
  await page.route("**/api/studio/demos/acme", (route) => route.fulfill({
    json: { demo: { id: "acme", name: "Acme", target, tokens, logo: null, createdAt: "", updatedAt: "", linkCount: 0, sites: [] }, links: [] },
  }))
}

async function downloadImage(page: Page, target: string, tokens: Record<string, string> | null = null) {
  await answerDemo(page, target, tokens)
  await page.goto("/studio/acme")
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 40_000 }),
    page.getByRole("button", { name: "Download Image" }).click(),
  ])
  expect(download.suggestedFilename()).toBe("ask-nanci-acme@2x.png")
  const png = readFileSync(await download.path()).toString("base64")
  return page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/png;base64,${data}`
    await img.decode()
    const canvas = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height })
    const ctx = canvas.getContext("2d")!
    ctx.drawImage(img, 0, 0)
    const pixel = (x: number, y: number) => [...ctx.getImageData(x, y, 1, 1).data]
    // The question cards fill this band. Counts pixels dark enough to be their text.
    const cards = ctx.getImageData(240, 1100, 1600, 300).data
    let ink = 0
    for (let i = 0; i < cards.length; i += 4) if (cards[i] < 90 && cards[i + 3] === 255) ink++
    // Between the heading and the question field, where a heading that wrapped would spill.
    const gap = ctx.getImageData(600, 526, 900, 54).data
    let spill = 0
    for (let i = 0; i < gap.length; i += 4) if (gap[i] < 90 && gap[i + 3] === 255) spill++
    return { width: img.width, height: img.height, corner: pixel(0, 0), frame: pixel(300, 92), ink, spill }
  }, png)
}

// The capture once came out blank, and once without its theme and cards, with no error either time.
for (const id of ["tib", "carrier"]) {
  test(`${id}: the downloaded image shows the themed app at twice its size`, async ({ page }) => {
    const image = await downloadImage(page, id)
    expect(image).toMatchObject({ width: 2088, height: 1528, corner: [0, 0, 0, 0] })
    expect(Math.min(...image.frame.slice(0, 3))).toBeLessThan(200)
    expect(image.ink).toBeGreaterThan(2_000)
    expect(image.spill).toBe(0)
  })
}

test("the downloaded image wears the demo's own colours", async ({ page }) => {
  const { frame } = await downloadImage(page, "tib", PURPLE)
  expect(frame[0]).toBeGreaterThan(60)
  expect(frame[2]).toBeGreaterThan(130)
  expect(frame[1]).toBeLessThan(60)
})

// At 75% zoom on a retina screen macOS draws the heading in wider letters, which once wrapped it onto itself.
// Zoom is a browser setting that a page cannot reach, so this test starts its own browser.
test("the heading keeps its lines when the browser is zoomed out", async ({ baseURL }, testInfo) => {
  // Chrome can take half a minute to close a profile it has just made.
  test.setTimeout(90_000)
  const profile = testInfo.outputPath("profile")
  mkdirSync(`${profile}/Default`, { recursive: true })
  writeFileSync(`${profile}/Default/Preferences`, JSON.stringify({ partition: { default_zoom_level: { x: Math.log(0.75) / Math.log(1.2) } } }))
  const context = await chromium.launchPersistentContext(profile, { channel: testInfo.project.use.channel ?? "chromium", baseURL, viewport: null, deviceScaleFactor: undefined, args: ["--force-device-scale-factor=2"] })
  try {
    const page = await context.newPage()
    const image = await downloadImage(page, "tib")
    expect(await page.evaluate(() => devicePixelRatio)).toBeCloseTo(1.5)
    expect(image.spill).toBe(0)
  } finally {
    await context.close()
  }
})

test("the preview has the image's proportions, and fits a phone", async ({ page }) => {
  await answerDemo(page, "tib")
  await page.goto("/studio/acme")
  const preview = page.locator("section", { has: page.locator("iframe") })
  await expect(preview).toBeVisible()
  const { width, height } = (await preview.boundingBox())!
  expect(width / height).toBeCloseTo(2088 / 1528, 2)
  await page.setViewportSize({ width: 390, height: 800 })
  await expect.poll(async () => (await preview.boundingBox())!.width).toBeLessThan(390)
})
