import { domToCanvas } from "modern-screenshot"
import { buildDemoQuery, findDemoTarget } from "../ask-nanci/demo-link"
import { paintStudioTheme } from "./paint-theme"
import { DEFAULT_LINK_OPTIONS, type StudioDemo } from "./types"

// A demo's welcome screen in a browser window, as a PNG for a website or a slide. The
// app is captured from a hidden same-origin iframe, so the image follows the real UI.
// The window around it is drawn, since no page can capture its own browser.

const SCALE = 2
const APP = { width: 1044, height: 720 }
const BAR_HEIGHT = 44
const CORNER = 10
const ADDRESS = "asknanci.ai"
const READY_TIMEOUT_MS = 20_000

export const DEMO_IMAGE_SIZE = { width: APP.width * SCALE, height: (APP.height + BAR_HEIGHT) * SCALE }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The app's frame, once the app has started. The server sends the frame without its theme
 * and without the question tabs, so finding the frame alone is too early.
 */
async function findAppFrame(iframe: HTMLIFrameElement, theme: string): Promise<HTMLElement> {
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const doc = iframe.contentDocument
    const frame = doc?.querySelector<HTMLElement>(".app-frame")
    if (frame?.querySelector('[role="tab"]') && doc?.documentElement.dataset.theme === theme) return frame
    await wait(50)
  }
  throw new Error("The demo did not load in time.")
}

/** Where each line of a text node starts, as laid out now. */
function findLines(text: Text): string[] {
  const range = text.ownerDocument.createRange()
  const lines: string[] = []
  let top = NaN
  for (const word of text.data.matchAll(/\S+\s*/g)) {
    range.setStart(text, word.index)
    range.setEnd(text, word.index + word[0].trimEnd().length)
    const next = range.getBoundingClientRect().top
    if (lines.length && Math.abs(next - top) < 2) lines[lines.length - 1] += word[0]
    else lines.push(word[0])
    top = next
  }
  return lines.map((line) => line.replace(/\s+/g, " "))
}

/**
 * Keeps the text as laid out. The capture gives each box its measured width and lays the
 * text out again, and browser zoom makes that text wider: macOS picks wider letters under
 * 20 pixels on screen, so at 75% a 24px heading no longer fits its box and wraps.
 */
function pinText(frame: HTMLElement) {
  const texts: Text[] = []
  const walker = frame.ownerDocument.createTreeWalker(frame, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const text = walker.currentNode as Text
    if (text.data.trim() && text.parentElement && !text.parentElement.closest("textarea, svg")) texts.push(text)
  }
  for (const { parentElement: el } of texts) el!.style.fontVariationSettings = `"opsz" ${parseFloat(getComputedStyle(el!).fontSize)}`
  // Every line is read before any is pinned, because pinning one moves the others.
  const pinned = texts.map((text) => ({ text, lines: findLines(text) }))
  for (const { text, lines } of pinned) {
    const lead = /^\s/.test(text.data) ? " " : ""
    text.data = lead + lines.map((line, i) => (i < lines.length - 1 ? line.trimEnd() : line)).join("\n")
    text.parentElement!.style.whiteSpace = "pre"
  }
}

/** Covers what the capture gets wrong: it reserves room for scrollbars, draws a placeholder in the field's text colour, and rewraps text. */
function prepareForCapture(frame: HTMLElement) {
  const style = frame.ownerDocument.createElement("style")
  style.textContent = "* { scrollbar-width: none !important }"
  frame.ownerDocument.head.append(style)
  for (const field of frame.querySelectorAll("textarea")) field.style.color = getComputedStyle(field, "::placeholder").color
  pinText(frame)
}

/** `draw` runs before the iframe goes, because the captured canvas belongs to the iframe's document and is cleared with it. */
async function captureApp(demo: StudioDemo, draw: (app: HTMLCanvasElement) => void) {
  const iframe = document.createElement("iframe")
  iframe.setAttribute("aria-hidden", "true")
  iframe.tabIndex = -1
  iframe.style.cssText = `position:fixed;left:0;top:0;width:${APP.width}px;height:${APP.height}px;border:0;opacity:0;pointer-events:none;z-index:-1`
  const query = buildDemoQuery({ ...DEFAULT_LINK_OPTIONS, autoplay: false, target: demo.target })
  iframe.src = `/?${[query, "still"].filter(Boolean).join("&")}`
  document.body.append(iframe)
  let stopPainting = () => {}
  try {
    const frame = await findAppFrame(iframe, findDemoTarget(demo.target).theme)
    // Painted from here rather than with ?studio=, so there is no request to wait for.
    stopPainting = paintStudioTheme(iframe.contentDocument!, demo)
    prepareForCapture(frame)
    // Lets the colour transitions finish.
    await wait(300)
    await Promise.all([...frame.querySelectorAll("img")].map((img) => {
      img.loading = "eager"
      return img.decode().catch(() => {})
    }))
    draw(await domToCanvas(frame, { scale: SCALE, ...APP }))
  } finally {
    stopPainting()
    iframe.remove()
  }
}

function drawBrowserBar(ctx: CanvasRenderingContext2D) {
  const middle = BAR_HEIGHT / 2
  ctx.fillStyle = "#f8f8f8"
  ctx.fillRect(0, 0, APP.width, BAR_HEIGHT)

  for (const [i, color] of ["#ec6a5e", "#f4bf4f", "#61c554"].entries()) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(26 + i * 20, middle, 6, 0, Math.PI * 2)
    ctx.fill()
  }

  const field = { width: 234, height: 27 }
  const left = (APP.width - field.width) / 2
  ctx.strokeStyle = "#d9d9d9"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(left, middle - field.height / 2, field.width, field.height, 6)
  ctx.stroke()

  ctx.font = "13px ui-sans-serif, system-ui, sans-serif"
  ctx.textBaseline = "middle"
  const lockWidth = 14
  const textLeft = (APP.width - ctx.measureText(ADDRESS).width - lockWidth) / 2 + lockWidth
  ctx.fillStyle = "#4a4a4a"
  ctx.fillText(ADDRESS, textLeft, middle + 0.5)

  const lock = textLeft - lockWidth
  ctx.fillStyle = "#8e8e8e"
  ctx.strokeStyle = "#8e8e8e"
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.roundRect(lock, middle - 1, 8, 6.5, 1.2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(lock + 1.8, middle - 1)
  ctx.lineTo(lock + 1.8, middle - 3)
  ctx.arc(lock + 4, middle - 3, 2.2, Math.PI, 0)
  ctx.lineTo(lock + 6.2, middle - 1)
  ctx.stroke()

  const reload = { x: left + field.width - 12, y: middle + 0.5, radius: 4.8 }
  ctx.strokeStyle = "#6b6b6b"
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.arc(reload.x, reload.y, reload.radius, 0, Math.PI * 1.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(reload.x - 0.5, reload.y - reload.radius - 2.4)
  ctx.lineTo(reload.x + 2, reload.y - reload.radius)
  ctx.lineTo(reload.x - 0.5, reload.y - reload.radius + 2.4)
  ctx.stroke()
}

export async function createDemoImage(demo: StudioDemo): Promise<Blob> {
  const canvas = document.createElement("canvas")
  Object.assign(canvas, DEMO_IMAGE_SIZE)
  const ctx = canvas.getContext("2d")!
  ctx.scale(SCALE, SCALE)
  // The corners outside the window stay transparent.
  ctx.beginPath()
  ctx.roundRect(0, 0, APP.width, APP.height + BAR_HEIGHT, CORNER)
  ctx.clip()
  drawBrowserBar(ctx)
  await captureApp(demo, (app) => ctx.drawImage(app, 0, BAR_HEIGHT, APP.width, APP.height))
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The image is empty."))), "image/png"))
}
