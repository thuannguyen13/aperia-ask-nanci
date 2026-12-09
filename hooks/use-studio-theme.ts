"use client"

import { useEffect } from "react"
import { paintStudioTheme, type PaintableTheme } from "@/lib/studio/paint-theme"

/**
 * Under `?studio=<demo>`, which every short link adds when its demo changes the built-in
 * theme, load that demo's colours and logo and paint them over the app. A URL without
 * the parameter is untouched.
 */
export function useStudioTheme(demoId: string | null) {
  useEffect(() => {
    if (!demoId) return
    let cleanup = () => {}
    let cancelled = false
    fetch(`/api/theme/${encodeURIComponent(demoId)}`)
      .then((r) => (r.ok ? (r.json() as Promise<PaintableTheme>) : null))
      .then((theme) => {
        if (theme && !cancelled) cleanup = paintStudioTheme(document, theme)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      cleanup()
    }
  }, [demoId])
}
