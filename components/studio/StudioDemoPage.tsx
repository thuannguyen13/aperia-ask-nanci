"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Paintbrush, Plus, RotateCcw, Trash2 } from "lucide-react"
import { Button, Input } from "aperia-ds5"
import { findDemoTarget } from "@/lib/ask-nanci/demo-link"
import { createLink, deleteDemo, deleteLink, fetchDemo, updateDemo } from "@/lib/studio/client"
import type { StudioDemo, StudioLinkRecord } from "@/lib/studio/types"
import { DemoSwatch } from "./DemoSwatch"
import { LinkRow } from "./LinkRow"
import { ThemeGenerator } from "./ThemeGenerator"

// A demo's own page: its theme, then its links. Every link shares the theme, so a
// theme edit reaches all of them.

export function StudioDemoPage({ id }: { id: string }) {
  const router = useRouter()
  const [demo, setDemo] = useState<StudioDemo | null>(null)
  const [links, setLinks] = useState<StudioLinkRecord[]>([])
  const [error, setError] = useState<string | null>(null)
  const [openLink, setOpenLink] = useState<string | null>(null)
  const [editingTheme, setEditingTheme] = useState(false)
  const [name, setName] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    fetchDemo(id).then(
      (r) => { setDemo(r.demo); setLinks(r.links); setName(r.demo.name) },
      (e: Error) => setError(e.message),
    )
  }, [id])

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e))

  if (error && !demo) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link href="/studio" className="text-xs text-muted-foreground hover:text-foreground">← All demos</Link>
        <p className="mt-6 text-sm text-destructive">{error}</p>
      </div>
    )
  }
  if (!demo) return <div className="mx-auto max-w-5xl px-6 py-10 text-sm text-muted-foreground">Loading the demo</div>

  const target = findDemoTarget(demo.target)
  const ownTheme = !!(demo.tokens || demo.logo)

  const rename = async () => {
    if (name.trim() === demo.name || !name.trim()) return setName(demo.name)
    try { setDemo(await updateDemo(demo.id, { name })) } catch (e) { fail(e) }
  }

  const addLink = async () => {
    const taken = new Set(links.map((l) => l.alias))
    let n = links.length + 1
    while (taken.has(`link-${n}`)) n++
    try {
      const link = await createLink(demo.id, { name: `Link ${n}`, alias: `link-${n}` })
      setLinks((ls) => [...ls, link])
      setOpenLink(link.id)
    } catch (e) { fail(e) }
  }

  const duplicate = async (l: StudioLinkRecord) => {
    const taken = new Set(links.map((x) => x.alias))
    let alias = `${l.alias}-copy`
    for (let i = 2; taken.has(alias); i++) alias = `${l.alias}-copy-${i}`
    try {
      const copy = await createLink(demo.id, { name: `${l.name} copy`, alias, options: l.options })
      setLinks((ls) => [...ls, copy])
      setOpenLink(copy.id)
    } catch (e) { fail(e) }
  }

  const remove = async (l: StudioLinkRecord) => {
    try {
      await deleteLink(l.id)
      setLinks((ls) => ls.filter((x) => x.id !== l.id))
    } catch (e) { fail(e) }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] px-6 py-10">
        <Link href="/studio" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-3" />All demos
        </Link>

        <header className="mt-4 flex flex-wrap items-center gap-4">
          <DemoSwatch demo={demo} className="h-12 w-36" />
          <div className="min-w-0 flex-1">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={rename}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              aria-label="Demo name"
              className="h-auto border-transparent px-1 text-2xl font-semibold tracking-tight shadow-none hover:border-input"
            />
            <p className="px-1 text-xs text-muted-foreground">Based on {target.label}. Its links live at /d/{demo.id}/…</p>
          </div>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground">Delete {demo.name} and its {links.length} links? Their addresses stop working.</span>
              <Button variant="destructive" onClick={async () => { try { await deleteDemo(demo.id); router.push("/studio") } catch (e) { fail(e) } }}>Delete</Button>
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>Keep</Button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="size-3.5" />Delete demo</Button>
          )}
        </header>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        <section className="mt-8 rounded-xl border">
          <div className="flex flex-wrap items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-foreground">Theme</h2>
              <p className="text-xs text-muted-foreground">
                {ownTheme ? "Own colours or logo, used by every link below." : `${target.label} colours and logo, used by every link below.`}
              </p>
            </div>
            {/* Asks first: it discards the saved colours and logo of every link in the demo at once. */}
            {ownTheme && confirmReset && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-foreground">Drop this demo&apos;s colours and logo from all {links.length} links?</span>
                <Button
                  variant="destructive"
                  onClick={async () => { try { setDemo(await updateDemo(demo.id, { tokens: null, logo: null })); setConfirmReset(false) } catch (e) { fail(e) } }}
                >
                  Use {target.label}
                </Button>
                <Button variant="outline" onClick={() => setConfirmReset(false)}>Keep</Button>
              </div>
            )}
            {ownTheme && !confirmReset && (
              <Button variant="outline" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="size-3.5" />Back to {target.label}
              </Button>
            )}
            <Button variant={editingTheme ? "secondary" : "outline"} onClick={() => setEditingTheme((v) => !v)}>
              <Paintbrush className="size-3.5" />{editingTheme ? "Close editor" : "Edit theme"}
            </Button>
          </div>
          {editingTheme && (
            <div className="border-t">
              <ThemeGenerator
                key={demo.updatedAt}
                name={demo.id}
                preset={target.theme}
                tokens={demo.tokens}
                logo={demo.logo}
                onSave={async ({ tokens, logo }) => setDemo(await updateDemo(demo.id, { tokens, logo }))}
              />
            </div>
          )}
        </section>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Links</h2>
              <p className="text-xs text-muted-foreground">Each link plays the demo one way. Select one to change it.</p>
            </div>
            <Button variant="outline" onClick={addLink}><Plus className="size-3.5" />New link</Button>
          </div>
          {links.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No links yet.</p>
          ) : (
            <div className="mt-3 divide-y overflow-hidden rounded-xl border">
              {links.map((l) => (
                <LinkRow
                  key={l.id + l.updatedAt}
                  demo={demo}
                  link={l}
                  open={openLink === l.id}
                  onToggle={() => setOpenLink((o) => (o === l.id ? null : l.id))}
                  onSaved={(saved) => setLinks((ls) => ls.map((x) => (x.id === saved.id ? saved : x)))}
                  onDuplicate={() => duplicate(l)}
                  onDelete={() => remove(l)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
