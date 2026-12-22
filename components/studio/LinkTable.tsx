"use client"

// Follows aperia-ds5 Components, Table and Data Table: the name opens the link, and the
// row's actions stay at the right edge while a narrow screen scrolls the facts sideways.
// DS 0.1.6 has no RecordLink or pinned column; use both here on DS 0.5.

import { Activity, Copy, CopyPlus, Ellipsis, ExternalLink, MousePointerClick, Pencil, Play, Trash2 } from "lucide-react"
import { toast } from "sonner"
import {
  Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "aperia-ds5"
import { findDemoTarget, listDemoFlows } from "@/lib/ask-nanci/demo-link"
import { linkPath, type StudioDemo, type StudioLinkRecord } from "@/lib/studio/types"

const PINNED = "sticky right-0 w-0 bg-background"

export function LinkTable({
  demo, links, onEdit, onViewActivity, onDuplicate, onDelete,
}: {
  demo: StudioDemo
  links: StudioLinkRecord[]
  onEdit: (link: StudioLinkRecord) => void
  onViewActivity: (link: StudioLinkRecord) => void
  onDuplicate: (link: StudioLinkRecord) => void
  onDelete: (link: StudioLinkRecord) => void
}) {
  const flows = listDemoFlows(findDemoTarget(demo.target))

  const nameFlow = (l: StudioLinkRecord) => {
    const f = l.options.flow ? flows.find((x) => x.slug === l.options.flow) : null
    return f ? `${f.num}. ${f.title}` : "Welcome screen"
  }

  // The welcome screen has nothing to autoplay, so its link has one version.
  const pathManual = (l: StudioLinkRecord) => linkPath(demo.id, l.alias, l.options.flow ? false : undefined)

  const copy = async (path: string, message: string) => {
    await navigator.clipboard.writeText(`${window.location.origin}${path}`)
    toast.success(message)
  }

  return (
    <TooltipProvider>
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4">Name</TableHead>
              <TableHead className="px-4">Address</TableHead>
              <TableHead className="px-4">Layout</TableHead>
              <TableHead className="px-4">Flow</TableHead>
              <TableHead className="px-4">Plain Address</TableHead>
              <TableHead className={PINNED}><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {links.map((l) => (
              <TableRow key={l.id} className="group/row">
                <TableCell className="px-4">
                  <Button variant="link" onClick={() => onEdit(l)} className="h-auto max-w-80 justify-start border-0 p-0 pointer-coarse:min-h-10">
                    <span className="truncate">{l.name}</span>
                  </Button>
                </TableCell>
                <TableCell className="px-4">
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs">{linkPath(demo.id, l.alias)}</span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="pointer-coarse:size-10" asChild>
                          <a href={pathManual(l)} target="_blank" rel="noreferrer" aria-label={`Open ${l.name} in a new tab`}><ExternalLink /></a>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Open Link</TooltipContent>
                    </Tooltip>
                  </div>
                </TableCell>
                <TableCell className="px-4">{l.options.layout === "widget" ? "Widget" : "Full page"}</TableCell>
                <TableCell className="max-w-80 truncate px-4" title={nameFlow(l)}>{nameFlow(l)}</TableCell>
                {/* What an address pasted without ?autoplay does. Nothing else in the studio shows it. */}
                <TableCell className="px-4">{!l.options.flow ? "—" : l.options.autoplay ? "Autoplay" : "Manual"}</TableCell>
                <TableCell className={`${PINNED} group-hover/row:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))] group-has-aria-expanded/row:bg-[color-mix(in_oklab,var(--muted)_50%,var(--background))]`}>
                  <div className="flex justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`Edit ${l.name}`} onClick={() => onEdit(l)}><Pencil /></Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit</TooltipContent>
                    </Tooltip>
                    {l.options.flow ? (
                      <DropdownMenu>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`Copy link to ${l.name}`}><Copy /></Button>
                            </DropdownMenuTrigger>
                          </TooltipTrigger>
                          <TooltipContent>Copy Link</TooltipContent>
                        </Tooltip>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onSelect={() => copy(pathManual(l), "Manual link copied.")}><MousePointerClick />Copy Manual Link</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => copy(linkPath(demo.id, l.alias, true), "Autoplay link copied.")}><Play />Copy Autoplay Link</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`Copy link to ${l.name}`} onClick={() => copy(pathManual(l), "Link copied.")}><Copy /></Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy Link</TooltipContent>
                      </Tooltip>
                    )}
                    <DropdownMenu>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`More actions for ${l.name}`}><Ellipsis /></Button>
                          </DropdownMenuTrigger>
                        </TooltipTrigger>
                        <TooltipContent>More Actions</TooltipContent>
                      </Tooltip>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onSelect={() => onViewActivity(l)}><Activity />View Activity</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => onDuplicate(l)}><CopyPlus />Duplicate</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(l)}><Trash2 />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  )
}
