"use client"

import { Link2, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge, Button } from "aperia-ds5"
import { THEME_IDS, getThemeLogos, type ThemeId } from "@/lib/ask-nanci/data/theme-logos"
import { DEMO_TARGETS } from "@/lib/ask-nanci/demo-link"
import { deleteStudioTheme, type StudioTheme } from "@/lib/ask-nanci/studio-store"

// Every theme: the built-in ones from globals.css and the ones saved in this browser.
// A built-in card carries data-theme, so it paints with that theme's own CSS block.

function ThemeCard({
  name, badge, logo, logoAlt, themeAttr, vars, onEdit, onLink, onDelete,
}: {
  name: string
  badge: string
  logo: string | null
  logoAlt: string
  themeAttr?: string
  vars?: React.CSSProperties
  onEdit: () => void
  onLink: (() => void) | null
  onDelete?: () => void
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div data-theme={themeAttr} style={vars} className="app-frame flex h-24 items-start justify-center px-3 pt-4">
        {logo ? (
          <img src={logo} alt={logoAlt} className="h-6 w-auto max-w-[70%] object-contain" />
        ) : (
          <span className="text-sm font-semibold text-white">{name}</span>
        )}
      </div>
      <div data-theme={themeAttr} style={vars} className="-mt-8 mx-3 flex items-center gap-2 rounded-lg border bg-background p-2.5">
        <span className="size-4 shrink-0 rounded-full" style={{ background: "var(--primary)" }} />
        <span className="h-1.5 flex-1 rounded-full bg-muted" />
        <span className="rounded-md px-2 py-0.5 text-[10px] font-medium" style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}>Ask</span>
      </div>
      <div className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-foreground">{name}</div>
          <Badge variant="secondary" className="mt-1 text-[10px]">{badge}</Badge>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" aria-label={`Edit ${name}`} onClick={onEdit}><Pencil className="size-3.5" /></Button>
          {onLink && <Button variant="ghost" size="icon" aria-label={`Make a link for ${name}`} onClick={onLink}><Link2 className="size-3.5" /></Button>}
          {onDelete && <Button variant="ghost" size="icon" aria-label={`Delete ${name}`} onClick={onDelete}><Trash2 className="size-3.5" /></Button>}
        </div>
      </div>
    </div>
  )
}

/** The token values a saved theme sets, as inline custom properties. */
export function studioThemeVars(t: StudioTheme): React.CSSProperties {
  const entries = Object.entries(t.tokens).filter(([k]) => !k.startsWith("gradient-")).map(([k, v]) => [`--${k}`, v])
  entries.push(["--app-gradient", `linear-gradient(180deg, ${t.tokens["gradient-start"]} 0%, ${t.tokens["gradient-end"]} 200px)`])
  return Object.fromEntries(entries) as React.CSSProperties
}

export function ThemeGallery({
  saved, onChange, onEdit, onNew, onLink,
}: {
  saved: StudioTheme[]
  onChange: () => void
  onEdit: (from: StudioTheme | ThemeId) => void
  onNew: () => void
  onLink: (target: string) => void
}) {
  const linkFor = (theme: ThemeId) => DEMO_TARGETS.find((t) => t.theme === theme)?.id ?? null

  return (
    <div className="flex flex-col gap-8 p-6">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Saved in this browser</h2>
          <Button variant="outline" onClick={onNew}><Plus className="size-3.5" />New theme</Button>
        </div>
        {saved.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">No saved themes yet. Edit a built-in theme or start a new one, then select Save theme.</p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {saved.map((t) => (
              <ThemeCard
                key={t.id}
                name={t.name}
                badge={`Based on ${t.basedOn}`}
                logo={t.logo}
                logoAlt={t.name}
                vars={studioThemeVars(t)}
                onEdit={() => onEdit(t)}
                onLink={() => onLink(`custom:${t.id}`)}
                onDelete={() => { deleteStudioTheme(t.id); onChange() }}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-sm font-semibold text-foreground">Built in</h2>
        <p className="mt-1 text-xs text-muted-foreground">Read only. Edit one to save a copy.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {THEME_IDS.map((id) => {
            const logo = getThemeLogos(id).frame
            const target = linkFor(id)
            return (
              <ThemeCard
                key={id}
                name={id}
                badge={target ? "Demo links" : "No demo mode"}
                logo={logo.src}
                logoAlt={logo.alt}
                themeAttr={id}
                onEdit={() => onEdit(id)}
                onLink={target ? () => onLink(target) : null}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
