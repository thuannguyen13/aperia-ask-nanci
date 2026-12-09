"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight, Plus, Search } from "lucide-react"
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "aperia-ds5"
import { DEMO_TARGETS, findDemoTarget } from "@/lib/ask-nanci/demo-link"
import { createDemo, fetchDemos } from "@/lib/studio/client"
import type { StudioDemo } from "@/lib/studio/types"
import { DemoSwatch } from "./DemoSwatch"

// The studio's first page: one row per demo. Select a row to open its page.

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

const hostOf = (origin: string) => (origin === "direct" ? "direct" : origin.replace(/^https?:\/\//, ""))

function NewDemoDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [target, setTarget] = useState("placeholder")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const demo = await createDemo(name, target)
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
            <DialogDescription>Name the brand or prospect, and pick the built-in brand it starts from. Change its colours and logo on the next page.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="demo-name" className="text-xs">Name</Label>
            <Input id="demo-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Acme Bank" autoFocus required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Starts from</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent position="popper">
                {DEMO_TARGETS.map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">This also sets which flows the demo can play. ABC Carrier and Resy have their own flows.</p>
          </div>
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

  useEffect(() => {
    fetchDemos().then(setDemos, (e: Error) => setError(e.message))
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!demos || !q) return demos
    return demos.filter((d) => d.name.toLowerCase().includes(q) || d.id.includes(q) || d.sites.some((s) => s.toLowerCase().includes(q)))
  }, [demos, query])

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">Demo Studio</h1>
            <p className="mt-2 text-sm text-muted-foreground">Each demo is a brand with its own theme and links.</p>
          </div>
          <Button onClick={() => setCreating(true)}><Plus className="size-3.5" />New demo</Button>
        </header>

        <div className="relative mt-8">
          <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or by a site it is shown on" className="pl-8" />
        </div>

        {error && <p className="mt-6 text-sm text-destructive">{error}</p>}
        {!error && !shown && <p className="mt-6 text-sm text-muted-foreground">Loading demos</p>}
        {shown && shown.length === 0 && <p className="mt-6 text-sm text-muted-foreground">No demo matches that search.</p>}

        {shown && shown.length > 0 && (
          <div className="mt-4 divide-y rounded-xl border">
            {shown.map((d) => (
              <Link key={d.id} href={`/studio/${d.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50">
                <DemoSwatch demo={d} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-foreground">{d.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    /d/{d.id}{findDemoTarget(d.target).label !== d.name ? `, based on ${findDemoTarget(d.target).label}` : ""}{d.tokens || d.logo ? ", own theme" : ""}
                  </div>
                </div>
                <div className="hidden w-24 text-xs text-muted-foreground sm:block">{d.linkCount} {d.linkCount === 1 ? "link" : "links"}</div>
                <div className="hidden w-48 truncate text-xs text-muted-foreground md:block" title={d.sites.join(", ")}>
                  {d.sites.length ? d.sites.map(hostOf).join(", ") : "Not seen anywhere yet"}
                </div>
                <div className="hidden w-24 text-right text-xs text-muted-foreground sm:block">{formatDate(d.updatedAt)}</div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </div>
      <NewDemoDialog open={creating} onOpenChange={setCreating} />
    </div>
  )
}
