"use client"

import { useEffect, useState } from "react"
import { SegmentedGroup } from "@/components/charts/controls"
import type { ThemeId } from "@/lib/ask-nanci/data/theme-logos"
import { loadStudioLinks, loadStudioThemes, type StudioLink, type StudioTheme } from "@/lib/ask-nanci/studio-store"
import { DemoLinkBuilder } from "./DemoLinkBuilder"
import { ThemeGallery } from "./ThemeGallery"
import { ThemeGenerator } from "./ThemeGenerator"

// /generator: browse themes, edit one, and build a demo link for it. Standalone like
// /charts, with no app providers, so nothing here touches the embeds.

type Tab = "themes" | "editor" | "links"

const TABS = [
  { value: "themes", label: "Themes" },
  { value: "editor", label: "Editor" },
  { value: "links", label: "Demo links" },
] as const

export function DemoStudio() {
  const [tab, setTab] = useState<Tab>("themes")
  const [themes, setThemes] = useState<StudioTheme[]>([])
  const [links, setLinks] = useState<StudioLink[]>([])
  // The editor remounts per opening, so it seeds from whatever it was opened with.
  const [editor, setEditor] = useState<{ key: number; from?: StudioTheme | ThemeId }>({ key: 0 })
  const [linkTarget, setLinkTarget] = useState("aperia")

  const refresh = () => {
    setThemes(loadStudioThemes())
    setLinks(loadStudioLinks())
  }
  // Read after the first paint: the server render has no localStorage, so reading it
  // during render would not match the HTML it sent.
  useEffect(() => {
    const id = requestAnimationFrame(refresh)
    return () => cancelAnimationFrame(id)
  }, [])

  const openEditor = (from?: StudioTheme | ThemeId) => {
    setEditor((e) => ({ key: e.key + 1, from }))
    setTab("editor")
  }

  const openLinks = (target: string) => {
    setLinkTarget(target)
    setTab("links")
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto min-h-screen max-w-[1400px] border-x py-10">
        <header className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Demo Studio</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Browse every theme, edit one, and build a demo link for it. Themes and links are saved in this browser only.
            </p>
          </div>
          <SegmentedGroup options={TABS} value={tab} onChange={setTab} />
        </header>

        {tab === "themes" && (
          <ThemeGallery saved={themes} onChange={refresh} onEdit={openEditor} onNew={() => openEditor()} onLink={openLinks} />
        )}
        {tab === "editor" && <ThemeGenerator key={editor.key} startFrom={editor.from} onSaved={refresh} />}
        {tab === "links" && (
          <DemoLinkBuilder key={linkTarget} initialTarget={linkTarget} savedThemes={themes} links={links} onLinksChange={refresh} />
        )}
      </div>
    </div>
  )
}
