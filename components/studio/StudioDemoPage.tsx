"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Ellipsis, Link2, Paintbrush, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Tabs, TabsContent, TabsList, TabsTrigger,
} from "aperia-ds5"
import { findDemoTarget } from "@/lib/ask-nanci/demo-link"
import { deleteDemo, deleteLink, fetchDemo, updateDemo } from "@/lib/studio/client"
import { buildLinkDestination } from "@/lib/studio/short-link"
import { DEFAULT_LINK_OPTIONS, demoPath, listPlaces, type DemoTab, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"
import { ConfirmDelete } from "./ConfirmDelete"
import { DemoDialog } from "./DemoDialog"
import { DemoSwatch } from "./DemoSwatch"
import { DownloadImageButton } from "./DownloadImageButton"
import { LinkActivitySheet } from "./LinkActivitySheet"
import { LinkDialog, type LinkDraft } from "./LinkDialog"
import { LinkTable } from "./LinkTable"
import { ThemeGenerator } from "./ThemeGenerator"

// A demo's page: its theme and its links, one tab each. The page only shows them. Every
// edit opens in a dialog over its tab and saves there.

type Editing =
  | { kind: "demo" } | { kind: "theme" } | { kind: "link"; link?: StudioLinkRecord; start?: LinkDraft }
  | { kind: "activity"; link: StudioLinkRecord } | { kind: "delete-demo" } | { kind: "delete-link"; link: StudioLinkRecord }

const countLinks = (n: number) => `${n} ${n === 1 ? "link" : "links"}`

export function StudioDemoPage({ id, tab: startTab = "theme", linkAlias }: { id: string; tab?: DemoTab; /** Opens this link's dialog once the demo has loaded. */ linkAlias?: string }) {
  const router = useRouter()
  const [demo, setDemo] = useState<StudioDemo | null>(null)
  const [links, setLinks] = useState<StudioLinkRecord[]>([])
  const [failed, setFailed] = useState(false)
  const [tab, setTab] = useState<DemoTab>(linkAlias ? "links" : startTab)
  const [editing, setEditing] = useState<Editing | null>(null)

  const load = useCallback(() => fetchDemo(id).then(
    (r) => {
      setFailed(false)
      setDemo(r.demo)
      setLinks(r.links)
      if (!linkAlias) return
      // Dropped here so a reload does not open the dialog again. Dropped as a dialog
      // closes, it would cancel the move to another page that a save or delete starts.
      window.history.replaceState(null, "", demoPath(id, "links"))
      const link = r.links.find((l) => l.alias === linkAlias)
      if (link) setEditing({ kind: "link", link })
    },
    () => setFailed(true),
  ), [id, linkAlias])
  useEffect(() => { void load() }, [load])

  if (!demo) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-10">
        <Crumbs current={failed ? id : "Demo"} />
        {failed ? (
          <Empty className="mt-8 border">
            <EmptyHeader>
              <EmptyTitle>Failed to Load</EmptyTitle>
              <EmptyDescription>This demo could not be loaded.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent><Button variant="outline" onClick={load}>Try Again</Button></EmptyContent>
          </Empty>
        ) : <p className="mt-8 text-sm text-muted-foreground">Loading the demo</p>}
      </div>
    )
  }

  const target = findDemoTarget(demo.target)
  const preview = buildLinkDestination(demo, { ...DEFAULT_LINK_OPTIONS, autoplay: false })
  const places = [...new Set(links.flatMap(listPlaces))]
  const close = () => setEditing(null)

  const changeTab = (next: string) => {
    setTab(next as DemoTab)
    window.history.replaceState(null, "", demoPath(demo.id, next as DemoTab))
  }

  const saveDetails = async (patch: { name: string; id: string }) => {
    const saved = await updateDemo(demo.id, patch)
    setDemo(saved)
    toast.success("Demo updated.")
    if (saved.id !== demo.id) router.replace(demoPath(saved.id, tab))
  }

  const saveTheme = async (theme: Pick<StudioDemo, "tokens" | "logo">) => {
    setDemo(await updateDemo(demo.id, theme))
    toast.success("Theme updated.")
  }

  const keepLink = (saved: StudioLinkRecord) => {
    const known = links.some((l) => l.id === saved.id)
    setLinks(known ? links.map((l) => (l.id === saved.id ? saved : l)) : [...links, saved])
    toast.success(known ? "Link updated." : "Link added.")
  }

  const duplicate = (link: StudioLinkRecord) => {
    const taken = new Set(links.map((l) => l.alias))
    // Leaves room for the ending inside the alias's 48 characters.
    const base = link.alias.slice(0, 40).replace(/-+$/, "")
    let alias = `${base}-copy`
    for (let i = 2; taken.has(alias); i++) alias = `${base}-copy-${i}`
    setEditing({ kind: "link", start: { name: `${link.name} copy`, alias, options: link.options } })
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] px-6 py-10">
        <Crumbs current={demo.name} />

        <header className="mt-4 flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-semibold text-foreground">{demo.name}</h1>
            <p className="truncate font-mono text-xs text-muted-foreground">/d/{demo.id}</p>
          </div>
          <div className="hidden shrink-0 gap-2 lg:flex">
            <Button variant="outline" onClick={() => setEditing({ kind: "demo" })}><Pencil />Edit Demo</Button>
            <Button variant="outline" onClick={() => setEditing({ kind: "delete-demo" })}><Trash2 />Delete Demo</Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 pointer-coarse:size-10 lg:hidden" aria-label="More actions"><Ellipsis /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onSelect={() => setEditing({ kind: "demo" })}><Pencil />Edit Demo</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setEditing({ kind: "delete-demo" })}><Trash2 />Delete Demo</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <Tabs value={tab} onValueChange={changeTab} className="mt-8 gap-4">
          <div className="flex min-h-10 items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="theme" className="px-3">Theme</TabsTrigger>
              <TabsTrigger value="links" className="px-3">Links</TabsTrigger>
            </TabsList>
            {tab === "theme" && (
              <div className="flex gap-2">
                <DownloadImageButton demo={demo} />
                <Button onClick={() => setEditing({ kind: "theme" })}><Paintbrush />Edit Theme</Button>
              </div>
            )}
            {tab === "links" && <Button onClick={() => setEditing({ kind: "link" })}><Plus />Add Link</Button>}
          </div>

          <TabsContent value="theme">
            <section className="overflow-hidden rounded-xl border">
              <div className="flex flex-wrap items-center gap-4 border-b p-4">
                <DemoSwatch demo={demo} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-medium text-foreground">{demo.name} theme</h2>
                  <p className="text-xs text-muted-foreground">Used by {countLinks(links.length)}</p>
                </div>
                {demo.tokens && (
                  <dl className="flex flex-wrap gap-5">
                    {([["primary", "Primary"], ["gradient-start", "Frame Top"], ["gradient-end", "Frame Bottom"]] as const).map(([key, label]) => demo.tokens?.[key] && (
                      <div key={key} className="grid grid-cols-[auto_auto] items-center gap-x-2">
                        <span className="row-span-2 size-8 rounded-md border" style={{ background: demo.tokens[key] }} />
                        <dt className="text-xs text-muted-foreground">{label}</dt>
                        <dd className="font-mono text-xs text-foreground">{demo.tokens[key]}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              <iframe key={`${preview} ${demo.updatedAt}`} src={preview} title={`Preview of ${demo.name}`} className="block h-[640px] w-full" />
            </section>
          </TabsContent>

          <TabsContent value="links">
            {links.length === 0 ? (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyMedia variant="icon"><Link2 /></EmptyMedia>
                  <EmptyTitle>No Links</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <LinkTable
                demo={demo}
                links={links}
                onEdit={(link) => setEditing({ kind: "link", link })}
                onViewActivity={(link) => setEditing({ kind: "activity", link })}
                onDuplicate={duplicate}
                onDelete={(link) => setEditing({ kind: "delete-link", link })}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>

      {editing?.kind === "demo" && <DemoDialog demo={demo} places={places} onSave={saveDetails} onClose={close} />}
      {editing?.kind === "theme" && (
        <ThemeGenerator name={demo.id} preset={target.theme} tokens={demo.tokens} logo={demo.logo} onSave={saveTheme} onClose={close} />
      )}
      {editing?.kind === "link" && <LinkDialog demo={demo} link={editing.link} start={editing.start} onSaved={keepLink} onClose={close} />}
      {editing?.kind === "activity" && <LinkActivitySheet link={editing.link} onClose={close} />}
      {editing?.kind === "delete-demo" && (
        <ConfirmDelete
          item="Demo"
          description={`This permanently deletes ${demo.name}${links.length ? ` and its ${countLinks(links.length)}. ${links.length === 1 ? "The link stops" : "The links stop"} working at once` : ""}.`}
          onDelete={async () => {
            await deleteDemo(demo.id)
            toast.success("Demo deleted.")
            router.push("/studio")
          }}
          onClose={close}
        />
      )}
      {editing?.kind === "delete-link" && (
        <ConfirmDelete
          item="Link"
          description={`This permanently deletes ${editing.link.name}. It stops working at once${editing.link.placedOn ? ` on ${editing.link.placedOn}` : ""}.`}
          onDelete={async () => {
            await deleteLink(editing.link.id)
            setLinks(links.filter((l) => l.id !== editing.link.id))
            toast.success("Link deleted.")
          }}
          onClose={close}
        />
      )}
    </div>
  )
}

function Crumbs({ current }: { current: string }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink asChild><Link href="/studio">Demo Studio</Link></BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="min-w-0"><BreadcrumbPage className="truncate">{current}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
