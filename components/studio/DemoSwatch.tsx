"use client"

// Local component: a demo's frame bar in miniature, its gradient with its logo. No
// aperia-ds5 page covers it; the logo follows Components, Avatar, since a brand's logo
// is its identity.

import { Avatar, AvatarFallback, AvatarImage } from "aperia-ds5"
import { getThemeLogos } from "@/lib/ask-nanci/data/theme-logos"
import { findDemoTarget } from "@/lib/ask-nanci/demo-link"
import { tokensToVars } from "@/lib/studio/paint-theme"
import type { StudioDemo } from "@/lib/studio/types"

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")

export function DemoSwatch({ demo, className = "h-10 w-28" }: { demo: Pick<StudioDemo, "target" | "tokens" | "logo" | "name">; className?: string }) {
  const theme = findDemoTarget(demo.target).theme
  return (
    <span
      data-theme={theme}
      // The demo's own colours sit inline over the built-in theme's data-theme block.
      style={demo.tokens ? (tokensToVars(demo.tokens) as React.CSSProperties) : undefined}
      className={`app-frame flex shrink-0 items-center justify-center overflow-hidden rounded-lg px-2 ${className}`}
    >
      {/* Wordmarks are wide, so the avatar takes the logo's own shape instead of a circle. */}
      <Avatar className="h-5 w-full rounded-none bg-transparent">
        <AvatarImage src={demo.logo ?? getThemeLogos(theme).frame.src} alt={demo.name} className="object-contain" />
        <AvatarFallback className="rounded-md bg-white/20 text-xs text-white">{initials(demo.name)}</AvatarFallback>
      </Avatar>
    </span>
  )
}
