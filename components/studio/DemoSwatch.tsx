"use client"

import { getThemeLogos } from "@/lib/ask-nanci/data/theme-logos"
import { findDemoTarget } from "@/lib/ask-nanci/demo-link"
import { tokensToVars } from "@/lib/studio/paint-theme"
import type { StudioDemo } from "@/lib/studio/types"

/**
 * A demo's frame bar in miniature: its gradient with its logo. Carries the built-in
 * theme's data-theme, with the demo's own colours inline on top.
 */
export function DemoSwatch({ demo, className = "h-10 w-28" }: { demo: Pick<StudioDemo, "target" | "tokens" | "logo" | "name">; className?: string }) {
  const theme = findDemoTarget(demo.target).theme
  const logo = demo.logo ?? getThemeLogos(theme).frame.src
  return (
    <div
      data-theme={theme}
      style={demo.tokens ? (tokensToVars(demo.tokens) as React.CSSProperties) : undefined}
      className={`app-frame flex shrink-0 items-center justify-center overflow-hidden rounded-lg px-2 ${className}`}
    >
      <img src={logo} alt={demo.name} className="max-h-5 w-auto max-w-full object-contain" />
    </div>
  )
}
