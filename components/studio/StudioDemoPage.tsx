"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Paintbrush, Plus, RotateCcw, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Button, Input,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows } from "@/lib/ask-nanci/demo-link"
import { createLink, deleteDemo, deleteLink, fetchDemo, updateDemo } from "@/lib/studio/client"
import type { StudioDemo, StudioLinkRecord } from "@/lib/studio/types"
import { DemoSwatch } from "./DemoSwatch"
import { hostOf, LinkSheet } from "./LinkSheet"
import { StudioRow } from "./StudioRow"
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
    await deleteLink(l.id)
    setOpenLink(null)
    setLinks((ls) => ls.filter((x) => x.id !== l.id))
  }

  // Going back to the built-in theme can be taken back, so it saves at once and
  // offers Undo instead of asking first.
  const resetTheme = async () => {
    const before = { tokens: demo.tokens, logo: demo.logo }
    try {
      setDemo(await updateDemo(demo.id, { tokens: null, logo: null }))
      toast(`${demo.name} uses the ${target.label} theme`, {
        action: { label: "Undo", onClick: () => updateDemo(demo.id, before).then(setDemo, fail) },
      })
    } catch (e) { fail(e) }
  }

  const flows = listDemoFlows(target)
  const describeLink = (l: StudioLinkRecord) => {
    const f = l.options.flow ? flows.find((x) => x.slug === l.options.flow) : null
    return [l.options.layout === "widget" ? "Widget" : "Full page", f ? `${f.num}. ${f.title}` : "Welcome screen"].join(", ")
  }
  const placesOf = (l: StudioLinkRecord) => [l.placedOn, ...l.sightings.map((s) => hostOf(s.origin))].filter(Boolean).join(", ") || "Not placed anywhere yet"
  const editing = links.find((l) => l.id === openLink)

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
          <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 className="size-3.5" />Delete demo</Button>
        </header>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        <section className="mt-8 rounded-xl border">
          <div className="flex flex-wrap items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-medium text-foreground">Theme</h2>
              <p className="text-xs text-muted-foreground">
                {ownTheme ? "Own colours or logo, used by every link below." : `${target.label} colours and logo, used by every link below.`}
              </p>
            </div>
            {ownTheme && (
              <Button variant="outline" onClick={resetTheme}>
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
              <h2 className="text-sm font-medium text-foreground">Links</h2>
              <p className="text-xs text-muted-foreground">Each link plays the demo one way. Select one to change it.</p>
            </div>
            <Button variant="outline" onClick={addLink}><Plus className="size-3.5" />New link</Button>
          </div>
          {links.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No links yet.</p>
          ) : (
            <div className="mt-3 divide-y overflow-hidden rounded-xl border">
              {links.map((l) => (
                <StudioRow
                  key={l.id}
                  title={l.name}
                  description={`/d/${demo.id}/${l.alias}, ${describeLink(l)}`}
                  meta={[placesOf(l)]}
                  onSelect={() => setOpenLink(l.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {editing && (
        <LinkSheet
          key={editing.id}
          demo={demo}
          link={editing}
          onClose={() => setOpenLink(null)}
          onSaved={(saved) => setLinks((ls) => ls.map((x) => (x.id === saved.id ? saved : x)))}
          onDuplicate={() => duplicate(editing)}
          onDelete={() => remove(editing)}
        />
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {demo.name}?</AlertDialogTitle>
            <AlertDialogDescription>Its {links.length} links stop working at once, wherever they are placed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={async () => { try { await deleteDemo(demo.id); router.push("/studio") } catch (e) { fail(e) } }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
