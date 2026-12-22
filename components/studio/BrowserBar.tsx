"use client"

import { useEffect, useRef } from "react"
import { BAR_HEIGHT, drawBrowserBar } from "@/lib/studio/browser-bar"

export function BrowserBar() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const width = canvas.clientWidth
      const ctx = canvas.getContext("2d")
      if (!width || !ctx) return
      // Setting the size also clears the canvas.
      canvas.width = width * devicePixelRatio
      canvas.height = BAR_HEIGHT * devicePixelRatio
      ctx.scale(devicePixelRatio, devicePixelRatio)
      drawBrowserBar(ctx, width)
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="block w-full shrink-0" style={{ height: BAR_HEIGHT }} />
}
