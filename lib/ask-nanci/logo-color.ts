// Picks a brand colour out of a logo, for the theme editor's "Colours from logo".

type Rgb = [number, number, number]

const toHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`

function fromHex(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Relative luminance, as WCAG defines it. */
function luminance([r, g, b]: Rgb) {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/**
 * The most common saturated colour in RGBA pixel data, or null when the image is only
 * white, black, grey or transparent. Pixels are grouped in buckets of 16 per channel, so
 * anti-aliased edges join the colour they belong to.
 */
export function findDominantColor(pixels: Uint8ClampedArray): string | null {
  const buckets = new Map<number, { count: number; sum: Rgb }>()
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, a] = [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]]
    if (a < 200) continue
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    // Greys, near-white and near-black carry no brand.
    if (max - min < 40 || max < 40) continue
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
    const bucket = buckets.get(key) ?? { count: 0, sum: [0, 0, 0] as Rgb }
    bucket.count++
    bucket.sum = [bucket.sum[0] + r, bucket.sum[1] + g, bucket.sum[2] + b]
    buckets.set(key, bucket)
  }
  let best: { count: number; sum: Rgb } | null = null
  for (const b of buckets.values()) if (!best || b.count > best.count) best = b
  return best ? toHex([best.sum[0] / best.count, best.sum[1] / best.count, best.sum[2] / best.count]) : null
}

/** The brand tokens one colour sets, in the shape every theme in globals.css uses. */
export function deriveBrandTokens(hex: string): Record<string, string> {
  const rgb = fromHex(hex)
  // White text unless the colour is light enough that black reads better.
  const onWhite = (1.05) / (luminance(rgb) + 0.05)
  const onBlack = (luminance(rgb) + 0.05) / 0.05
  const tint = toHex(rgb.map((c) => c * 0.12 + 255 * 0.88) as Rgb)
  return {
    primary: hex,
    "primary-foreground": onWhite >= onBlack ? "#ffffff" : "#000000",
    ring: hex,
    "gradient-start": hex,
    "gradient-end": tint,
  }
}

/** Load an image URL and find its brand colour. Browser only. */
export function pickBrandColor(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      const size = 64
      const canvas = document.createElement("canvas")
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext("2d")
      if (!ctx) return resolve(null)
      ctx.drawImage(img, 0, 0, size, size)
      resolve(findDominantColor(ctx.getImageData(0, 0, size, size).data))
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}
