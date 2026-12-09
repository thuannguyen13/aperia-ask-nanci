"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy, ExternalLink, Save, Trash2 } from "lucide-react"
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "aperia-ds5"
import { Control, SegmentedGroup } from "@/components/charts/controls"
import {
  DEMO_BASES, DEMO_TARGETS, buildDemoQuery, buildDemoUrl, findDemoTarget, listDemoFlows,
  type DemoBaseId, type DemoLayout, type DemoLinkOptions,
} from "@/lib/ask-nanci/demo-link"
import { deleteStudioLink, saveStudioLink, type StudioLink, type StudioTheme } from "@/lib/ask-nanci/studio-store"

// Pick a brand and the demo options, watch the live preview, copy the link. A saved
// theme previews with its own colours and logo; its link still opens the built-in theme
// it is based on, because no other browser can see this one's saved themes.

const LAYOUTS = [
  { value: "page", label: "Full page" },
  { value: "widget", label: "Widget" },
] as const

const WELCOME = "__welcome__"

/** Paint a saved theme over the app inside the preview iframe. Same origin, so the parent can reach in. */
function paintPreview(frame: HTMLIFrameElement | null, theme: StudioTheme | null) {
  const doc = frame?.contentDocument
  if (!doc || !theme) return () => {}
  const apply = () => {
    for (const [k, v] of Object.entries(theme.tokens)) {
      if (!k.startsWith("gradient-")) doc.documentElement.style.setProperty(`--${k}`, v)
    }
    doc.documentElement.style.setProperty("--app-gradient", `linear-gradient(180deg, ${theme.tokens["gradient-start"]} 0%, ${theme.tokens["gradient-end"]} 200px)`)
    if (theme.logo) {
      doc.querySelectorAll<HTMLImageElement>('img[data-logo="frame"]').forEach((img) => {
        if (img.src === theme.logo) return
        img.removeAttribute("srcset")
        img.src = theme.logo!
      })
    }
  }
  apply()
  // The app re-renders its logo, so keep applying while the preview is open.
  const observer = new MutationObserver(apply)
  observer.observe(doc.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}

export function DemoLinkBuilder({
  initialTarget, savedThemes, links, onLinksChange,
}: {
  initialTarget: string
  savedThemes: StudioTheme[]
  links: StudioLink[]
  onLinksChange: () => void
}) {
  const [targetChoice, setTargetChoice] = useState(initialTarget)
  const [base, setBase] = useState<DemoBaseId>("production")
  const [layout, setLayout] = useState<DemoLayout>("page")
  const [flow, setFlow] = useState<string | null>(null)
  const [autoplay, setAutoplay] = useState(true)
  const [skipOnboarding, setSkipOnboarding] = useState(true)
  const [partnerBranding, setPartnerBranding] = useState(true)
  const [name, setName] = useState("")
  const [placedOn, setPlacedOn] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)

  const custom = targetChoice.startsWith("custom:") ? savedThemes.find((t) => `custom:${t.id}` === targetChoice) ?? null : null
  const target = custom
    ? DEMO_TARGETS.find((t) => t.theme === custom.basedOn) ?? findDemoTarget("placeholder")
    : findDemoTarget(targetChoice)
  const flows = listDemoFlows(target)
  // A flow from another scope cannot play here, so a brand change clears it.
  const validFlow = flow && flows.some((f) => f.slug === flow) ? flow : null

  const options: DemoLinkOptions = { target: target.id, layout, flow: validFlow, autoplay, skipOnboarding, partnerBranding }
  const baseDef = DEMO_BASES.find((b) => b.id === base)!
  const url = buildDemoUrl(baseDef.url, options)
  // The preview runs this deployment's own code, so it shows what the current branch does.
  const previewSrc = `/?${buildDemoQuery(options)}`

  const [painted, setPainted] = useState(0)
  useEffect(() => paintPreview(frameRef.current, custom), [custom, painted])

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(text)
    setTimeout(() => setCopied(null), 1500)
  }

  const save = () => {
    saveStudioLink({
      id: crypto.randomUUID(),
      name: name.trim() || `${target.label}${validFlow ? ` flow ${validFlow}` : ""}`,
      placedOn: placedOn.trim(),
      base,
      options,
      createdAt: new Date().toISOString(),
    })
    setName("")
    setPlacedOn("")
    onLinksChange()
  }

  const load = (l: StudioLink) => {
    setTargetChoice(l.options.target)
    setBase(l.base)
    setLayout(l.options.layout)
    setFlow(l.options.flow)
    setAutoplay(l.options.autoplay)
    setSkipOnboarding(l.options.skipOnboarding)
    setPartnerBranding(l.options.partnerBranding)
  }

  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <Control label="Brand">
          <Select value={targetChoice} onValueChange={setTargetChoice}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="start">
              {DEMO_TARGETS.map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
              {savedThemes.map((t) => <SelectItem key={t.id} value={`custom:${t.id}`}>{t.name} (saved)</SelectItem>)}
            </SelectContent>
          </Select>
        </Control>
        {custom && (
          <p className="-mt-3 text-[11px] leading-snug text-muted-foreground">
            The preview shows this theme. The link opens {target.label} until saved themes are shared.
          </p>
        )}

        <Control label="Layout">
          <SegmentedGroup options={LAYOUTS} value={layout} onChange={setLayout} />
        </Control>
        {layout === "widget" && !target.widget && (
          <p className="-mt-3 text-[11px] leading-snug text-muted-foreground">{target.label} has no widget mode yet, so the link opens the full page.</p>
        )}

        <Control label="Start on">
          <Select value={validFlow ?? WELCOME} onValueChange={(v) => setFlow(v === WELCOME ? null : v)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="start" className="max-h-80">
              <SelectItem value={WELCOME}>Welcome screen</SelectItem>
              {flows.map((f) => <SelectItem key={f.slug} value={f.slug!}>{f.num}. {f.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </Control>

        <div className="flex flex-col gap-3">
          <label className="flex items-center justify-between gap-3 text-xs text-foreground">
            Autoplay the flow
            <Switch checked={autoplay && !!validFlow} disabled={!validFlow} onCheckedChange={setAutoplay} />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-foreground">
            Skip onboarding
            <Switch checked={skipOnboarding || (autoplay && !!validFlow)} disabled={autoplay && !!validFlow} onCheckedChange={setSkipOnboarding} />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-foreground">
            Partner branding in offers
            <Switch checked={partnerBranding} onCheckedChange={setPartnerBranding} />
          </label>
        </div>

        <Control label="Site">
          <Select value={base} onValueChange={(v) => setBase(v as DemoBaseId)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent position="popper" align="start">
              {DEMO_BASES.map((b) => <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Control>
        <p className="-mt-3 text-[11px] leading-snug text-muted-foreground">{baseDef.note}</p>

        <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
          <code className="break-all font-mono text-[11px] text-foreground">{url}</code>
          <div className="flex gap-2">
            <Button onClick={() => copy(url)} className="bg-foreground text-background hover:bg-foreground/90">
              {copied === url ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied === url ? "Copied" : "Copy link"}
            </Button>
            <Button variant="outline" asChild>
              <a href={url} target="_blank" rel="noreferrer"><ExternalLink className="size-3.5" />Open</a>
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Link name, e.g. TIB cash flow" className="text-xs" />
          <Input value={placedOn} onChange={(e) => setPlacedOn(e.target.value)} placeholder="Placed on, e.g. tib.com/products" className="text-xs" />
          <Button variant="outline" onClick={save}><Save className="size-3.5" />Save link</Button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div className="overflow-hidden rounded-xl border">
          <iframe
            key={previewSrc}
            ref={frameRef}
            src={previewSrc}
            title="Demo preview"
            onLoad={() => setPainted((n) => n + 1)}
            className={layout === "widget" && target.widget ? "mx-auto block h-[640px] w-[420px]" : "block h-[640px] w-full"}
          />
        </div>

        <section>
          <h2 className="text-sm font-semibold text-foreground">Saved links</h2>
          {links.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">No saved links yet.</p>
          ) : (
            <div className="mt-2 divide-y rounded-lg border">
              {links.map((l) => {
                const linkUrl = buildDemoUrl(DEMO_BASES.find((b) => b.id === l.base)?.url ?? DEMO_BASES[0].url, l.options)
                return (
                  <div key={l.id} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-foreground">{l.name}</div>
                      <div className="truncate text-[11px] text-muted-foreground">{l.placedOn ? `On ${l.placedOn}` : "Not placed yet"}</div>
                      <code className="block truncate font-mono text-[10px] text-muted-foreground">{linkUrl}</code>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => load(l)}>Load</Button>
                    <Button variant="ghost" size="icon" aria-label={`Copy ${l.name}`} onClick={() => copy(linkUrl)}>
                      {copied === linkUrl ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${l.name}`} onClick={() => { deleteStudioLink(l.id); onLinksChange() }}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
