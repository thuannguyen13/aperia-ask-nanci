"use client"

// Follows aperia-ds5 Components, Table, like LinkTable. A click anywhere on a row opens
// the demo, except on the row's own buttons.

import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import {
  Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "aperia-ds5"
import { listSites, type StudioDemo } from "@/lib/studio/types"
import { DemoSwatch } from "./DemoSwatch"

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })

export function DemoTable({
  demos, onEdit, onDelete,
}: {
  demos: StudioDemo[]
  onEdit: (demo: StudioDemo) => void
  onDelete: (demo: StudioDemo) => void
}) {
  return (
    <TooltipProvider>
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-4">Name</TableHead>
              <TableHead className="hidden px-4 text-right md:table-cell">Links</TableHead>
              <TableHead className="hidden px-4 lg:table-cell">Seen On</TableHead>
              <TableHead className="hidden px-4 md:table-cell">Last Edited</TableHead>
              <TableHead className="px-4"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {demos.map((d) => {
              const sites = listSites(d.sites)
              return (
                <TableRow key={d.id} className="relative">
                  {/* w-full with max-w-0 gives the name the spare width and lets it truncate. */}
                  <TableCell className="w-full max-w-0 px-4 py-3">
                    <div className="flex items-center gap-4">
                      <DemoSwatch demo={d} className="h-10 w-20 sm:w-28" />
                      <div className="min-w-0 flex-1">
                        <Link href={`/studio/${d.id}`} className="block truncate text-sm font-medium text-foreground outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset">{d.name}</Link>
                        <span className="block truncate font-mono text-xs text-muted-foreground">/d/{d.id}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden px-4 text-right tabular-nums md:table-cell">{d.linkCount}</TableCell>
                  <TableCell className="hidden px-4 lg:table-cell">
                    {sites.length ? sites.map((s) => <span key={s} className="block max-w-72 truncate">{s}</span>) : "—"}
                  </TableCell>
                  <TableCell className="hidden px-4 tabular-nums md:table-cell">{formatDate(d.updatedAt)}</TableCell>
                  <TableCell className="px-4">
                    {/* Sits above the name's link, which covers the whole row. */}
                    <div className="relative z-10 flex justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`Edit ${d.name}`} onClick={() => onEdit(d)}><Pencil /></Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="pointer-coarse:size-10" aria-label={`Delete ${d.name}`} onClick={() => onDelete(d)}><Trash2 /></Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  )
}
