"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Paintbrush, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Button, Field, FieldDescription, FieldGroup, FieldLabel, Input,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows } from "@/lib/ask-nanci/demo-link"
import { createLink, deleteDemo, fetchDemo, updateDemo } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { DEFAULT_LINK_OPTIONS, REDIRECT_DAYS, cleanAliasInput, editorPath, formatOrigin, isValidAlias, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"
import { StudioRow } from "./StudioRow"
import { ThemeGenerator } from "./ThemeGenerator"

// A demo's own page: its name and URL beside its theme, then its links. Every link
// shares the theme and the URL, so an edit to either reaches all of them. The name and
// URL save together with Save, the theme saves in its editor, and leaving with unsaved
// edits to any of them asks first.

type Confirm = null | { kind: "url" } | { kind: "delete" } | { kind: "discard"; leave: () => void }

export function StudioDemoPage({ id }: { id: string }) {
  const router = useRouter()
  const [demo, setDemo] = useState<StudioDemo | null>(null)
  const [links, setLinks] = useState<StudioLinkRecord[]>([])
  const [error, setError] = useState<string | null>(null)
  const [editingTheme, setEditingTheme] = useState(false)
  const [name, setName] = useState("")
  const [url, setUrl] = useState("")
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>(null)
  // Bumped when the saved theme changes, to reload the preview and the editor. A saved
  // name must not: that would drop the colours being edited.
  const [themeVersion, setThemeVersion] = useState(0)
  const [themeUnsaved, setThemeUnsaved] = useState(false)

  useEffect(() => {
    fetchDemo(id).then(
      (r) => { setDemo(r.demo); setLinks(r.links); setName(r.demo.name); setUrl(r.demo.id) },
      (e: Error) => setError(e.message),
    )
  }, [id])

  const dirty = !!demo && (name.trim() !== demo.name || url !== demo.id)

  const unsaved = dirty || themeUnsaved

  // A browser close or reload with unsaved edits gets the browser's own prompt.
  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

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

  const urlChanged = url !== demo.id
  const canSave = dirty && !saving && !!name.trim() && isValidAlias(url)

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const saved = await updateDemo(demo.id, { name: name.trim(), id: url })
      setDemo(saved)
      setName(saved.name)
      if (saved.id !== demo.id) {
        // An Undo still on screen would write to the old address.
        toast.dismiss()
        router.replace(`/studio/${saved.id}`)
      }
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
      setConfirm(null)
    }
  }

  // A new URL opens the page again, which closes the editor.
  const requestSave = () => {
    if (!urlChanged) return void save()
    if (themeUnsaved) return setError("Save or reset the theme before you change the URL.")
    setError(null)
    setConfirm({ kind: "url" })
  }

  const leaveTo = (leave: () => void) => (unsaved ? setConfirm({ kind: "discard", leave }) : leave())

  const applyTheme = (saved: StudioDemo) => {
    setDemo(saved)
    setThemeVersion((v) => v + 1)
  }

  const addLink = async () => {
    const taken = new Set(links.map((l) => l.alias))
    let n = links.length + 1
    while (taken.has(`link-${n}`)) n++
    try {
      const link = await createLink(demo.id, { name: `Link ${n}`, alias: `link-${n}` })
      router.push(editorPath(demo.id, link.alias))
    } catch (e) { fail(e) }
  }

  // Going back to the built-in theme can be taken back, so it saves at once and
  // offers Undo instead of asking first.
  const resetTheme = async () => {
    const before = { tokens: demo.tokens, logo: demo.logo }
    try {
      applyTheme(await updateDemo(demo.id, { tokens: null, logo: null }))
      toast(`${demo.name} uses the ${target.label} theme`, {
        action: { label: "Undo", onClick: () => updateDemo(demo.id, before).then(applyTheme, fail) },
      })
    } catch (e) { fail(e) }
  }

  const flows = listDemoFlows(target)
  const describeLink = (l: StudioLinkRecord) => {
    const f = l.options.flow ? flows.find((x) => x.slug === l.options.flow) : null
    return [l.options.layout === "widget" ? "Widget" : "Full page", f ? `${f.num}. ${f.title}` : "Welcome screen"].join(", ")
  }
  // The team's own note wins; the recorded sites fill in when nobody wrote one.
  const placesOf = (l: StudioLinkRecord) =>
    l.placedOn || (l.sightings.length ? `Opened from ${l.sightings.map((s) => formatOrigin(s.origin)).join(", ")}` : "—")

  // Where the links are known to be shown, for the warning before the URL changes.
  // "Direct" is not a place anyone can update.
  const places = [...new Set(links.flatMap((l) => [l.placedOn, ...l.sightings.filter((s) => s.origin !== "direct").map((s) => formatOrigin(s.origin))]).filter(Boolean))]
  const preview = buildLinkDestination(demo, { ...DEFAULT_LINK_OPTIONS, autoplay: false })

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] px-6 py-10">
        <Button variant="link" className="h-auto p-0 text-xs text-muted-foreground" onClick={() => leaveTo(() => router.push("/studio"))}>
          <ArrowLeft className="size-3" />All demos
        </Button>

        <header className="mt-4 flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-semibold text-foreground">{demo.name}</h1>
            <p className="text-xs text-muted-foreground">Based on {target.label}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setConfirm({ kind: "delete" })}><Trash2 className="size-3.5" />Delete demo</Button>
            <Button onClick={requestSave} disabled={!canSave}>{saving ? "Saving" : "Save"}</Button>
          </div>
        </header>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        <div className={`mt-8 grid gap-5 ${editingTheme ? "" : "lg:grid-cols-[320px_minmax(0,1fr)]"}`}>
          <FieldGroup className={`gap-5 ${editingTheme ? "max-w-[320px]" : ""}`}>
            <Field>
              <FieldLabel htmlFor="demo-name">Name</FieldLabel>
              <Input id="demo-name" disabled={saving} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="demo-url">URL</FieldLabel>
              <Input id="demo-url" disabled={saving} value={url} onChange={(e) => setUrl(cleanAliasInput(e.target.value))} className="font-mono" />
              <FieldDescription>
                {isValidAlias(url) ? `Every link starts with /d/${url}/` : "Use lowercase letters, numbers and single hyphens."}
              </FieldDescription>
            </Field>
          </FieldGroup>

          <section className="min-w-0 rounded-xl border">
            <div className="flex flex-wrap items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-medium text-foreground">Theme</h2>
                <p className="text-xs text-muted-foreground">
                  {ownTheme ? "Own colours or logo, used by every link." : `${target.label} colours and logo, used by every link.`}
                </p>
              </div>
              <Button variant={editingTheme ? "secondary" : "outline"} onClick={() => (themeUnsaved ? setConfirm({ kind: "discard", leave: () => setEditingTheme(false) }) : setEditingTheme((v) => !v))}>
                <Paintbrush className="size-3.5" />{editingTheme ? "Close editor" : "Edit theme"}
              </Button>
            </div>
            {editingTheme ? (
              <div className="border-t">
                <ThemeGenerator
                  key={themeVersion}
                  name={demo.id}
                  preset={target.theme}
                  tokens={demo.tokens}
                  logo={demo.logo}
                  onSave={async ({ tokens, logo }) => applyTheme(await updateDemo(demo.id, { tokens, logo }))}
                  backToBuiltIn={ownTheme ? { label: target.label, onClick: resetTheme } : undefined}
                  onUnsavedChange={setThemeUnsaved}
                />
              </div>
            ) : (
              <div className="h-[480px] overflow-hidden rounded-b-xl border-t">
                <iframe key={`${preview} ${themeVersion}`} src={preview} title={`Preview of ${demo.name}`} className="block h-full w-full" />
              </div>
            )}
          </section>
        </div>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-foreground">Links</h2>
              <p className="text-xs text-muted-foreground">Each link plays the demo one way. Select one to change it.</p>
            </div>
            <Button variant="outline" onClick={() => leaveTo(addLink)}><Plus className="size-3.5" />New link</Button>
          </div>
          {links.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No links yet.</p>
          ) : (
            <div
              className="mt-3 divide-y overflow-hidden rounded-xl border"
              // Rows are plain links, so an unsaved edit is caught here. A click that opens
              // a new tab leaves this page as it is.
              onClickCapture={(e) => {
                const href = (e.target as Element).closest("a")?.getAttribute("href")
                if (!unsaved || !href || e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                leaveTo(() => router.push(href))
              }}
            >
              {links.map((l) => (
                <StudioRow
                  key={l.id}
                  title={l.name}
                  description={`/d/${demo.id}/${l.alias}, ${describeLink(l)}`}
                  meta={[placesOf(l)]}
                  href={editorPath(demo.id, l.alias)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          {confirm?.kind === "url" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Change the URL to /d/{url}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Links under /d/{demo.id} keep redirecting for {REDIRECT_DAYS} days, then stop working.{places.length ? ` Update them on ${places.join(", ")} before then.` : ""}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep {demo.id}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={save}>Change URL</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
          {confirm?.kind === "discard" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
                <AlertDialogDescription>The name, URL or theme you changed is not saved yet.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep editing</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={confirm.leave}>Discard</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
          {confirm?.kind === "delete" && (
            <>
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
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
