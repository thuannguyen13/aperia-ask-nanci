"use client"

import { useState } from "react"
import { Check, ChevronDown, Copy, CopyPlus, ExternalLink, Trash2 } from "lucide-react"
import { Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "aperia-ds5"
import { Control, SegmentedGroup } from "@/components/charts/controls"
import { findDemoTarget, listDemoFlows, type DemoLayout } from "@/lib/ask-nanci/demo-link"
import { updateLink } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { isValidAlias, linkPath, toAlias, type LinkOptions, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"

// One link on a demo's page. Collapsed, it is a row; selected, it opens into the
// link's settings beside a live preview of what the link plays.

const LAYOUTS = [
  { value: "page", label: "Full page" },
  { value: "widget", label: "Widget" },
] as const

const WELCOME = "__welcome__"

const hostOf = (origin: string) => (origin === "direct" ? "direct" : origin.replace(/^https?:\/\//, ""))

export function LinkRow({
  demo, link, open, onToggle, onSaved, onDuplicate, onDelete,
}: {
  demo: StudioDemo
  link: StudioLinkRecord
  open: boolean
  onToggle: () => void
  onSaved: (link: StudioLinkRecord) => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const target = findDemoTarget(demo.target)
  const flows = listDemoFlows(target)
  const flowLabel = (slug: string | null) => {
    const f = slug ? flows.find((x) => x.slug === slug) : null
    return f ? `${f.num}. ${f.title}` : "Welcome screen"
  }

  const [name, setName] = useState(link.name)
  const [alias, setAlias] = useState(link.alias)
  const [options, setOptions] = useState<LinkOptions>(link.options)
  const [placedOn, setPlacedOn] = useState(link.placedOn)
  const [state, setState] = useState<"idle" | "saving" | "saved" | "confirm-alias" | "confirm-delete">("idle")
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const set = <K extends keyof LinkOptions>(k: K, v: LinkOptions[K]) => setOptions((o) => ({ ...o, [k]: v }))
  const aliasChanged = alias !== link.alias
  const dirty = name !== link.name || aliasChanged || placedOn !== link.placedOn || JSON.stringify(options) !== JSON.stringify(link.options)
  const shortUrl = typeof window === "undefined" ? linkPath(demo.id, link.alias) : `${window.location.origin}${linkPath(demo.id, link.alias)}`
  const hasFlow = !!options.flow

  const save = async () => {
    if (aliasChanged && state !== "confirm-alias") {
      setState("confirm-alias")
      return
    }
    setState("saving")
    setError(null)
    try {
      const saved = await updateLink(link.id, { name, alias, options, placedOn })
      onSaved(saved)
      setState("saved")
      setTimeout(() => setState("idle"), 1500)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setState("idle")
    }
  }

  const copy = async () => {
    await navigator.clipboard.writeText(shortUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className={open ? "bg-muted/30" : undefined}>
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-foreground">{link.name}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{linkPath(demo.id, link.alias)}</div>
        </div>
        <div className="hidden w-48 truncate text-xs text-muted-foreground md:block">{flowLabel(link.options.flow)}</div>
        <div className="hidden w-20 text-xs text-muted-foreground sm:block">{link.options.layout === "widget" ? "Widget" : "Full page"}</div>
        <div className="hidden w-44 truncate text-xs text-muted-foreground lg:block" title={link.sightings.map((s) => s.origin).join(", ")}>
          {link.placedOn || (link.sightings.length ? link.sightings.map((s) => hostOf(s.origin)).join(", ") : "Not placed yet")}
        </div>
        <ChevronDown className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="grid gap-6 border-t px-4 py-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Alias</Label>
              <div className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
                /d/{demo.id}/
                <Input value={alias} onChange={(e) => setAlias(toAlias(e.target.value) || e.target.value.toLowerCase())} className="h-7 font-mono text-xs" />
              </div>
              {aliasChanged && !isValidAlias(alias) && <p className="text-[11px] text-destructive">Use lowercase letters, numbers and single hyphens.</p>}
            </div>

            <Control label="Layout">
              <SegmentedGroup options={LAYOUTS} value={options.layout} onChange={(v) => set("layout", v as DemoLayout)} />
            </Control>
            {options.layout === "widget" && !target.widget && (
              <p className="-mt-2 text-[11px] text-muted-foreground">{target.label} has no widget mode yet, so this opens the full page.</p>
            )}

            <Control label="Start on">
              <Select
                value={options.flow ?? WELCOME}
                // Choosing a flow from the welcome screen turns autoplay on: a flow that
                // waits for a click reads as a link that opens on the welcome screen.
                onValueChange={(v) => setOptions((o) => ({ ...o, flow: v === WELCOME ? null : v, autoplay: o.flow === null && v !== WELCOME ? true : o.autoplay }))}
              >
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" className="max-h-80">
                  <SelectItem value={WELCOME}>Welcome screen</SelectItem>
                  {flows.map((f) => <SelectItem key={f.slug} value={f.slug!}>{f.num}. {f.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Control>

            <div className="flex flex-col gap-3">
              <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                Autoplay the flow
                <Switch checked={options.autoplay && hasFlow} disabled={!hasFlow} onCheckedChange={(v) => set("autoplay", v)} />
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                Skip onboarding
                <Switch checked={options.skipOnboarding || (options.autoplay && hasFlow)} disabled={options.autoplay && hasFlow} onCheckedChange={(v) => set("skipOnboarding", v)} />
              </label>
              <label className="flex items-center justify-between gap-3 text-xs text-foreground">
                Partner branding in offers
                <Switch checked={options.partnerBranding} onCheckedChange={(v) => set("partnerBranding", v)} />
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Placed on</Label>
              <Input value={placedOn} onChange={(e) => setPlacedOn(e.target.value)} placeholder="tib.com/products, Merchant Money card 2" className="text-xs" />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Seen on</span>
              {link.sightings.length === 0 ? (
                <span className="text-xs text-muted-foreground">Nobody has opened this link from another site yet.</span>
              ) : (
                link.sightings.map((s) => (
                  <span key={s.origin} className="text-xs text-foreground">
                    {hostOf(s.origin)} <span className="text-muted-foreground">last {new Date(s.lastSeen).toLocaleDateString()}</span>
                  </span>
                ))
              )}
            </div>

            {state === "confirm-alias" && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-foreground">
                The old address keeps redirecting for 30 days, then stops working.
                {link.placedOn || link.sightings.length ? ` Update it on ${[link.placedOn, ...link.sightings.map((s) => hostOf(s.origin))].filter(Boolean).join(", ")} before then.` : ""}
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={save}>Change alias and save</Button>
                  <Button size="sm" variant="outline" onClick={() => { setAlias(link.alias); setState("idle") }}>Keep {link.alias}</Button>
                </div>
              </div>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}

            <div className="flex flex-wrap gap-2">
              <Button onClick={save} disabled={!dirty || state === "saving" || state === "confirm-alias" || (aliasChanged && !isValidAlias(alias))}>
                {state === "saved" ? <Check className="size-3.5" /> : null}
                {state === "saving" ? "Saving" : state === "saved" ? "Saved" : "Save"}
              </Button>
              <Button variant="outline" onClick={copy}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy link"}</Button>
              <Button variant="outline" size="icon" asChild aria-label="Open link">
                <a href={linkPath(demo.id, link.alias)} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5" /></a>
              </Button>
              <Button variant="outline" size="icon" onClick={onDuplicate} aria-label="Duplicate link"><CopyPlus className="size-3.5" /></Button>
              {state === "confirm-delete" ? (
                <Button variant="destructive" onClick={onDelete}>Delete for good</Button>
              ) : (
                <Button variant="outline" size="icon" onClick={() => setState("confirm-delete")} aria-label="Delete link"><Trash2 className="size-3.5" /></Button>
              )}
            </div>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border bg-background">
            <iframe
              key={buildLinkDestination(demo, options)}
              src={buildLinkDestination(demo, options)}
              title={`Preview of ${link.name}`}
              className={options.layout === "widget" && target.widget ? "mx-auto block h-[600px] w-[400px]" : "block h-[600px] w-full"}
            />
          </div>
        </div>
      )}
    </div>
  )
}
