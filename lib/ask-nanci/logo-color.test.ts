import { describe, expect, it } from "vitest"
import { deriveBrandTokens, findDominantColor } from "./logo-color"

const px = (...colors: [number, number, number, number][]) => new Uint8ClampedArray(colors.flat())

describe("findDominantColor", () => {
  it("picks the most common saturated colour", () => {
    expect(findDominantColor(px([0, 47, 103, 255], [0, 47, 103, 255], [200, 30, 30, 255]))).toBe("#002f67")
  })

  it("ignores white, black, grey and transparent pixels", () => {
    expect(findDominantColor(px([255, 255, 255, 255], [0, 0, 0, 255], [128, 128, 128, 255], [200, 30, 30, 10]))).toBeNull()
  })
})

describe("deriveBrandTokens", () => {
  it("puts white text on a dark brand colour and black text on a light one", () => {
    expect(deriveBrandTokens("#002f67")["primary-foreground"]).toBe("#ffffff")
    expect(deriveBrandTokens("#ffd400")["primary-foreground"]).toBe("#000000")
  })

  it("fades the gradient to a light tint of the brand colour", () => {
    expect(deriveBrandTokens("#002f67")["gradient-end"]).toBe("#e0e6ed")
  })
})
