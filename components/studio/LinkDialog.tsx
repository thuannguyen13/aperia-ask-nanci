"use client"

import { useState } from "react"
import {
  Alert, AlertDescription, Checkbox, Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, Input, RadioGroup, RadioGroupItem,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows, type DemoLayout } from "@/lib/ask-nanci/demo-link"
import { createLink, updateLink } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { DEFAULT_LINK_OPTIONS, REDIRECT_DAYS, cleanAliasInput, isValidAlias, linkPath, listPlaces, listSites, toAlias, type LinkOptions, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"
import { EditDialog } from "./EditDialog"

// One link's settings beside a live preview of them. The same form adds and edits a
// link, and nothing is saved before its button is pressed.

const WELCOME = "__welcome__"

export interface LinkDraft {
  name: string
  alias: string
  options: LinkOptions
}

export function LinkDialog({
  demo, link, start, onSaved, onClose,
}: {
  demo: StudioDemo
  /** The link to edit. Left out to add one. */
  link?: StudioLinkRecord
  /** What a new link starts from, such as a duplicate's settings. */
  start?: LinkDraft
  onSaved: (link: StudioLinkRecord) => void
  onClose: () => void
}) {
  const target = findDemoTarget(demo.target)
  const flows = listDemoFlows(target)
  const initial = link ?? { placedOn: "", ...(start ?? { name: "", alias: "", options: DEFAULT_LINK_OPTIONS }) }

  const [name, setName] = useState(initial.name)
  // A new link's alias follows its name until someone types one. A saved alias never does.
  const [typedAlias, setTypedAlias] = useState<string | null>(initial.alias || null)
  const [options, setOptions] = useState<LinkOptions>(initial.options)
  const [placedOn, setPlacedOn] = useState(initial.placedOn)
  const [checked, setChecked] = useState(false)

  const alias = typedAlias ?? toAlias(name)
  const set = (patch: Partial<LinkOptions>) => setOptions((o) => ({ ...o, ...patch }))
  const hasFlow = !!options.flow
  const autoplays = options.autoplay && hasFlow
  const optionsChanged = (Object.keys(options) as (keyof LinkOptions)[]).some((k) => options[k] !== initial.options[k])
  const dirty = name !== initial.name || alias !== initial.alias || placedOn !== initial.placedOn || optionsChanged
  const nameError = checked && !name.trim()
  const aliasError = checked && !isValidAlias(alias)
  const places = link ? listPlaces(link) : []
  const sites = link?.sightings.filter((s) => s.origin !== "direct") ?? []
  const preview = buildLinkDestination(demo, options)

  const save = async () => {
    setChecked(true)
    if (!name.trim() || !isValidAlias(alias)) return false
    const input = { name: name.trim(), alias, placedOn, options }
    onSaved(link ? await updateLink(link.id, input) : await createLink(demo.id, input))
  }

  return (
    <EditDialog
      title={link ? "Edit Link" : "Add Link"}
      action={link ? "Save Changes" : "Add Link"}
      dirty={dirty}
      onSave={save}
      onClose={onClose}
      className="sm:max-w-6xl"
    >
      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <FieldGroup className="gap-5">
          <Field data-invalid={nameError}>
            <FieldLabel htmlFor="link-name">Name</FieldLabel>
            <Input id="link-name" value={name} aria-invalid={nameError} onChange={(e) => setName(e.target.value)} />
            {nameError && <FieldError>Enter a name.</FieldError>}
          </Field>
          <Field data-invalid={aliasError}>
            <FieldLabel htmlFor="link-alias">Alias</FieldLabel>
            <Input id="link-alias" value={alias} aria-invalid={aliasError} onChange={(e) => setTypedAlias(cleanAliasInput(e.target.value))} className="font-mono" />
            {aliasError
              ? <FieldError>Enter the alias as lowercase letters, numbers and single hyphens.</FieldError>
              : <FieldDescription className="break-all">{linkPath(demo.id, alias)}</FieldDescription>}
          </Field>
          {link && alias !== link.alias && (
            <Alert>
              <AlertDescription>
                {linkPath(demo.id, link.alias)} redirects for {REDIRECT_DAYS} days, then stops working.{places.length ? ` Update it on ${places.join(", ")} before then.` : ""}
              </AlertDescription>
            </Alert>
          )}
          <Field>
            <FieldLabel id="link-layout">Layout</FieldLabel>
            <RadioGroup aria-labelledby="link-layout" value={options.layout} onValueChange={(v) => set({ layout: v as DemoLayout })} className="flex gap-5">
              {([["page", "Full Page"], ["widget", "Widget"]] as const).map(([value, label]) => (
                <Field key={value} orientation="horizontal" className="w-auto">
                  <RadioGroupItem id={`link-layout-${value}`} value={value} />
                  <FieldLabel htmlFor={`link-layout-${value}`} className="font-normal">{label}</FieldLabel>
                </Field>
              ))}
            </RadioGroup>
            {options.layout === "widget" && !target.widget && <FieldDescription>{target.label} has no widget, so this opens the full page.</FieldDescription>}
          </Field>
          <Field>
            <FieldLabel htmlFor="link-flow">Flow</FieldLabel>
            <Select
              value={options.flow ?? WELCOME}
              onValueChange={(v) => {
                const flow = v === WELCOME ? null : v
                // A flow picked from the welcome screen plays by itself. One that waited for
                // a click would look like a link that opens on the welcome screen.
                if (options.flow === null && flow !== null) set({ flow, autoplay: true })
                else if (flow === null && initial.options.flow === null) set({ flow, autoplay: initial.options.autoplay })
                else set({ flow })
              }}
            >
              <SelectTrigger id="link-flow" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent position="popper" className="max-h-80">
                <SelectItem value={WELCOME}>Welcome screen</SelectItem>
                {flows.map((f) => <SelectItem key={f.slug} value={f.slug!}>{f.num}. {f.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <FieldGroup className="gap-3">
            <Field orientation="horizontal">
              <Checkbox id="link-autoplay" checked={autoplays} disabled={!hasFlow} onCheckedChange={(v) => set({ autoplay: v === true })} />
              <FieldContent>
                <FieldLabel htmlFor="link-autoplay">Autoplay Flow</FieldLabel>
                {!hasFlow && <FieldDescription>To autoplay, first pick a flow.</FieldDescription>}
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="link-onboarding" checked={options.skipOnboarding || autoplays} disabled={autoplays} onCheckedChange={(v) => set({ skipOnboarding: v === true })} />
              <FieldContent>
                <FieldLabel htmlFor="link-onboarding">Skip Onboarding</FieldLabel>
                {autoplays && <FieldDescription>Autoplay always skips onboarding.</FieldDescription>}
              </FieldContent>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="link-branding" checked={options.partnerBranding} onCheckedChange={(v) => set({ partnerBranding: v === true })} />
              <FieldLabel htmlFor="link-branding">Partner Branding in Offers</FieldLabel>
            </Field>
          </FieldGroup>
          <Field>
            <FieldLabel htmlFor="link-placed">Shown On (Optional)</FieldLabel>
            <Input id="link-placed" value={placedOn} onChange={(e) => setPlacedOn(e.target.value)} placeholder="tib.com/products, Merchant Money card 2" />
          </Field>
          {sites.length > 0 && (
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-foreground">Opened From</h3>
              {sites.map((s) => (
                <p key={s.origin} className="text-xs text-foreground">
                  {listSites([s.origin])} <span className="text-muted-foreground">last {new Date(s.lastSeen).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })}</span>
                </p>
              ))}
            </div>
          )}
        </FieldGroup>

        <div className="h-[600px] min-w-0 overflow-hidden rounded-xl border bg-background lg:sticky lg:top-0 lg:h-[min(600px,calc(100dvh-12rem))]">
          <iframe
            key={preview}
            src={preview}
            title="Link preview"
            className={options.layout === "widget" && target.widget ? "mx-auto block h-full w-full max-w-[400px]" : "block h-full w-full"}
          />
        </div>
      </div>
    </EditDialog>
  )
}
