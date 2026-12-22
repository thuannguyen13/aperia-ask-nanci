"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldDescription, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import { createDemo, fetchDemo, fetchDemos, updateDemo } from "@/lib/studio/client"
import { listPlaces, listSites, type StudioDemo } from "@/lib/studio/types"
import { DeleteDemoDialog } from "./DeleteDemoDialog"
import { DemoDialog } from "./DemoDialog"
import { DemoTable } from "./DemoTable"

// The studio's first page: one row per demo. Select a row to open its page, or edit and delete the demo from the row.

/** The white-label demo, which a new demo copies until someone picks another. */
const BLANK_DEMO = "placeholder"

function NewDemoDialog({ demos, open, onOpenChange }: { demos: StudioDemo[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [picked, setPicked] = useState<string | null>(null)
  const from = picked ?? (demos.find((d) => d.id === BLANK_DEMO) ?? demos[0])?.id ?? BLANK_DEMO
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const demo = await createDemo(name, from)
      router.push(`/studio/${demo.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>New demo</DialogTitle>
            <DialogDescription>Name the brand or prospect. Change its colors and logo on the next page.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="demo-name">Name</FieldLabel>
            <Input id="demo-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Bank" autoFocus required />
          </Field>
          <Field>
            <FieldLabel htmlFor="demo-from">Copy From</FieldLabel>
            <Select value={from} onValueChange={setPicked}>
              <SelectTrigger id="demo-from" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                {[...demos].sort((a, b) => a.name.localeCompare(b.name)).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <FieldDescription>The new demo gets a copy of its theme and plays the same flows. Links are not copied.</FieldDescription>
          </Field>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Creating" : "Create demo"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function StudioIndex() {
  const [demos, setDemos] = useState<StudioDemo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<{ demo: StudioDemo; places: string[] } | null>(null)
  const [deleting, setDeleting] = useState<StudioDemo | null>(null)

  useEffect(() => {
    fetchDemos().then(setDemos, (e: Error) => setError(e.message))
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!demos || !q) return demos
    return demos.filter((d) => d.name.toLowerCase().includes(q) || d.id.includes(q) || listSites(d.sites).some((s) => s.toLowerCase().includes(q)))
  }, [demos, query])

  const edit = (demo: StudioDemo) => {
    setEditing({ demo, places: listSites(demo.sites) })
    // The list has no "placed on" notes, which the dialog names when the URL changes.
    fetchDemo(demo.id).then(
      ({ links }) => setEditing((now) => (now?.demo.id === demo.id ? { ...now, places: [...new Set(links.flatMap(listPlaces))] } : now)),
      () => {},
    )
  }

  const saveDetails = async (id: string, patch: { name: string; id: string }) => {
    const saved = await updateDemo(id, patch)
    // First, as the server lists the last edited demo first.
    setDemos((all) => [saved, ...(all ?? []).filter((d) => d.id !== id)])
    toast.success("Demo updated.")
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-foreground">Demo Studio</h1>
            <p className="mt-2 text-sm text-muted-foreground">Each demo is a brand with its own theme and links.</p>
          </div>
          <Button disabled={!demos} onClick={() => setCreating(true)}><Plus className="size-3.5" />New demo</Button>
        </header>

        <div className="relative mt-8">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or by a site it is shown on" className="pl-8" />
        </div>

        {error && <p className="mt-6 text-sm text-destructive">{error}</p>}
        {!error && !shown && <p className="mt-6 text-sm text-muted-foreground">Loading demos</p>}
        {shown && shown.length === 0 && <p className="mt-6 text-sm text-muted-foreground">No demo matches that search.</p>}

        {shown && shown.length > 0 && (
          <div className="mt-4"><DemoTable demos={shown} onEdit={edit} onDelete={setDeleting} /></div>
        )}
      </div>
      {editing && <DemoDialog demo={editing.demo} places={editing.places} onSave={(patch) => saveDetails(editing.demo.id, patch)} onClose={() => setEditing(null)} />}
      {deleting && (
        <DeleteDemoDialog
          demo={deleting}
          linkCount={deleting.linkCount}
          onDeleted={() => setDemos((all) => (all ?? []).filter((d) => d.id !== deleting.id))}
          onClose={() => setDeleting(null)}
        />
      )}
      <NewDemoDialog demos={demos ?? []} open={creating} onOpenChange={setCreating} />
    </div>
  )
}
