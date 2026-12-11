"use client"

import { useState } from "react"
import { Check, Copy, CopyPlus, ExternalLink, Trash2 } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Button, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Switch, Tabs, TabsList, TabsTrigger,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows, type DemoLayout } from "@/lib/ask-nanci/demo-link"
import { updateLink } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { isValidAlias, linkPath, toAlias, type LinkOptions, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"

// One link's settings in a sheet, beside a live preview. Follows aperia-ds5 Patterns,
// Forms in Sheets; DS 0.1.6 has no SheetForm, so the discard prompt is built here.
// Switches save as they flip. The other fields save together with Save.

const WELCOME = "__welcome__"

export const hostOf = (origin: string) => (origin === "direct" ? "direct" : origin.replace(/^https?:\/\//, ""))

type Confirm = null | "alias" | "discard" | "delete"

export function LinkSheet({
  demo, link, onClose, onSaved, onDuplicate, onDelete,
}: {
  demo: StudioDemo
  link: StudioLinkRecord
  onClose: () => void
  onSaved: (link: StudioLinkRecord) => void
  onDuplicate: () => void
  onDelete: () => Promise<void>
}) {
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

  const places = [link.placedOn, ...link.sightings.map((s) => hostOf(s.origin))].filter(Boolean)
  const preview = buildLinkDestination(demo, options)

  return (
    <Sheet open onOpenChange={(open) => !open && (dirty ? setConfirm("discard") : onClose())}>
      <SheetContent side="right" className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-6xl">
        <SheetHeader className="border-b">
          <SheetTitle>{link.name}</SheetTitle>
          <SheetDescription className="font-mono">{linkPath(demo.id, link.alias)}</SheetDescription>
        </SheetHeader>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 lg:grid-cols-[320px_minmax(0,1fr)]">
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
              <FieldLabel htmlFor="link-placed">Placed on</FieldLabel>
              <Input id="link-placed" value={placedOn} onChange={(e) => setPlacedOn(e.target.value)} placeholder="tib.com/products, Merchant Money card 2" />
            </Field>
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-foreground">Seen on</h3>
              {link.sightings.length === 0 ? (
                <p className="text-xs text-muted-foreground">Nobody has opened this link from another site yet.</p>
              ) : (
                link.sightings.map((s) => (
                  <p key={s.origin} className="text-xs text-foreground">
                    {hostOf(s.origin)} <span className="text-muted-foreground">last {new Date(s.lastSeen).toLocaleDateString()}</span>
                  </p>
                ))
              )}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </FieldGroup>

          <div className="min-h-[600px] min-w-0 overflow-hidden rounded-xl border bg-background">
            <iframe
              key={preview}
              src={preview}
              title={`Preview of ${link.name}`}
              className={layout === "widget" && target.widget ? "mx-auto block h-[600px] w-[400px]" : "block h-full min-h-[600px] w-full"}
            />
          </div>
        </div>

        <SheetFooter className="flex-row flex-wrap border-t">
          <Button onClick={() => (aliasChanged ? setConfirm("alias") : save())} disabled={!dirty || saving || (aliasChanged && !isValidAlias(alias))}>
            {saving ? "Saving" : "Save"}
          </Button>
          <Button variant="outline" onClick={copy}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy link"}</Button>
          <Button variant="outline" asChild>
            <a href={linkPath(demo.id, link.alias)} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5" />Open</a>
          </Button>
          <Button variant="outline" onClick={onDuplicate}><CopyPlus className="size-3.5" />Duplicate</Button>
          <Button variant="outline" className="sm:ml-auto" onClick={() => setConfirm("delete")}><Trash2 className="size-3.5" />Delete</Button>
        </SheetFooter>
      </SheetContent>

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
                <AlertDialogAction variant="destructive" onClick={onClose}>Discard</AlertDialogAction>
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
                <AlertDialogAction variant="destructive" onClick={() => onDelete().catch(fail)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  )
}
