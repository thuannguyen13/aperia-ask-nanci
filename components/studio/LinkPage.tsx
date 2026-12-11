"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Check, Copy, CopyPlus, ExternalLink, Trash2 } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Button, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Switch, Tabs, TabsList, TabsTrigger,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows, type DemoLayout } from "@/lib/ask-nanci/demo-link"
import { createLink, deleteLink, fetchDemo, updateLink } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { editorPath, formatOrigin, isValidAlias, linkPath, toAlias, type LinkOptions, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"

// One link's own page: its settings beside a live preview, at /studio/<demo>/<alias>.
// Follows aperia-ds5 Patterns, Forms: switches save as they flip, the other fields save
// together with Save, and leaving with unsaved edits asks first.

const WELCOME = "__welcome__"

type Confirm = null | "alias" | "discard" | "delete"

export function LinkPage({ demoId, alias }: { demoId: string; alias: string }) {
  const [state, setState] = useState<{ demo: StudioDemo; links: StudioLinkRecord[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDemo(demoId).then(setState, (e: Error) => setError(e.message))
  }, [demoId])

  const link = state?.links.find((l) => l.alias === alias)
  if (!state || !link) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link href={`/studio/${demoId}`} className="text-xs text-muted-foreground hover:text-foreground">← Back to the demo</Link>
        <p className={`mt-6 text-sm ${error || state ? "text-destructive" : "text-muted-foreground"}`}>
          {error ?? (state ? `No link called ${alias} in this demo.` : "Loading the link")}
        </p>
      </div>
    )
  }
  return <LinkEditor key={link.id} demo={state.demo} link={link} links={state.links} onSaved={(saved) => setState((s) => s && { ...s, links: s.links.map((l) => (l.id === saved.id ? saved : l)) })} />
}

function LinkEditor({
  demo, link, links, onSaved,
}: {
  demo: StudioDemo
  link: StudioLinkRecord
  links: StudioLinkRecord[]
  onSaved: (link: StudioLinkRecord) => void
}) {
  const router = useRouter()
  const target = findDemoTarget(demo.target)
  const flows = listDemoFlows(target)

  const [name, setName] = useState(link.name)
  const [alias, setAlias] = useState(link.alias)
  const [layout, setLayout] = useState<DemoLayout>(link.options.layout)
  const [flow, setFlow] = useState<string | null>(link.options.flow)
  const [placedOn, setPlacedOn] = useState(link.placedOn)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [copied, setCopied] = useState(false)

  const aliasChanged = alias !== link.alias
  const dirty = name !== link.name || aliasChanged || placedOn !== link.placedOn || layout !== link.options.layout || flow !== link.options.flow
  const options: LinkOptions = { ...link.options, layout, flow }
  const hasFlow = !!flow
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e))

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const saved = await updateLink(link.id, { name, alias, placedOn, options: { layout, flow, autoplay: options.autoplay } })
      onSaved(saved)
      if (saved.alias !== link.alias) router.replace(editorPath(demo.id, saved.alias))
    } catch (e) {
      fail(e)
    } finally {
      setSaving(false)
      setConfirm(null)
    }
  }

  // A switch is a setting that flips, so it saves at once.
  const flip = async (key: "autoplay" | "skipOnboarding" | "partnerBranding", value: boolean) => {
    setError(null)
    try {
      onSaved(await updateLink(link.id, { options: { [key]: value } }))
    } catch (e) {
      fail(e)
    }
  }

  const chooseFlow = (v: string) => {
    const next = v === WELCOME ? null : v
    // A flow chosen from the welcome screen plays on its own; one that waited for a
    // click would read as a link that opens on the welcome screen.
    if (flow === null && next !== null && !link.options.autoplay) void flip("autoplay", true)
    setFlow(next)
  }

  const shortUrl = typeof window === "undefined" ? linkPath(demo.id, link.alias) : `${window.location.origin}${linkPath(demo.id, link.alias)}`
  const copy = async () => {
    await navigator.clipboard.writeText(shortUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const places = [link.placedOn, ...link.sightings.map((s) => formatOrigin(s.origin))].filter(Boolean)
  const demoPath = `/studio/${demo.id}`

  // A browser close or reload with unsaved edits gets the browser's own prompt.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const duplicate = async () => {
    const taken = new Set(links.map((x) => x.alias))
    let copyAlias = `${link.alias}-copy`
    for (let i = 2; taken.has(copyAlias); i++) copyAlias = `${link.alias}-copy-${i}`
    try {
      const copy = await createLink(demo.id, { name: `${link.name} copy`, alias: copyAlias, options: link.options })
      router.push(editorPath(demo.id, copy.alias))
    } catch (e) { fail(e) }
  }

  const remove = async () => {
    try {
      await deleteLink(link.id)
      router.push(demoPath)
    } catch (e) { fail(e) }
  }
  const preview = buildLinkDestination(demo, options)

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-6 py-10">
        <Button
          variant="link"
          className="h-auto self-start p-0 text-xs text-muted-foreground"
          onClick={() => (dirty ? setConfirm("discard") : router.push(demoPath))}
        >
          <ArrowLeft className="size-3" />{demo.name}
        </Button>

        <header className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-semibold text-foreground">{link.name}</h1>
            <p className="font-mono text-xs text-muted-foreground">{linkPath(demo.id, link.alias)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={copy}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy link"}</Button>
            <Button variant="outline" asChild>
              <a href={linkPath(demo.id, link.alias)} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5" />Open</a>
            </Button>
            <Button variant="outline" onClick={duplicate}><CopyPlus className="size-3.5" />Duplicate</Button>
            <Button variant="outline" onClick={() => setConfirm("delete")}><Trash2 className="size-3.5" />Delete</Button>
            <Button onClick={() => (aliasChanged ? setConfirm("alias") : save())} disabled={!dirty || saving || (aliasChanged && !isValidAlias(alias))}>
              {saving ? "Saving" : "Save"}
            </Button>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="link-name">Name</FieldLabel>
              <Input id="link-name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="link-alias">Alias</FieldLabel>
              <Input id="link-alias" value={alias} onChange={(e) => setAlias(toAlias(e.target.value) || e.target.value.toLowerCase())} className="font-mono" />
              <FieldDescription>
                {aliasChanged && !isValidAlias(alias) ? "Use lowercase letters, numbers and single hyphens." : `The link is /d/${demo.id}/${alias || "…"}`}
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Layout</FieldLabel>
              <Tabs value={layout} onValueChange={(v) => setLayout(v as DemoLayout)}>
                <TabsList>
                  <TabsTrigger value="page" className="px-3">Full page</TabsTrigger>
                  <TabsTrigger value="widget" className="px-3">Widget</TabsTrigger>
                </TabsList>
              </Tabs>
              {layout === "widget" && !target.widget && <FieldDescription>{target.label} has no widget mode yet, so this opens the full page.</FieldDescription>}
            </Field>
            <Field>
              <FieldLabel>Start on</FieldLabel>
              <Select value={flow ?? WELCOME} onValueChange={chooseFlow}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent position="popper" className="max-h-80">
                  <SelectItem value={WELCOME}>Welcome screen</SelectItem>
                  {flows.map((f) => <SelectItem key={f.slug} value={f.slug!}>{f.num}. {f.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="link-autoplay">Autoplay the flow</FieldLabel>
                <FieldDescription>{hasFlow ? "Plays the flow without a click." : "Pick a flow to turn this on."}</FieldDescription>
              </FieldContent>
              <Switch id="link-autoplay" checked={link.options.autoplay && hasFlow} disabled={!hasFlow} onCheckedChange={(v) => flip("autoplay", v)} />
            </Field>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="link-onboarding">Skip onboarding</FieldLabel>
                {link.options.autoplay && hasFlow && <FieldDescription>Autoplay skips it already.</FieldDescription>}
              </FieldContent>
              <Switch
                id="link-onboarding"
                checked={link.options.skipOnboarding || (link.options.autoplay && hasFlow)}
                disabled={link.options.autoplay && hasFlow}
                onCheckedChange={(v) => flip("skipOnboarding", v)}
              />
            </Field>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="link-branding">Partner branding in offers</FieldLabel>
              </FieldContent>
              <Switch id="link-branding" checked={link.options.partnerBranding} onCheckedChange={(v) => flip("partnerBranding", v)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="link-placed">Where this link is shown (optional)</FieldLabel>
              <Input id="link-placed" value={placedOn} onChange={(e) => setPlacedOn(e.target.value)} placeholder="tib.com/products, Merchant Money card 2" />
              <FieldDescription>Name the page and card, so you can find the link when it needs a change.</FieldDescription>
            </Field>
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-foreground">Opened from</h3>
              <p className="text-xs text-muted-foreground">Sites where people opened this link. Recorded on its own.</p>
              {link.sightings.length === 0 ? (
                <p className="text-xs text-foreground">—</p>
              ) : (
                link.sightings.map((s) => (
                  <p key={s.origin} className="text-xs text-foreground">
                    {formatOrigin(s.origin)} <span className="text-muted-foreground">last {new Date(s.lastSeen).toLocaleDateString()}</span>
                  </p>
                ))
              )}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </FieldGroup>

          <div className="h-[600px] min-w-0 overflow-hidden rounded-xl border bg-background lg:sticky lg:top-6">
            <iframe
              key={preview}
              src={preview}
              title={`Preview of ${link.name}`}
              className={layout === "widget" && target.widget ? "mx-auto block h-full w-[400px]" : "block h-full w-full"}
            />
          </div>
        </div>

      </div>

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          {confirm === "alias" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Change the alias to {alias}?</AlertDialogTitle>
                <AlertDialogDescription>
                  The old address keeps redirecting for 30 days, then stops working.{places.length ? ` Update it on ${places.join(", ")} before then.` : ""}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep {link.alias}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={save}>Change alias</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
          {confirm === "discard" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
                <AlertDialogDescription>The name, alias, layout, flow or placement you changed is not saved yet.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep editing</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => router.push(demoPath)}>Discard</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
          {confirm === "delete" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {link.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  /d/{demo.id}/{link.alias} stops working at once.{places.length ? ` It is placed on ${places.join(", ")}.` : ""}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={remove}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
