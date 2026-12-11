import { renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { DemoParamsProvider, useDemoParams } from "./DemoParamsContext"

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("mode=tib&flow=1") }))

describe("useDemoParams", () => {
  it("reads the address bar when no short link supplies settings", () => {
    const { result } = renderHook(() => useDemoParams())
    expect(result.current.get("mode")).toBe("tib")
  })

  it("reads a short link's stored settings instead of the address bar", () => {
    const { result } = renderHook(() => useDemoParams(), {
      wrapper: ({ children }) => <DemoParamsProvider query="mode=woodforest&flow=13&autoplay">{children}</DemoParamsProvider>,
    })
    expect(result.current.get("mode")).toBe("woodforest")
    expect(result.current.has("autoplay")).toBe(true)
  })
})
